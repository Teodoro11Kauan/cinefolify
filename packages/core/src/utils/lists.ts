import { z } from 'zod';
import { countWatched, parseProgress } from './progress';

/**
 * Funções puras das listas do usuário (filtro, ordenação, estatísticas,
 * export/import). Recebem o formato de `useUserTitles` (user_titles + titles).
 */

export type ListStatus = 'watched' | 'watching' | 'interested';
export type ListType = 'movie' | 'tv';

type Genre = { id: number; name: string };

/** O mínimo que as funções daqui leem de uma linha de user_titles com o título embutido. */
export interface ListEntry {
  id: string;
  status: ListStatus;
  rating_overall: number | null;
  rating_criteria?: unknown;
  notes?: string | null;
  progress: unknown;
  created_at: string | null;
  updated_at: string | null;
  started_at?: string | null;
  finished_at?: string | null;
  titles: {
    id: number;
    tmdb_id: number;
    type: ListType;
    title: string;
    poster_path?: string | null;
    genres?: unknown;
    release_date?: string | null;
    first_air_date?: string | null;
    number_of_episodes?: number | null;
    episode_run_time?: number[] | null;
    runtime?: number | null;
  } | null;
}

export const STATUS_LABEL: Record<ListStatus, string> = {
  watched: 'Assistido',
  watching: 'Assistindo',
  interested: 'Quero ver',
};

export function titleGenres(t: ListEntry['titles']): Genre[] {
  const g = t?.genres;
  if (!Array.isArray(g)) return [];
  return g.filter((x): x is Genre => !!x && typeof x === 'object' && typeof (x as Genre).id === 'number');
}

export function titleYear(t: ListEntry['titles']): number | null {
  const d = t?.release_date || t?.first_air_date;
  if (!d) return null;
  const y = parseInt(d.slice(0, 4), 10);
  return Number.isFinite(y) ? y : null;
}

/** Fração assistida (0–1). Filme assistido = 1. */
export function entryProgress(e: ListEntry): number {
  if (e.titles?.type === 'movie') return e.status === 'watched' ? 1 : 0;
  if (e.status === 'watched') return 1;
  const total = e.titles?.number_of_episodes ?? 0;
  if (!total) return 0;
  return Math.min(1, countWatched(parseProgress(e.progress)) / total);
}

// ----------------------------------------------------------------------------
// Filtros
// ----------------------------------------------------------------------------

export interface ListFilters {
  query?: string;
  status?: ListStatus | 'all';
  type?: ListType | 'all';
  genreIds?: number[];
  yearFrom?: number | null;
  yearTo?: number | null;
  /** Nota mínima dada pelo usuário (0–10) */
  minRating?: number | null;
  /** Só o que ainda não começou: "Quero ver" ou série com 0 episódios marcados */
  unwatchedOnly?: boolean;
}

export const EMPTY_FILTERS: ListFilters = {
  query: '',
  status: 'all',
  type: 'all',
  genreIds: [],
  yearFrom: null,
  yearTo: null,
  minRating: null,
  unwatchedOnly: false,
};

