import { furthestWatched, parseProgress, watchedInSeason } from './progress';

/**
 * Proteção de spoiler por progresso: compara até onde a teoria/review vai com
 * o que a pessoa já marcou como visto. Na dúvida (lista ainda carregando,
 * episódio não informado) o conteúdo fica coberto.
 */

/** Teoria ou review a conferir. Sem temporada = pode falar do título inteiro. */
export interface SpoilerTarget {
  kind: 'review' | 'theory';
  titleId: number;
  titleType: 'movie' | 'tv' | null | undefined;
  season?: number | null;
  episode?: number | null;
  /** Quem escreveu nunca vê o próprio texto coberto */
  isOwner?: boolean;
}

/** O que a pessoa tem na lista sobre o título. */
export interface WatchEntry {
  title_id: number;
  status: 'watched' | 'watching' | 'interested';
  progress: unknown;
  titles?: { seasons: unknown } | null;
}

export interface SpoilerCheck {
  hidden: boolean;
  /** Por que está coberto (null quando está liberado) */
  message: string | null;
}

const VISIBLE: SpoilerCheck = { hidden: false, message: null };
const hide = (message: string): SpoilerCheck => ({ hidden: true, message });

/** "T2E5", "T2" ou null. */
export function episodeLabel(season?: number | null, episode?: number | null): string | null {
  if (!season) return null;
  return `T${season}${episode ? `E${episode}` : ''}`;
}

function episodesInSeason(seasons: unknown, season: number): number {
  if (!Array.isArray(seasons)) return 0;
  const found = seasons.find((s) => s && typeof s === 'object' && (s as { season_number?: unknown }).season_number === season);
  const count = (found as { episode_count?: unknown } | undefined)?.episode_count;
  return typeof count === 'number' && count > 0 ? count : 0;
}

/**
 * `entry`: undefined = a lista ainda não carregou (ou falhou); null = o título
 * não está na lista.
 */
export function checkSpoiler(target: SpoilerTarget, entry: WatchEntry | null | undefined): SpoilerCheck {
  if (target.isOwner) return VISIBLE;

  const season = target.titleType === 'movie' ? null : target.season || null;
  const episode = season ? target.episode || null : null;

  // Review sem episódio (filme ou série inteira): vale só o aviso de quem escreveu
  if (target.kind === 'review' && !season) return VISIBLE;

  if (entry === undefined) return hide('Não deu para conferir se você já viu esta parte.');
  if (entry?.status === 'watched') return VISIBLE;
  if (target.titleType === 'movie') return hide('Você ainda não marcou este filme como assistido.');

  const what = target.kind === 'review' ? 'Esta review' : 'Esta teoria';
  if (!season) return hide(`${what} pode falar de qualquer ponto da série, e você ainda não terminou.`);

  const progress = parseProgress(entry?.progress ?? null);
  const last = furthestWatched(progress);
  if (last) {
    if (last.season > season) return VISIBLE;
    if (last.season === season) {
      if (episode) {
        if (last.episode >= episode) return VISIBLE;
      } else {
        const total = episodesInSeason(entry?.titles?.seasons, season);
        if (total && watchedInSeason(progress, season) >= total) return VISIBLE;
      }
    }
  }

  const where = last ? `Você está no ${episodeLabel(last.season, last.episode)}.` : 'Você ainda não marcou nenhum episódio.';
  return hide(episode ? `${what} vai até ${episodeLabel(season, episode)}. ${where}` : `${what} fala da temporada ${season} inteira. ${where}`);
}
