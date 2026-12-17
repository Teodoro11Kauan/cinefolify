import { useCallback, useSyncExternalStore } from 'react';
import { supabase } from '@cinefolify/api/supabase-client';
import { checkSpoiler, type SpoilerTarget, type WatchEntry } from '@cinefolify/core/utils';
import { useSupabaseQuery } from './base';

/**
 * Devolve uma função que diz se uma teoria/review está à frente do que a
 * pessoa já viu. A chave começa com 'user-titles': marcar um episódio invalida
 * a lista e o conteúdo destrava sozinho.
 */
export function useSpoilerCheck(userId: string | null) {
  const { data } = useSupabaseQuery<WatchEntry[]>(
    ['user-titles', userId, 'spoiler-check'],
    () => supabase.from('user_titles').select('title_id, status, progress, titles (seasons)').eq('user_id', userId!),
    { enabled: !!userId, staleTime: 1000 * 60 }
  );
  return useCallback(
    (target: SpoilerTarget) => checkSpoiler(target, data ? data.find((e) => e.title_id === target.titleId) ?? null : undefined),
    [data]
  );
}

// "Mostrar mesmo assim" vale até fechar o app: revelar no feed não pergunta de
// novo ao abrir a teoria.
const revealed = new Set<string>();
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export function useSpoilerReveal(id: string): [isRevealed: boolean, reveal: () => void] {
  const isRevealed = useSyncExternalStore(
    subscribe,
    () => revealed.has(id),
    () => false
  );
  const reveal = useCallback(() => {
    revealed.add(id);
    listeners.forEach((fn) => fn());
  }, [id]);
  return [isRevealed, reveal];
}
