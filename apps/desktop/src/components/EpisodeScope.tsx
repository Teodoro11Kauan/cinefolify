import { useTMDBTVDetails } from '@cinefolify/core/hooks';
import { Field, Select } from './ui';

export interface EpisodeScope {
  season: number | null;
  episode: number | null;
}

/** Até onde a teoria vai. Filmes não têm o que escolher. */
export function EpisodeScopeField({ type, tmdbId, value, onChange }: { type: 'movie' | 'tv'; tmdbId: number; value: EpisodeScope; onChange: (next: EpisodeScope) => void }) {
  const tv = useTMDBTVDetails(type === 'tv' ? tmdbId : null);
  if (type !== 'tv') return null;
  const seasons = (tv.data?.seasons ?? []).filter((s) => s.season_number > 0 && s.episode_count > 0);
  if (!seasons.length) return null;
  const episodes = seasons.find((s) => s.season_number === value.season)?.episode_count ?? 0;
  return (
    <Field label="Até onde a teoria vai?" hint="Quem ainda não chegou lá vê um aviso no lugar do nome e do texto.">
      <div className="grid max-w-xl grid-cols-2 gap-2">
        <Select aria-label="Temporada" value={value.season ?? ''} onChange={(e) => onChange({ season: e.target.value ? Number(e.target.value) : null, episode: null })}>
          <option value="">Série inteira</option>
          {seasons.map((s) => (
            <option key={s.season_number} value={s.season_number}>
              Temporada {s.season_number}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Episódio"
          value={value.episode ?? ''}
          disabled={!value.season}
          onChange={(e) => onChange({ season: value.season, episode: e.target.value ? Number(e.target.value) : null })}
        >
          <option value="">{value.season ? 'Temporada toda' : 'Episódio'}</option>
          {Array.from({ length: episodes }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              Até o episódio {n}
            </option>
          ))}
        </Select>
      </div>
    </Field>
  );
}
