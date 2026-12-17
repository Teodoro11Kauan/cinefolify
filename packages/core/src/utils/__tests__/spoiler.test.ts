import { describe, expect, it } from 'vitest';
import { checkSpoiler, episodeLabel, type SpoilerTarget, type WatchEntry } from '../spoiler';

const theory = (patch: Partial<SpoilerTarget> = {}): SpoilerTarget => ({ kind: 'theory', titleId: 1, titleType: 'tv', ...patch });
const entry = (watched: Record<string, number[]>, patch: Partial<WatchEntry> = {}): WatchEntry => ({
  title_id: 1,
  status: 'watching',
  progress: { watched },
  titles: { seasons: [{ season_number: 1, episode_count: 3 }, { season_number: 2, episode_count: 2 }] },
  ...patch,
});

describe('checkSpoiler: teoria de série', () => {
  it('cobre o que está à frente e diz onde a pessoa está', () => {
    const r = checkSpoiler(theory({ season: 2, episode: 5 }), entry({ 1: [1, 2] }));
    expect(r).toEqual({ hidden: true, message: 'Esta teoria vai até T2E5. Você está no T1E2.' });
  });

  it('libera ao alcançar o episódio exato', () => {
    const t = theory({ season: 1, episode: 2 });
    expect(checkSpoiler(t, entry({ 1: [1] })).hidden).toBe(true);
    expect(checkSpoiler(t, entry({ 1: [1, 2] })).hidden).toBe(false);
  });

  it('compara temporada antes do episódio', () => {
    expect(checkSpoiler(theory({ season: 1, episode: 10 }), entry({ 2: [1] })).hidden).toBe(false);
    expect(checkSpoiler(theory({ season: 2, episode: 1 }), entry({ 1: [1, 2, 3] })).hidden).toBe(true);
  });

  it('temporada inteira: só depois de ver todos os episódios dela', () => {
    const t = theory({ season: 1 });
    expect(checkSpoiler(t, entry({ 1: [3] })).hidden).toBe(true);
    expect(checkSpoiler(t, entry({ 1: [1, 2, 3] })).hidden).toBe(false);
    expect(checkSpoiler(t, entry({ 1: [1, 2, 3] }, { titles: null })).hidden).toBe(true);
    expect(checkSpoiler(t, entry({ 2: [1] }, { titles: null })).hidden).toBe(false);
  });

  it('sem episódio informado: só para quem terminou', () => {
    expect(checkSpoiler(theory(), entry({ 1: [1, 2, 3], 2: [1] })).hidden).toBe(true);
    expect(checkSpoiler(theory(), entry({}, { status: 'watched' })).hidden).toBe(false);
  });

  it('fora da lista, só interesse ou lista não carregada: cobre', () => {
    const t = theory({ season: 1, episode: 1 });
    expect(checkSpoiler(t, null).message).toContain('ainda não marcou nenhum episódio');
    expect(checkSpoiler(t, entry({}, { status: 'interested', progress: null })).hidden).toBe(true);
    expect(checkSpoiler(t, undefined).hidden).toBe(true);
  });

  it('quem escreveu sempre vê', () => {
    expect(checkSpoiler(theory({ season: 9, isOwner: true }), undefined)).toEqual({ hidden: false, message: null });
  });
});

describe('checkSpoiler: filmes e reviews', () => {
  it('teoria de filme abre quando está como assistido', () => {
    const t = theory({ titleType: 'movie' });
    expect(checkSpoiler(t, null).hidden).toBe(true);
    expect(checkSpoiler(t, entry({}, { status: 'interested' })).hidden).toBe(true);
    expect(checkSpoiler(t, entry({}, { status: 'watched' })).hidden).toBe(false);
  });

  it('review de episódio segue a mesma regra', () => {
    const r = theory({ kind: 'review', season: 2, episode: 1 });
    expect(checkSpoiler(r, entry({ 1: [1] })).message).toBe('Esta review vai até T2E1. Você está no T1E1.');
    expect(checkSpoiler(r, entry({ 2: [1] })).hidden).toBe(false);
  });

  it('review sem episódio depende só do aviso do autor', () => {
    expect(checkSpoiler(theory({ kind: 'review' }), null).hidden).toBe(false);
    expect(checkSpoiler(theory({ kind: 'review', titleType: 'movie' }), undefined).hidden).toBe(false);
  });
});

it('episodeLabel', () => {
  expect(episodeLabel(2, 5)).toBe('T2E5');
  expect(episodeLabel(2)).toBe('T2');
  expect(episodeLabel(null, 5)).toBeNull();
});
