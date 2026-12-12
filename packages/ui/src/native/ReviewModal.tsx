import { useEffect, useState } from 'react';
import { Switch, View } from 'react-native';
import { Button } from './Button';
import { Input } from './Input';
import { Modal } from './Modal';
import { RatingInput } from './Rating';
import { Segmented } from './Segmented';
import { Select } from './Select';
import { Text } from './Text';
import { useThemeColors } from './theme';

export type ReviewVisibility = 'public' | 'followers' | 'private';

/** Mesmos nomes das colunas de `reviews`: vai direto para o insert. */
export interface ReviewFormData {
  rating_overall: number;
  content: string;
  spoilers: boolean;
  visibility: ReviewVisibility;
  season_number: number | null;
  episode_number: number | null;
}

export interface ReviewSeason {
  season_number: number;
  episode_count: number;
  name?: string;
}

export interface ReviewModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: ReviewFormData) => Promise<void>;
  /** Nome do filme/série, mostrado no cabeçalho. */
  titleName: string;
  /** Temporadas (só séries). Sem elas a review é sempre do título inteiro. */
  seasons?: ReviewSeason[];
  initial?: Partial<ReviewFormData>;
}

const MAX = 5000;

export function ReviewModal({ visible, onClose, onSubmit, titleName, seasons = [], initial }: ReviewModalProps) {
  const colors = useThemeColors();
  const realSeasons = seasons.filter((s) => s.season_number > 0 && s.episode_count > 0);
  const [scope, setScope] = useState<'title' | 'episode'>(initial?.episode_number ? 'episode' : 'title');
  const [season, setSeason] = useState<number | null>(initial?.season_number ?? realSeasons[0]?.season_number ?? null);
  const [episode, setEpisode] = useState<number | null>(initial?.episode_number ?? null);
  const [rating, setRating] = useState(initial?.rating_overall ?? 0);
  const [content, setContent] = useState(initial?.content ?? '');
  const [spoilers, setSpoilers] = useState(initial?.spoilers ?? false);
  const [visibility, setVisibility] = useState<ReviewVisibility>(initial?.visibility ?? 'public');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Episódio escolhido some se a temporada mudar para uma com menos episódios
  const episodeCount = realSeasons.find((s) => s.season_number === season)?.episode_count ?? 0;
  useEffect(() => {
    if (episode && episode > episodeCount) setEpisode(null);
  }, [episode, episodeCount]);

  const submit = async () => {
    if (rating <= 0) return setError('Dê uma nota antes de publicar.');
    if (!content.trim()) return setError('Escreva pelo menos uma frase.');
    if (scope === 'episode' && (!season || !episode)) return setError('Escolha a temporada e o episódio.');
    setError(null);
    setSaving(true);
    try {
      await onSubmit({
        rating_overall: rating,
        content: content.trim(),
        spoilers,
        visibility,
        season_number: scope === 'episode' ? season : null,
        episode_number: scope === 'episode' ? episode : null,
      });
    } catch (e: any) {
      setError(e?.message ?? 'Não deu para publicar. Tente de novo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title={initial ? 'Editar review' : 'Nova review'}
      description={titleName}
      footer={
        <>
          <Button variant="outline" onPress={onClose} style={{ flex: 1 }}>
            Cancelar
          </Button>
          <Button onPress={submit} loading={saving} style={{ flex: 1 }}>
            Publicar
          </Button>
        </>
      }
    >
      <View className="gap-5">
        {realSeasons.length > 0 && (
          <View className="gap-3">
            <Segmented
              value={scope}
              onChange={setScope}
              accessibilityLabel="Sobre o que é a review"
              options={[
                { value: 'title', label: 'Série inteira' },
                { value: 'episode', label: 'Um episódio' },
              ]}
            />
            {scope === 'episode' && (
              <View className="flex-row gap-3">
                <Select
                  className="flex-1"
                  label="Temporada"
                  value={season != null ? String(season) : null}
                  onChange={(v) => setSeason(Number(v))}
                  options={realSeasons.map((s) => ({ value: String(s.season_number), label: `Temporada ${s.season_number}` }))}
                />
                <Select
                  className="flex-1"
                  label="Episódio"
                  placeholder="Escolher"
                  value={episode != null ? String(episode) : null}
                  onChange={(v) => setEpisode(Number(v))}
                  options={Array.from({ length: episodeCount }, (_, i) => ({ value: String(i + 1), label: `Episódio ${i + 1}` }))}
                />
              </View>
            )}
          </View>
        )}

        <RatingInput value={rating} onChange={setRating} />

        <Input
          label="Sua review"
          placeholder="O que ficou com você depois dos créditos?"
          value={content}
          onChangeText={(t) => setContent(t.slice(0, MAX))}
          multiline
          inputClassName="min-h-[140px]"
          hint={`${content.length}/${MAX}`}
        />

        <View className="flex-row items-center justify-between gap-4">
          <View className="flex-1">
            <Text className="text-body-md font-medium">Tem spoiler</Text>
            <Text className="text-caption text-fg-muted">O texto fica escondido até a pessoa tocar.</Text>
          </View>
          <Switch
            value={spoilers}
            onValueChange={setSpoilers}
            trackColor={{ true: colors.accent, false: colors.border }}
            thumbColor={colors['bg-elevated']}
            accessibilityLabel="Tem spoiler"
          />
        </View>

        <View className="gap-2">
          <Text className="text-body-sm font-medium">Quem pode ver</Text>
          <Segmented
            value={visibility}
            onChange={setVisibility}
            accessibilityLabel="Quem pode ver"
            options={[
              { value: 'public', label: 'Todos' },
              { value: 'followers', label: 'Seguidores' },
              { value: 'private', label: 'Só eu' },
            ]}
          />
        </View>

        {error && <Text className="text-body-sm text-error" accessibilityLiveRegion="polite">{error}</Text>}
      </View>
    </Modal>
  );
}
