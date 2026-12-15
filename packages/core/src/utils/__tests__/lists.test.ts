import { describe, expect, it } from 'vitest';
import {
  buildListExport,
  computeListStats,
  countActiveFilters,
  EMPTY_FILTERS,
  entryProgress,
  filterEntries,
  formatWatchTime,
  parseListExport,
  sortEntries,
  type ListEntry,
} from '../lists';

const drama = { id: 18, name: 'Drama' };
const scifi = { id: 878, name: 'Ficção científica' };
const comedy = { id: 35, name: 'Comédia' };

function entry(partial: Omit<Partial<ListEntry>, 'titles'> & { titles: Partial<NonNullable<ListEntry['titles']>> }): ListEntry {
  return {
    id: Math.random().toString(36).slice(2),
    status: 'watched',
    rating_overall: null,
    progress: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...partial,
    titles: {
      id: 1,
      tmdb_id: 1,
      type: 'movie',
      title: 'Sem título',
      genres: [],
      ...partial.titles,
    },
  };
}

const entries: ListEntry[] = [
  entry({
    status: 'watched',
    rating_overall: 9,
    created_at: '2026-03-01T00:00:00Z',
    updated_at: '2026-03-02T00:00:00Z',
    titles: { tmdb_id: 603, type: 'movie', title: 'Matrix', genres: [scifi], release_date: '1999-03-31', runtime: 136 },
  }),
  entry({
    status: 'watching',
    rating_overall: 7.5,
    progress: { watched: { '1': [1, 2, 3] } },
    created_at: '2026-02-01T00:00:00Z',
    updated_at: '2026-04-01T00:00:00Z',
    titles: {
      tmdb_id: 1399,
      type: 'tv',
      title: 'Game of Thrones',
      genres: [drama, scifi],
      first_air_date: '2011-04-17',
      number_of_episodes: 73,
      episode_run_time: [60],
    },
  }),
  entry({
    status: 'interested',
    created_at: '2026-05-01T00:00:00Z',
    titles: { tmdb_id: 2316, type: 'tv', title: 'The Office', genres: [comedy], first_air_date: '2005-03-24', number_of_episodes: 201 },
  }),
  entry({
    status: 'watched',
    rating_overall: 8,
    created_at: '2026-01-15T00:00:00Z',
    titles: { tmdb_id: 27205, type: 'movie', title: 'A Origem', genres: [scifi, drama], release_date: '2010-07-15' },
  }),
];

describe('filterEntries', () => {
  it('sem filtros devolve tudo', () => {
    expect(filterEntries(entries, EMPTY_FILTERS)).toHaveLength(4);
    expect(countActiveFilters(EMPTY_FILTERS)).toBe(0);
  });

  it('filtra por tipo, gênero, ano e nota', () => {
    expect(filterEntries(entries, { type: 'tv' }).map((e) => e.titles!.title)).toEqual(['Game of Thrones', 'The Office']);
    expect(filterEntries(entries, { genreIds: [35] })).toHaveLength(1);
    expect(filterEntries(entries, { yearFrom: 2005, yearTo: 2011 }).map((e) => e.titles!.title)).toEqual([
      'Game of Thrones',
      'The Office',
      'A Origem',
    ]);
    expect(filterEntries(entries, { minRating: 8 }).map((e) => e.titles!.title)).toEqual(['Matrix', 'A Origem']);
  });

  it('busca ignora acento e caixa', () => {
    expect(filterEntries(entries, { query: 'origem' })).toHaveLength(1);
    expect(filterEntries(entries, { query: 'ÓRIGEM' })).toHaveLength(1);
  });

  it('"não assistidos" pega só o que não começou', () => {
    const started = filterEntries(entries, { unwatchedOnly: true }).map((e) => e.titles!.title);
    expect(started).toEqual(['The Office']);
  });
});

