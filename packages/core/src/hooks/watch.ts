import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { supabase } from '@cinefolify/api/supabase-client';
import type { Json, Tables, TablesInsert } from '@cinefolify/core/db.types';
import { countWatched, markAllEpisodes, parseProgress, setEpisodes, type SeasonEpisodes } from '@cinefolify/core/utils';
import { useSupabaseMutation, withTimeout } from './base';

/**
 * Gravações em user_titles (status, nota e episódios).
 *
 * Cada gravação manda o progresso inteiro. Se duas saem juntas, a última
 * resposta apaga a outra; por isso: a tela muda na hora (cache), as gravações
 * entram numa fila (`scope`) e cada uma manda o que está no cache na sua vez.
 */

type Row = Tables<'user_titles'>;

const WRITE_KEY = ['user-title-write'] as const;
const QUEUE = { mutationKey: WRITE_KEY, scope: { id: 'user-title-write' } };

const rowKey = (userId: string, titleId: number) => ['user-title', userId, titleId] as const;
/** Chamada dentro dos callbacks: a própria gravação ainda conta como 1. */
const isLastWrite = (qc: QueryClient) => qc.isMutating({ mutationKey: WRITE_KEY }) <= 1;

/** Progressos já gravados: cliques que entraram juntos numa gravação não repetem o envio. */
const saved = new WeakSet<object>();

/**
 * Linha atual do título. Cache vazio (undefined) não quer dizer "fora da
 * lista": busca no banco, senão a gravação apagaria o progresso salvo.
 */
async function currentRow(qc: QueryClient, userId: string, titleId: number): Promise<Row | null> {
  const key = rowKey(userId, titleId);
  if (qc.getQueryData(key) === undefined) {
    await qc.fetchQuery({
      queryKey: key,
      queryFn: async () => {
        const { data, error } = await supabase.from('user_titles').select('*').eq('user_id', userId).eq('title_id', titleId).maybeSingle();
        if (error) throw error;
        return data;
      },
    });
  } else {
    // Uma releitura em andamento traria a versão antiga por cima
    await qc.cancelQueries({ queryKey: key });
  }
  return qc.getQueryData<Row | null>(key) ?? null;
}

/** Linha provisória (id vazio) até o banco responder. */
const blankRow = (userId: string, titleId: number) =>
  ({
    id: '',
    user_id: userId,
    title_id: titleId,
    status: 'watching',
    progress: null,
    rating_overall: null,
    rating_criteria: null,
    notes: null,
    started_at: null,
    finished_at: null,
  }) as unknown as Row;

function upsert(row: TablesInsert<'user_titles'>) {
  return withTimeout((signal) => supabase.from('user_titles').upsert(row, { onConflict: 'user_id,title_id' }).select().abortSignal(signal).single());
}

/** Resposta do banco: com cliques ainda na fila, a tela segue com a marcação mais nova. */
function applySaved(qc: QueryClient, row: Row) {
  const key = rowKey(row.user_id, row.title_id);
  const now = qc.getQueryData<Row | null>(key);
  qc.setQueryData(key, now && !isLastWrite(qc) ? { ...now, id: row.id } : row);
}

/** Depois de uma falha: confere com o banco quando a fila esvaziar. */
function resync(qc: QueryClient, userId: string, titleId: number) {
  if (!isLastWrite(qc)) return;
  const key = rowKey(userId, titleId);
  if (qc.getQueryData<Row | null>(key)?.id === '') qc.setQueryData(key, null);
  qc.invalidateQueries({ queryKey: key });
}

/** As listas (pesadas) recarregam uma vez por rajada de cliques. */
const refreshLists = (qc: QueryClient) => {
  if (isLastWrite(qc)) qc.invalidateQueries({ queryKey: ['user-titles'] });
};

/**
 * Marca/desmarca episódios. Cria a entrada na lista se não existir
 * ("watching") e vira "watched" quando o total visto alcança `totalEpisodes`.
 */