export function countActiveFilters(f: ListFilters): number {
  let n = 0;
  if (f.type && f.type !== 'all') n++;
  if (f.genreIds?.length) n++;
  if (f.yearFrom || f.yearTo) n++;
  if (f.minRating) n++;
  if (f.unwatchedOnly) n++;
  return n;
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

export function filterEntries<T extends ListEntry>(entries: T[], f: ListFilters): T[] {
  const q = f.query?.trim() ? normalize(f.query.trim()) : '';
  return entries.filter((e) => {
    const t = e.titles;
    if (!t) return false;
    if (f.status && f.status !== 'all' && e.status !== f.status) return false;
    if (f.type && f.type !== 'all' && t.type !== f.type) return false;
    if (q && !normalize(t.title).includes(q)) return false;
    if (f.genreIds?.length) {
      const ids = titleGenres(t).map((g) => g.id);
      if (!f.genreIds.some((id) => ids.includes(id))) return false;
    }
    if (f.yearFrom || f.yearTo) {
      const y = titleYear(t);
      if (y == null) return false;
      if (f.yearFrom && y < f.yearFrom) return false;
      if (f.yearTo && y > f.yearTo) return false;
    }
    if (f.minRating && (e.rating_overall ?? -1) < f.minRating) return false;
    if (f.unwatchedOnly) {
      if (e.status === 'watched') return false;
      if (e.status === 'watching' && countWatched(parseProgress(e.progress)) > 0) return false;
    }
    return true;
  });
}

// ----------------------------------------------------------------------------
// Ordenação
// ----------------------------------------------------------------------------

export type ListSort = 'recent' | 'activity' | 'rating' | 'title' | 'release' | 'progress';

export const SORT_LABEL: Record<ListSort, string> = {
  recent: 'Adicionados por último',
  activity: 'Mexidos por último',
  rating: 'Minha nota',
  title: 'Título (A–Z)',
  release: 'Lançamento',
  progress: 'Progresso',
};

const time = (d: string | null | undefined) => (d ? new Date(d).getTime() : 0);

export function sortEntries<T extends ListEntry>(entries: T[], sort: ListSort): T[] {
  const list = [...entries];
  const byTitle = (a: T, b: T) => (a.titles?.title ?? '').localeCompare(b.titles?.title ?? '', 'pt-BR', { sensitivity: 'base' });
  switch (sort) {
    case 'recent':
      return list.sort((a, b) => time(b.created_at) - time(a.created_at));
    case 'activity':
      return list.sort((a, b) => time(b.updated_at) - time(a.updated_at));
    case 'rating':
      // Sem nota vai para o fim
      return list.sort((a, b) => (b.rating_overall ?? -1) - (a.rating_overall ?? -1) || byTitle(a, b));
    case 'title':
      return list.sort(byTitle);
    case 'release':
      return list.sort(
        (a, b) =>
          time(b.titles?.release_date || b.titles?.first_air_date) - time(a.titles?.release_date || a.titles?.first_air_date)
      );
    case 'progress':
      return list.sort((a, b) => entryProgress(b) - entryProgress(a) || time(b.updated_at) - time(a.updated_at));
  }
}

// ----------------------------------------------------------------------------
// Estatísticas
// ----------------------------------------------------------------------------

/** Duração média usada quando o TMDB não informa (episódio / filme). */
export const FALLBACK_EPISODE_MIN = 45;
export const FALLBACK_MOVIE_MIN = 110;

export interface ListStats {
  total: number;
  byStatus: Record<ListStatus, number>;
  movies: number;
  series: number;
  moviesWatched: number;
  episodesWatched: number;
  /** Minutos assistidos (estimativa quando falta a duração) */
  minutesWatched: number;
  /** true se alguma duração veio da média e não do TMDB */
  estimated: boolean;
  averageRating: number | null;
  rated: number;
  topGenres: { id: number; name: string; count: number }[];
  favoriteYear: { year: number; count: number } | null;
}

export function computeListStats(entries: ListEntry[]): ListStats {
  const byStatus: Record<ListStatus, number> = { watched: 0, watching: 0, interested: 0 };
  let movies = 0;
  let series = 0;
  let moviesWatched = 0;
  let episodesWatched = 0;
  let minutes = 0;
  let estimated = false;
  let ratingSum = 0;
  let rated = 0;
  const genres = new Map<number, { id: number; name: string; count: number }>();
  const years = new Map<number, number>();

  for (const e of entries) {
    const t = e.titles;
    if (!t) continue;
    byStatus[e.status]++;
    if (t.type === 'movie') movies++;
    else series++;

    if (e.rating_overall != null) {
      ratingSum += Number(e.rating_overall);
      rated++;
    }

    let consumed = false;
    if (t.type === 'movie') {
      if (e.status === 'watched') {
        consumed = true;
        moviesWatched++;
        if (t.runtime) minutes += t.runtime;
        else {
          minutes += FALLBACK_MOVIE_MIN;
          estimated = true;
        }
      }
    } else {
      let eps = countWatched(parseProgress(e.progress));
      // Série marcada como assistida sem episódios marcados: conta a série inteira
      if (!eps && e.status === 'watched') eps = t.number_of_episodes ?? 0;
      if (eps) {
        consumed = true;
        episodesWatched += eps;
        const runtimes = (t.episode_run_time ?? []).filter((n) => n > 0);
        const avg = runtimes.length ? runtimes.reduce((s, n) => s + n, 0) / runtimes.length : 0;
        if (avg) minutes += eps * avg;
        else {
          minutes += eps * FALLBACK_EPISODE_MIN;
          estimated = true;
        }
      }
    }

    // Gêneros e ano favoritos: só o que a pessoa de fato viu (ou está vendo)
    if (consumed || e.status === 'watching') {
      for (const g of titleGenres(t)) {
        const cur = genres.get(g.id) ?? { id: g.id, name: g.name, count: 0 };
        cur.count++;
        genres.set(g.id, cur);
      }
      const y = titleYear(t);
      if (y) years.set(y, (years.get(y) ?? 0) + 1);
    }
  }

  let favoriteYear: ListStats['favoriteYear'] = null;
  for (const [year, count] of years) {
    if (!favoriteYear || count > favoriteYear.count || (count === favoriteYear.count && year > favoriteYear.year)) {
      favoriteYear = { year, count };
    }
  }

  return {
    total: byStatus.watched + byStatus.watching + byStatus.interested,
    byStatus,
    movies,
    series,
    moviesWatched,
    episodesWatched,
    minutesWatched: Math.round(minutes),
    estimated,
    averageRating: rated ? Math.round((ratingSum / rated) * 10) / 10 : null,
    rated,
    topGenres: [...genres.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 5),
    favoriteYear,
  };
}

/** "3 dias e 4 h", "12 h", "45 min" */
export function formatWatchTime(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const totalHours = Math.floor(minutes / 60);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (!days) return `${totalHours} h`;
  if (!hours) return `${days} ${days === 1 ? 'dia' : 'dias'}`;
  return `${days} ${days === 1 ? 'dia' : 'dias'} e ${hours} h`;
}

// ----------------------------------------------------------------------------
// Export / Import (JSON)
// ----------------------------------------------------------------------------

export const LIST_EXPORT_VERSION = 1;

const exportItemSchema = z.object({
  tmdb_id: z.number().int().positive(),
  type: z.enum(['movie', 'tv']),
  title: z.string().min(1).max(500),
  year: z.number().int().nullable().optional(),
  status: z.enum(['watched', 'watching', 'interested']),
  rating_overall: z.number().min(0).max(10).nullable().optional(),
  rating_criteria: z.unknown().optional(),
  notes: z.string().max(10000).nullable().optional(),
  progress: z.unknown().optional(),
  started_at: z.string().nullable().optional(),
  finished_at: z.string().nullable().optional(),
  added_at: z.string().nullable().optional(),
});

export const listExportSchema = z.object({
  app: z.literal('cinefolify'),
  version: z.number().int().min(1).max(LIST_EXPORT_VERSION),
  exported_at: z.string(),
  items: z.array(exportItemSchema).max(10000),
});

export type ListExportItem = z.infer<typeof exportItemSchema>;
export type ListExport = z.infer<typeof listExportSchema>;

export function buildListExport(entries: ListEntry[], now = new Date()): ListExport {
  return {
    app: 'cinefolify',
    version: LIST_EXPORT_VERSION,
    exported_at: now.toISOString(),
    items: entries
      .filter((e) => !!e.titles)
      .map((e) => ({
        tmdb_id: e.titles!.tmdb_id,
        type: e.titles!.type,
        title: e.titles!.title,
        year: titleYear(e.titles),
        status: e.status,
        rating_overall: e.rating_overall != null ? Number(e.rating_overall) : null,
        rating_criteria: e.rating_criteria ?? null,
        notes: e.notes ?? null,
        progress: e.progress ?? null,
        started_at: e.started_at ?? null,
        finished_at: e.finished_at ?? null,
        added_at: e.created_at,
      })),
  };
}

export type ParseExportResult = { ok: true; data: ListExport } | { ok: false; error: string };

export function parseListExport(raw: string): ParseExportResult {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'O arquivo não é um JSON válido.' };
  }
  const parsed = listExportSchema.safeParse(json);
  if (!parsed.success) {
    const app = (json as { app?: unknown } | null)?.app;
    if (app !== 'cinefolify') return { ok: false, error: 'Esse arquivo não foi exportado pelo Cinefolify.' };
    const issue = parsed.error.issues[0];
    return { ok: false, error: `Arquivo com formato inesperado (${issue?.path.join('.') || 'raiz'}: ${issue?.message}).` };
  }
  // Duplicados no arquivo: fica o último
  const seen = new Map<string, ListExportItem>();
  for (const item of parsed.data.items) seen.set(`${item.type}:${item.tmdb_id}`, item);
  return { ok: true, data: { ...parsed.data, items: [...seen.values()] } };
}

export function listExportFileName(now = new Date()): string {
  const d = now.toISOString().slice(0, 10);
  return `cinefolify-listas-${d}.json`;
}
