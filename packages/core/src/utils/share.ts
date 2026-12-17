import { markdownExcerpt } from './markdown';

/** Rota do título no app: /title/movie-603 ou /title/tv-1399. */
export function titleRouteId(type: 'movie' | 'tv', tmdbId: number): string {
  return `${type}-${tmdbId}`;
}

/** Lê "movie-603" / "tv-1399". Devolve null se o formato não bate. */
export function parseTitleRouteId(raw: string | string[] | undefined | null): { type: 'movie' | 'tv'; tmdbId: number } | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const m = value?.match(/^(movie|tv)-(\d+)$/);
  if (!m) return null;
  return { type: m[1] as 'movie' | 'tv', tmdbId: parseInt(m[2], 10) };
}

export function tmdbTitleUrl(type: 'movie' | 'tv', tmdbId: number): string {
  return `https://www.themoviedb.org/${type}/${tmdbId}`;
}

interface ShareSource {
  kind: 'review' | 'theory';
  titleName: string;
  type: 'movie' | 'tv';
  tmdbId: number;
  author?: string | null;
  rating?: number | null;
  body?: string | null;
  name?: string | null;
  season?: number | null;
  episode?: number | null;
}

/**
 * Texto para o compartilhamento nativo. Não revela spoiler (||...|| vira
 * [spoiler]) e termina com o link do TMDB, que abre em qualquer lugar.
 */
export function buildShareMessage(s: ShareSource): { title: string; message: string; url: string } {
  const url = tmdbTitleUrl(s.type, s.tmdbId);
  const where = s.season ? ` T${s.season}${s.episode ? `E${s.episode}` : ''}` : '';
  const who = s.author ? `@${s.author}` : 'Alguém';
  if (s.kind === 'review') {
    const rating = s.rating != null ? ` — ${Number(s.rating).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}/10` : '';
    const excerpt = markdownExcerpt(s.body, 280);
    return {
      title: `Review de ${s.titleName}${where}`,
      message: `${who} sobre ${s.titleName}${where}${rating}\n\n${excerpt}\n\nVia Cinefolify · ${url}`,
      url,
    };
  }
  const excerpt = markdownExcerpt(s.body, 280);
  return {
    title: `Teoria: ${s.name ?? s.titleName}`,
    message: `Teoria de ${who} sobre ${s.titleName}${where ? ` (até${where})` : ''}: “${s.name ?? ''}”${excerpt ? `\n\n${excerpt}` : ''}\n\nVia Cinefolify · ${url}`,
    url,
  };
}