export function useSetEpisodesWatched() {
  const qc = useQueryClient();
  type Vars = { userId: string; titleId: number; season: number; episodes: number[]; watched: boolean; totalEpisodes?: number | null };
  return useSupabaseMutation<Row, Vars, { changed: number[] }>(
    async ({ userId, titleId }) => {
      const row = qc.getQueryData<Row | null>(rowKey(userId, titleId));
      if (!row) throw new Error('O título saiu da lista.');
      const progress = row.progress as object;
      if (saved.has(progress) && row.id) return { data: row, error: null };
      const result = await upsert({
        user_id: userId,
        title_id: titleId,
        status: row.status,
        progress: row.progress,
        started_at: row.started_at,
        finished_at: row.finished_at,
      });
      if (!result.error) saved.add(progress);
      return result;
    },
    {
      ...QUEUE,
      onMutate: async ({ userId, titleId, season, episodes, watched, totalEpisodes }) => {
        await currentRow(qc, userId, titleId);
        // Daqui em diante sem await: dois cliques não podem partir da mesma base
        const key = rowKey(userId, titleId);
        const row = qc.getQueryData<Row | null>(key) ?? blankRow(userId, titleId);
        const before = parseProgress(row.progress);
        const seen = new Set(before.watched[String(season)] ?? []);
        const progress = setEpisodes(before, season, episodes, watched);
        const now = new Date().toISOString();
        // Quem já tinha como assistido e marca um episódio novo continua assistido
        const done = (!!totalEpisodes && countWatched(progress) >= totalEpisodes) || (watched && row.status === 'watched');
        qc.setQueryData(key, {
          ...row,
          progress: progress as unknown as Json,
          status: done ? 'watched' : 'watching',
          started_at: row.started_at ?? now,
          finished_at: done ? row.finished_at ?? now : null,
        });
        return { changed: episodes.filter((e) => seen.has(e) !== watched) };
      },
      onError: (_e, { userId, titleId, season, watched }, ctx) => {
        const key = rowKey(userId, titleId);
        const row = qc.getQueryData<Row | null>(key);
        // Desfaz só esta marcação; as outras da fila continuam valendo
        if (ctx && row) qc.setQueryData(key, { ...row, progress: setEpisodes(parseProgress(row.progress), season, ctx.changed, !watched) as unknown as Json });
        resync(qc, userId, titleId);
      },
      onSuccess: (row) => applySaved(qc, row),
      onSettled: () => refreshLists(qc),
    }
  );
}

export type UserTitleInput = {
  userId: string;
  titleId: number;
  status: Row['status'];
  rating_overall?: number | null;
  rating_criteria?: Json | null;
  notes?: string | null;
  progress?: Json | null;
  started_at?: string | null;
  finished_at?: string | null;
  /** Série: episódios que já saíram. Ao virar "watched", todos ficam marcados. */
  airedEpisodes?: SeasonEpisodes[];
};

/**
 * Cria ou atualiza a entrada do título na lista (status, nota, critérios,
 * notas privadas). Campos ausentes não são tocados.
 */
export function useUpsertUserTitle() {
  const qc = useQueryClient();
  return useSupabaseMutation<Row, UserTitleInput, { previous: Row | null }>(
    async ({ userId, titleId, airedEpisodes, ...fields }) => {
      const now = qc.getQueryData<Row | null>(rowKey(userId, titleId));
      const row: TablesInsert<'user_titles'> = { user_id: userId, title_id: titleId, ...fields };
      if (now && fields.status === 'watched' && fields.finished_at === undefined) row.finished_at = now.finished_at;
      if (now && airedEpisodes && fields.progress === undefined) row.progress = now.progress;
      return upsert(row);
    },
    {
      ...QUEUE,
      onMutate: async ({ userId, titleId, airedEpisodes, ...fields }) => {
        await currentRow(qc, userId, titleId);
        const key = rowKey(userId, titleId);
        const previous = qc.getQueryData<Row | null>(key) ?? null;
        const given = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
        const next = { ...(previous ?? blankRow(userId, titleId)), ...given } as Row;
        if (next.status === 'watched') {
          next.finished_at ??= new Date().toISOString();
          const progress = parseProgress(next.progress);
          // Só ao virar assistido (ou se nada estava marcado): mudar a nota depois não mexe nos episódios
          if (airedEpisodes?.length && (previous?.status !== 'watched' || !countWatched(progress))) {
            next.progress = markAllEpisodes(progress, airedEpisodes) as unknown as Json;
          }
        }
        qc.setQueryData(key, next);
        return { previous };
      },
      onError: (_e, { userId, titleId }, ctx) => {
        if (ctx && isLastWrite(qc)) qc.setQueryData(rowKey(userId, titleId), ctx.previous);
        resync(qc, userId, titleId);
      },
      onSuccess: (row) => applySaved(qc, row),
      onSettled: () => refreshLists(qc),
    }
  );
}
