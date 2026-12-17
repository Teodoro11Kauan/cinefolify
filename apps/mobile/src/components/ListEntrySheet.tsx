import { useEffect, useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useDeleteUserTitle, useUpsertUserTitle, type UserTitleRow } from '@cinefolify/core/hooks';
import { cn, parseCriteriaScores, weightedScore, type CriterionScore, type SeasonEpisodes } from '@cinefolify/core/utils';
import type { Json } from '@cinefolify/core/db.types';
import { Button, Modal, RatingInput, Segmented, Text, useThemeColors, useToast } from '@cinefolify/ui';
import { CriteriaRating } from './CriteriaRating';

type Status = 'watched' | 'watching' | 'interested';

const STATUS: { value: Status; label: string; hint: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: 'interested', label: 'Quero ver', hint: 'Fica guardado para depois', icon: 'bookmark-outline' },
  { value: 'watching', label: 'Assistindo', hint: 'Acompanha episódios e progresso', icon: 'play-circle-outline' },
  { value: 'watched', label: 'Assistido', hint: 'Já viu inteiro', icon: 'checkmark-circle-outline' },
];

/**
 * Folha para pôr/editar um título na lista: status, nota (única ou por
 * critérios), notas privadas e remover.
 */
export function ListEntrySheet({
  visible,
  onClose,
  userId,
  titleId,
  titleName,
  entry,
  isMovie,
  airedEpisodes,
}: {
  visible: boolean;
  onClose: () => void;
  userId: string;
  titleId: number;
  titleName: string;
  entry: UserTitleRow | null | undefined;
  isMovie: boolean;
  /** Série: o que já saiu, para marcar tudo ao escolher Assistido */
  airedEpisodes?: SeasonEpisodes[];
}) {
  const colors = useThemeColors();
  const { toast } = useToast();
  const upsert = useUpsertUserTitle();
  const remove = useDeleteUserTitle();

  const [status, setStatus] = useState<Status>('interested');
  const [mode, setMode] = useState<'single' | 'criteria'>('single');
  const [rating, setRating] = useState<number | null>(null);
  const [criteria, setCriteria] = useState<CriterionScore[]>([]);
  const [notes, setNotes] = useState('');

  // Abre sempre com os dados atuais da entrada
  useEffect(() => {
    if (!visible) return;
    const scores = parseCriteriaScores(entry?.rating_criteria);
    setStatus((entry?.status as Status) ?? (isMovie ? 'interested' : 'watching'));
    setCriteria(scores);
    setMode(scores.length ? 'criteria' : 'single');
    setRating(entry?.rating_overall != null ? Number(entry.rating_overall) : null);
    setNotes(entry?.notes ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, entry === undefined]);

  const finalRating = mode === 'criteria' ? weightedScore(criteria) : rating;

  const save = () => {
    upsert.mutate(
      {
        userId,
        titleId,
        status,
        rating_overall: finalRating,
        rating_criteria: (mode === 'criteria' && criteria.length ? criteria : null) as unknown as Json,
        notes: notes.trim() || null,
        airedEpisodes,
      },
      {
        onSuccess: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          toast({ type: 'success', title: entry ? 'Lista atualizada' : `${STATUS.find((s) => s.value === status)!.label}: salvo` });
          onClose();
        },
        onError: (e) => toast({ type: 'error', title: 'Não deu para salvar', description: e.message }),
      }
    );
  };

  const confirmRemove = () =>
    Alert.alert('Tirar da lista?', 'Some também o progresso de episódios e a nota deste título.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Tirar',
        style: 'destructive',
        onPress: () =>
          remove.mutate(entry!.id, {
            onSuccess: () => {
              toast({ type: 'success', title: 'Removido da lista' });
              onClose();
            },
            onError: (e) => toast({ type: 'error', title: 'Não deu para remover', description: e.message }),
          }),
      },
    ]);

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title={entry ? 'Na sua lista' : 'Adicionar à lista'}
      description={titleName}
      footer={
        <>
          {entry?.id ? (
            <Button variant="ghost" onPress={confirmRemove} loading={remove.isPending} textClassName="text-error">
              Remover
            </Button>
          ) : null}
          <Button className="flex-1" onPress={save} loading={upsert.isPending}>
            Salvar
          </Button>
        </>
      }
    >
      <View className="gap-6">
        <View className="gap-2">
          {STATUS.map((s) => {
            const active = status === s.value;
            return (
              <Pressable
                key={s.value}
                onPress={() => {
                  Haptics.selectionAsync();
                  setStatus(s.value);
                }}
                className={cn(
                  'flex-row items-center gap-3 rounded-xl border px-4 py-3 active:opacity-70',
                  active ? 'border-accent bg-accent-light' : 'border-border bg-bg-elevated'
                )}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
              >
                <Ionicons name={s.icon} size={20} color={active ? colors['accent-text'] : colors['fg-muted']} />
                <View className="flex-1">
                  <Text className={cn('text-body-md', active && 'font-semibold')}>{s.label}</Text>
                  <Text className="text-caption text-fg-muted">{s.value === 'watched' && airedEpisodes?.length ? 'Marca todos os episódios que já saíram' : s.hint}</Text>
                </View>
                {active && <Ionicons name="checkmark" size={20} color={colors['accent-text']} />}
              </Pressable>
            );
          })}
        </View>

        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <Text className="text-heading-sm">Sua nota</Text>
            <Segmented
              value={mode}
              onChange={setMode}
              options={[
                { value: 'single', label: 'Única' },
                { value: 'criteria', label: 'Critérios' },
              ]}
              accessibilityLabel="Tipo de nota"
            />
          </View>
          {mode === 'single' ? (
            <View className="items-center gap-2">
              <RatingInput value={rating ?? 0} onChange={setRating} />
              {rating != null && (
                <Pressable onPress={() => setRating(null)} hitSlop={8} accessibilityRole="button">
                  <Text className="text-caption text-fg-subtle">Tirar a nota</Text>
                </Pressable>
              )}
            </View>
          ) : (
            <CriteriaRating userId={userId} value={criteria} onChange={setCriteria} />
          )}
        </View>

        <View className="gap-2">
          <Text className="text-heading-sm">Notas privadas</Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Onde parou, com quem viu, o que lembrar. Só você vê."
            placeholderTextColor={colors['fg-subtle']}
            multiline
            textAlignVertical="top"
            className="min-h-[96px] rounded-xl border border-border bg-bg-elevated px-4 py-3 text-body-md text-fg"
            style={{ fontFamily: 'Poppins_400Regular' }}
            accessibilityLabel="Notas privadas"
          />
        </View>
      </View>
    </Modal>
  );
}
