/**
 * Progresso de séries, guardado em user_titles.progress (JSONB).
 *
 *   { watched: { "1": [1,2,3], "2": [1] }, season: 2, episode: 1, last_watched_at: "..." }
 *
 * `watched` é a fonte da verdade (temporada → episódios vistos, ordenados).
 * `season`/`episode` apontam o último episódio marcado, para "continuar de onde parou".
 */
export interface WatchProgress {
  watched: Record<string, number[]>;
  season?: number;
  episode?: number;
  last_watched_at?: string;
}

export function parseProgress(raw: unknown): WatchProgress {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const watched: Record<string, number[]> = {};
  const src = obj.watched && typeof obj.watched === 'object' ? (obj.watched as Record<string, unknown>) : {};
  for (const [season, eps] of Object.entries(src)) {
    if (Array.isArray(eps)) {
      const clean = [...new Set(eps.filter((e): e is number => Number.isInteger(e) && e > 0))].sort((a, b) => a - b);
      if (clean.length) watched[season] = clean;
    }
  }
  return {
    watched,
    season: typeof obj.season === 'number' ? obj.season : undefined,
    episode: typeof obj.episode === 'number' ? obj.episode : undefined,
    last_watched_at: typeof obj.last_watched_at === 'string' ? obj.last_watched_at : undefined,
  };
}

export function isEpisodeWatched(p: WatchProgress, season: number, episode: number) {
  return p.watched[String(season)]?.includes(episode) ?? false;
}

export function watchedInSeason(p: WatchProgress, season: number) {
  return p.watched[String(season)]?.length ?? 0;
}

export function countWatched(p: WatchProgress) {
  return Object.values(p.watched).reduce((n, eps) => n + eps.length, 0);
}

/** Marca (ou desmarca) episódios de uma temporada. Não muta o original. */
export function setEpisodes(p: WatchProgress, season: number, episodes: number[], watched: boolean, now = new Date()): WatchProgress {
  const key = String(season);
  const current = new Set(p.watched[key] ?? []);
  for (const e of episodes) (watched ? current.add(e) : current.delete(e));
  const next: WatchProgress = { ...p, watched: { ...p.watched } };
  if (current.size) next.watched[key] = [...current].sort((a, b) => a - b);
  else delete next.watched[key];
  if (watched && episodes.length) {
    next.season = season;
    next.episode = Math.max(...episodes);
    next.last_watched_at = now.toISOString();
  }
  return next;
}

/** Episódios de uma temporada, pelos números do TMDB. */
export interface SeasonEpisodes {
  season: number;
  episodes: number[];
}

/**
 * Episódios que já saíram, sem especiais. `last` é o último exibido segundo o
 * TMDB; sem ele, vale a data de estreia de cada temporada. Em animes a
 * numeração pode ser corrida (a T2 começa no 62): dá para notar quando o número
 * do último passa do tamanho da temporada dele.
 */
export function airedEpisodes(
  seasons: { season_number: number; episode_count: number; air_date?: string | null }[],
  last: { season_number: number; episode_number: number } | null | undefined,
  now = new Date()
): SeasonEpisodes[] {
  const real = seasons.filter((s) => s.season_number > 0 && s.episode_count > 0).sort((a, b) => a.season_number - b.season_number);
  const lastSeason = last ? real.find((s) => s.season_number === last.season_number) : undefined;
  const running = !!last && !!lastSeason && last.episode_number > lastSeason.episode_count;
  const today = now.toISOString().slice(0, 10);
  const out: SeasonEpisodes[] = [];
  let before = 0;
  for (const s of real) {
    const first = running ? before + 1 : 1;
    before += s.episode_count;
    let end = first + s.episode_count - 1;
    if (last && lastSeason) {
      if (s.season_number > last.season_number) break;
      if (s === lastSeason) end = Math.min(end, last.episode_number);
    } else if (!s.air_date || s.air_date > today) continue;
    if (end >= first) out.push({ season: s.season_number, episodes: Array.from({ length: end - first + 1 }, (_, i) => first + i) });
  }
  return out;
}

/** Marca todos os episódios dados, sem tirar os que já estavam marcados. */
export function markAllEpisodes(p: WatchProgress, seasons: SeasonEpisodes[], now = new Date()): WatchProgress {
  return seasons.reduce((acc, s) => setEpisodes(acc, s.season, s.episodes, true, now), p);
}

/** Episódio mais adiantado marcado como visto (maior temporada, maior episódio). */
export function furthestWatched(p: WatchProgress): { season: number; episode: number } | null {
  let best: { season: number; episode: number } | null = null;
  for (const [s, eps] of Object.entries(p.watched)) {
    const season = Number(s);
    if (!eps.length || !Number.isFinite(season) || season <= 0) continue;
    const episode = eps[eps.length - 1]!;
    if (!best || season > best.season || (season === best.season && episode > best.episode)) best = { season, episode };
  }
  return best;
}

/**
 * Próximo episódio depois do mais adiantado já visto. Usa os episódios
 * marcados (e não o último clique), então desmarcar também recalcula.
 */
export function nextEpisode(p: WatchProgress, seasons: { season_number: number; episode_count: number }[]) {
  const real = seasons.filter((s) => s.season_number > 0 && s.episode_count > 0).sort((a, b) => a.season_number - b.season_number);
  if (!real.length) return null;
  const last = furthestWatched(p);
  if (!last) return { season: real[0]!.season_number, episode: 1 };
  const cur = real.find((s) => s.season_number === last.season);
  if (cur && last.episode < cur.episode_count) return { season: cur.season_number, episode: last.episode + 1 };
  const after = real.find((s) => s.season_number > last.season);
  return after ? { season: after.season_number, episode: 1 } : null;
}
