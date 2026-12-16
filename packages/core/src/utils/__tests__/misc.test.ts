import { describe, expect, it } from 'vitest';
import { clampScore, parseCriteriaScores, sortCriteria, weightedScore } from '../criteria';
import { buildShareMessage, parseTitleRouteId, titleRouteId } from '../share';
import { passwordSchema, passwordStrength, suggestUsername, usernameSchema, validationError } from '../validation';
import { countWatched, nextEpisode, parseProgress, setEpisodes } from '../progress';

describe('critérios', () => {
  it('média ponderada arredonda para 0.5', () => {
    expect(weightedScore([{ value: 8, weight: 1 }, { value: 9, weight: 1 }])).toBe(8.5);
    expect(weightedScore([{ value: 10, weight: 3 }, { value: 4, weight: 1 }])).toBe(8.5);
    expect(weightedScore([])).toBeNull();
  });

  it('lê JSON antigo/quebrado sem estourar', () => {
    const parsed = parseCriteriaScores([
      { id: 'a', name: 'Roteiro', value: 8.3, weight: 2 },
      { name: 'Atuação', score: 11 },
      { id: 'x' },
      null,
      'lixo',
    ]);
    expect(parsed).toEqual([
      { id: 'a', name: 'Roteiro', value: 8.5, weight: 2 },
      { id: 'Atuação', name: 'Atuação', value: 10, weight: 1 },
    ]);
    expect(parseCriteriaScores('nada')).toEqual([]);
  });

  it('clampScore e ordenação (globais primeiro)', () => {
    expect(clampScore(-1)).toBe(0);
    expect(clampScore(7.26)).toBe(7.5);
    const sorted = sortCriteria([
      { id: '1', name: 'Meu', weight: 1, user_id: 'u' },
      { id: '2', name: 'Direção', weight: 1, user_id: null, sort_order: 3 },
      { id: '3', name: 'Roteiro', weight: 1, user_id: null, sort_order: 1 },
    ]);
    expect(sorted.map((c) => c.name)).toEqual(['Roteiro', 'Direção', 'Meu']);
  });
});

describe('rotas e compartilhamento', () => {
  it('id de rota do título', () => {
    expect(titleRouteId('tv', 1399)).toBe('tv-1399');
    expect(parseTitleRouteId('movie-603')).toEqual({ type: 'movie', tmdbId: 603 });
    expect(parseTitleRouteId(['tv-1'])).toEqual({ type: 'tv', tmdbId: 1 });
    expect(parseTitleRouteId('anime-1')).toBeNull();
    expect(parseTitleRouteId(undefined)).toBeNull();
  });

  it('mensagem de review não vaza spoiler', () => {
    const share = buildShareMessage({
      kind: 'review',
      titleName: 'Game of Thrones',
      type: 'tv',
      tmdbId: 1399,
      author: 'kauan',
      rating: 9.5,
      body: 'Final ||Bran vira rei|| polêmico',
      season: 8,
      episode: 6,
    });
    expect(share.message).toContain('@kauan sobre Game of Thrones T8E6 — 9,5/10');
    expect(share.message).toContain('[spoiler]');
    expect(share.message).not.toContain('Bran');
    expect(share.url).toBe('https://www.themoviedb.org/tv/1399');
  });
});

describe('validação', () => {
  it('username', () => {
    expect(validationError(usernameSchema, 'Kauan_T')).toBeNull();
    expect(validationError(usernameSchema, 'ka')).toMatch(/pelo menos 3/);
    expect(validationError(usernameSchema, 'kauã')).toMatch(/sem acento/);
  });

  it('senha', () => {
    expect(validationError(passwordSchema, 'abc12345')).toBeNull();
    expect(validationError(passwordSchema, 'abcdefgh')).toMatch(/número/);
    expect(passwordStrength('')).toBe(0);
    expect(passwordStrength('Abcdefgh1234!')).toBe(4);
  });

  it('sugestão de username', () => {
    expect(suggestUsername('Kauã Teodoro')).toBe('kaua_teodoro');
    expect(suggestUsername('jo@ex.com')).toMatch(/^jo[a-z]{1,2}$/);
  });
});

describe('progresso de série', () => {
  it('marca, desmarca e acha o próximo episódio', () => {
    let p = parseProgress(null);
    p = setEpisodes(p, 1, [1, 2], true, new Date('2026-01-01'));
    expect(countWatched(p)).toBe(2);
    const seasons = [
      { season_number: 1, episode_count: 2 },
      { season_number: 2, episode_count: 3 },
    ];
    expect(nextEpisode(p, seasons)).toMatchObject({ season: 2, episode: 1 });
    p = setEpisodes(p, 1, [2], false);
    expect(countWatched(p)).toBe(1);
    expect(nextEpisode(p, seasons)).toMatchObject({ season: 1, episode: 2 });
  });
});