describe('sortEntries', () => {
  it('ordena por nota com sem-nota no fim', () => {
    expect(sortEntries(entries, 'rating').map((e) => e.titles!.title)).toEqual(['Matrix', 'A Origem', 'Game of Thrones', 'The Office']);
  });

  it('ordena por título em pt-BR', () => {
    expect(sortEntries(entries, 'title').map((e) => e.titles!.title)).toEqual(['A Origem', 'Game of Thrones', 'Matrix', 'The Office']);
  });

  it('ordena por adicionado, atividade, lançamento e progresso', () => {
    expect(sortEntries(entries, 'recent')[0].titles!.title).toBe('The Office');
    expect(sortEntries(entries, 'activity')[0].titles!.title).toBe('Game of Thrones');
    expect(sortEntries(entries, 'release')[0].titles!.title).toBe('Game of Thrones');
    expect(sortEntries(entries, 'progress').map((e) => e.titles!.title).slice(0, 2)).toEqual(['Matrix', 'A Origem']);
  });

  it('não muda o array original', () => {
    const copy = [...entries];
    sortEntries(entries, 'title');
    expect(entries).toEqual(copy);
  });
});

describe('estatísticas', () => {
  const stats = computeListStats(entries);

  it('contagens', () => {
    expect(stats.total).toBe(4);
    expect(stats.byStatus).toEqual({ watched: 2, watching: 1, interested: 1 });
    expect(stats.movies).toBe(2);
    expect(stats.series).toBe(2);
    expect(stats.moviesWatched).toBe(2);
    expect(stats.episodesWatched).toBe(3);
  });

  it('tempo assistido usa duração real e marca estimativa', () => {
    // Matrix 136 + A Origem (sem duração → 110) + 3 eps × 60
    expect(stats.minutesWatched).toBe(136 + 110 + 180);
    expect(stats.estimated).toBe(true);
  });

  it('nota média, gêneros e ano favoritos', () => {
    expect(stats.averageRating).toBe(8.2);
    expect(stats.topGenres[0]).toMatchObject({ name: 'Ficção científica', count: 3 });
    expect(stats.favoriteYear?.year).toBe(2011);
  });

  it('progresso de série', () => {
    expect(entryProgress(entries[1])).toBeCloseTo(3 / 73);
    expect(entryProgress(entries[0])).toBe(1);
  });

  it('formatWatchTime', () => {
    expect(formatWatchTime(45)).toBe('45 min');
    expect(formatWatchTime(125)).toBe('2 h');
    expect(formatWatchTime(60 * 24)).toBe('1 dia');
    expect(formatWatchTime(60 * 52)).toBe('2 dias e 4 h');
  });
});

describe('export / import', () => {
  it('ida e volta', () => {
    const exported = buildListExport(entries, new Date('2026-12-15T12:00:00Z'));
    expect(exported.items).toHaveLength(4);
    expect(exported.items[1]).toMatchObject({ tmdb_id: 1399, type: 'tv', status: 'watching', year: 2011 });
    const parsed = parseListExport(JSON.stringify(exported));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.data.items).toHaveLength(4);
  });

  it('recusa JSON quebrado e arquivo de outro app', () => {
    expect(parseListExport('{oops')).toEqual({ ok: false, error: 'O arquivo não é um JSON válido.' });
    const other = parseListExport(JSON.stringify({ app: 'letterboxd', items: [] }));
    expect(other.ok).toBe(false);
    if (!other.ok) expect(other.error).toMatch(/não foi exportado pelo Cinefolify/);
  });

  it('aponta o campo errado', () => {
    const bad = parseListExport(
      JSON.stringify({ app: 'cinefolify', version: 1, exported_at: 'x', items: [{ tmdb_id: 1, type: 'anime', title: 'x', status: 'watched' }] })
    );
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.error).toMatch(/items\.0\.type/);
  });

  it('remove duplicados do arquivo', () => {
    const raw = {
      app: 'cinefolify',
      version: 1,
      exported_at: 'x',
      items: [
        { tmdb_id: 1, type: 'movie', title: 'a', status: 'interested' },
        { tmdb_id: 1, type: 'movie', title: 'a', status: 'watched' },
      ],
    };
    const parsed = parseListExport(JSON.stringify(raw));
    expect(parsed.ok && parsed.data.items).toEqual([{ tmdb_id: 1, type: 'movie', title: 'a', status: 'watched' }]);
  });
});
