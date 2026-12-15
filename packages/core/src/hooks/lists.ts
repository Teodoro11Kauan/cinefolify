import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@cinefolify/api/supabase-client';
import { tmdb } from '@cinefolify/api/tmdb-client';
import type { Json, Tables, TablesInsert } from '@cinefolify/core/db.types';
import type { ListExport, ListExportItem } from '../utils/lists';
import { useSupabaseMutation } from './base';
import { tmdbToTitleRow } from './titles';

export type UserTitleInput = {
  userId: string;
  titleId: number;
  status: Tables<'user_titles'>['status'];
  rating_overall?: number | null;
  rating_criteria?: Json | null;
  notes?: string | null;
  progress?: Json | null;
  started_at?: string | null;
  finished_at?: string | null;
};

/**
 * Cria ou atualiza a entrada do título na lista (status, nota, critérios,
 * notas privadas). Campos ausentes não são tocados.
 */
export function useUpsertUserTitle() {
  const qc = useQueryClient();
  return useSupabaseMutation<Tables<'user_titles'>, UserTitleInput>(
    async ({ userId, titleId, ...fields }) => {
      const row: TablesInsert<'user_titles'> = { user_id: userId, title_id: titleId, status: fields.status };
      for (const k of ['rating_overall', 'rating_criteria', 'notes', 'progress', 'started_at', 'finished_at'] as const) {
        if (fields[k] !== undefined) (row as Record<string, unknown>)[k] = fields[k];
      }
      // Marcou como assistido agora: registra a data se ainda não tinha
      if (fields.status === 'watched' && fields.finished_at === undefined) {
        const current = qc.getQueryData<Tables<'user_titles'> | null>(['user-title', userId, titleId]);
        if (!current?.finished_at) row.finished_at = new Date().toISOString();
      }
      return supabase.from('user_titles').upsert(row, { onConflict: 'user_id,title_id' }).select().single();
    },
    {
      onSuccess: (row) => {
        qc.setQueryData(['user-title', row.user_id, row.title_id], row);
        qc.invalidateQueries({ queryKey: ['user-titles'] });
      },
    }
  );
}

// ----------------------------------------------------------------------------
// Import de listas (JSON exportado pelo app)
// ----------------------------------------------------------------------------

export type ImportMode = 'skip' | 'overwrite';

export interface ImportSummary {
  imported: number;
  updated: number;
  skipped: number;
  failed: { title: string; reason: string }[];
}

async function resolveTitleId(item: ListExportItem): Promise<number> {
  const { data: cached } = await supabase
    .from('titles')
    .select('id')
    .eq('type', item.type)
    .eq('tmdb_id', item.tmdb_id)
    .maybeSingle();
  if (cached?.id) return cached.id;
  const details = item.type === 'movie' ? await tmdb.getMovieDetails(item.tmdb_id) : await tmdb.getTVDetails(item.tmdb_id);
  const { data, error } = await supabase.rpc('upsert_title', { p_title: tmdbToTitleRow(item.type, details) as unknown as Json });
  if (error || !data?.id) throw error ?? new Error('Não deu para salvar o título.');
  return data.id;
}

/**
 * Importa um arquivo exportado. `skip` mantém o que já está na lista;
 * `overwrite` substitui status/nota/notas/progresso pelos do arquivo.
 * Roda 4 itens por vez (o TMDB aceita bem e não trava a tela).
 */
export function useImportList() {
  const qc = useQueryClient();
  return useMutation<
    ImportSummary,
    Error,
    { userId: string; data: ListExport; mode: ImportMode; onProgress?: (done: number, total: number) => void }
  >({
    mutationFn: async ({ userId, data, mode, onProgress }) => {
      const summary: ImportSummary = { imported: 0, updated: 0, skipped: 0, failed: [] };
      const { data: existingRows, error } = await supabase
        .from('user_titles')
        .select('title_id, titles (type, tmdb_id)')
        .eq('user_id', userId);
      if (error) throw error;
      const existing = new Set(
        (existingRows ?? []).map((r: any) => `${r.titles?.type}:${r.titles?.tmdb_id}`)
      );

      const items = data.items;
      let done = 0;
      let cursor = 0;
      const worker = async () => {
        while (cursor < items.length) {
          const item = items[cursor++];
          const key = `${item.type}:${item.tmdb_id}`;
          try {
            if (existing.has(key) && mode === 'skip') {
              summary.skipped++;
            } else {
              const titleId = await resolveTitleId(item);
              const { error: upsertError } = await supabase.from('user_titles').upsert(
                {
                  user_id: userId,
                  title_id: titleId,
                  status: item.status,
                  rating_overall: item.rating_overall ?? null,
                  rating_criteria: (item.rating_criteria ?? null) as Json,
                  notes: item.notes ?? null,
                  progress: (item.progress ?? null) as Json,
                  started_at: item.started_at ?? null,
                  finished_at: item.finished_at ?? null,
                },
                { onConflict: 'user_id,title_id' }
              );
              if (upsertError) throw upsertError;
              if (existing.has(key)) summary.updated++;
              else summary.imported++;
            }
          } catch (e) {
            summary.failed.push({ title: item.title, reason: e instanceof Error ? e.message : 'erro desconhecido' });
          }
          done++;
          onProgress?.(done, items.length);
        }
      };
      await Promise.all(Array.from({ length: Math.min(4, items.length) }, worker));
      return summary;
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['user-titles'] });
      qc.invalidateQueries({ queryKey: ['user-title'] });
    },
  });
}
