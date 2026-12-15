import type { QueryClient } from '@tanstack/react-query';

/**
 * Atualiza uma entidade (review, teoria, comentário) em todos os caches onde
 * ela aparece: listas, feed paginado e telas de detalhe. Devolve um snapshot
 * para desfazer se o servidor recusar.
 */

type Snapshot = [readonly unknown[], unknown][];

const CACHE_ROOTS = [['reviews'], ['theories'], ['feed'], ['review'], ['theory'], ['comments']] as const;

function patchValue(value: unknown, id: string, patch: (item: any) => any): unknown {
  if (!value) return value;
  if (Array.isArray(value)) {
    let changed = false;
    const next = value.map((item) => {
      if (item && typeof item === 'object' && (item as { id?: string }).id === id) {
        changed = true;
        return patch(item);
      }
      return item;
    });
    return changed ? next : value;
  }
  if (typeof value === 'object') {
    const v = value as { id?: string; pages?: unknown[] };
    // useInfiniteQuery: { pages: [[...], [...]], pageParams }
    if (Array.isArray(v.pages)) {
      let changed = false;
      const pages = v.pages.map((p) => {
        const np = patchValue(p, id, patch);
        if (np !== p) changed = true;
        return np;
      });
      return changed ? { ...v, pages } : value;
    }
    if (v.id === id) return patch(v);
  }
  return value;
}

export function patchEntityEverywhere(qc: QueryClient, id: string, patch: (item: any) => any): Snapshot {
  const snapshot: Snapshot = [];
  for (const root of CACHE_ROOTS) {
    for (const [key, data] of qc.getQueriesData({ queryKey: root })) {
      const next = patchValue(data, id, patch);
      if (next !== data) {
        snapshot.push([key, data]);
        qc.setQueryData(key, next);
      }
    }
  }
  return snapshot;
}

export function removeEntityEverywhere(qc: QueryClient, id: string): Snapshot {
  const snapshot: Snapshot = [];
  const drop = (value: unknown): unknown => {
    if (Array.isArray(value)) {
      const next = value.filter((item) => (item as { id?: string } | null)?.id !== id);
      return next.length === value.length ? value : next;
    }
    if (value && typeof value === 'object' && Array.isArray((value as { pages?: unknown[] }).pages)) {
      const v = value as { pages: unknown[] };
      let changed = false;
      const pages = v.pages.map((p) => {
        const np = drop(p);
        if (np !== p) changed = true;
        return np;
      });
      return changed ? { ...v, pages } : value;
    }
    return value;
  };
  for (const root of CACHE_ROOTS) {
    for (const [key, data] of qc.getQueriesData({ queryKey: root })) {
      const next = drop(data);
      if (next !== data) {
        snapshot.push([key, data]);
        qc.setQueryData(key, next);
      }
    }
  }
  return snapshot;
}

export function restoreSnapshot(qc: QueryClient, snapshot: Snapshot | undefined) {
  snapshot?.forEach(([key, data]) => qc.setQueryData(key, data));
}
