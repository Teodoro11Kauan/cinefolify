import { describe, expect, it } from 'vitest';
import { airedEpisodes, countWatched, markAllEpisodes, parseProgress } from '../progress';

const now = new Date('2026-12-17T12:00:00Z');
const s = (season_number: number, episode_count: number, air_date: string | null = '2020-01-01') => ({ season_number, episode_count, air_date });
const brief = (list: ReturnType<typeof airedEpisodes>) => list.map((x) => [x.season, x.episodes[0], x.episodes.at(-1)]);

describe('airedEpisodes', () => {
  it('série no ar: para no último episódio exibido e ignora especiais', () => {
    const seasons = [s(0, 5), s(1, 8), s(2, 10), s(3, 8, '2027-05-01')];
    expect(brief(airedEpisodes(seasons, { season_number: 2, episode_number: 4 }, now))).toEqual([
      [1, 1, 8],
      [2, 1, 4],
    ]);
  });

  it('numeração corrida (animes): a temporada 2 continua de onde a 1 parou', () => {
    const r = airedEpisodes([s(1, 61), s(2, 16), s(3, 14)], { season_number: 3, episode_number: 85 }, now);
    expect(brief(r)).toEqual([
      [1, 1, 61],
      [2, 62, 77],
      [3, 78, 85],
    ]);
  });

  it('sem o último episódio: usa a data de estreia das temporadas', () => {
    const seasons = [s(1, 3), s(2, 3, '2027-01-01'), s(3, 3, null)];
    expect(brief(airedEpisodes(seasons, null, now))).toEqual([[1, 1, 3]]);
    expect(brief(airedEpisodes(seasons, { season_number: 0, episode_number: 2 }, now))).toEqual([[1, 1, 3]]);
  });
});

it('markAllEpisodes soma ao que já estava marcado e aponta o último', () => {
  const before = parseProgress({ watched: { 1: [2], 5: [1] } });
  const after = markAllEpisodes(before, [{ season: 1, episodes: [1, 2, 3] }, { season: 2, episodes: [1] }], now);
  expect(after.watched).toEqual({ 1: [1, 2, 3], 2: [1], 5: [1] });
  expect([after.season, after.episode, countWatched(after)]).toEqual([2, 1, 5]);
  expect(before.watched).toEqual({ 1: [2], 5: [1] });
});
