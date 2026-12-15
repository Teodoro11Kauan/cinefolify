import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useCreateReview, useReview, useTitle, useTMDBTVDetails, useUpdateReview, getTitleName, useDraft } from '@cinefolify/core/hooks';
import { parseCriteriaScores, parseTitleRouteId, weightedScore, type CriterionScore } from '@cinefolify/core/utils';
import type { Json } from '@cinefolify/core/db.types';
import { RatingInput, Segmented, Select, Skeleton, Text, formatRating, useToast } from '@cinefolify/ui';
import { MarkdownEditor } from '../../src/components/MarkdownEditor';
import { CriteriaRating } from '../../src/components/CriteriaRating';
import { EditorHeader, TitleStrip, ToggleRow, VisibilityPicker, type Visibility } from '../../src/components/EditorChrome';
import { useMe } from '../../src/lib/session';

interface ReviewDraft {
  content: string;
  mode: 'single' | 'criteria';
  rating: number | null;
  criteria: CriterionScore[];
  spoilers: boolean;
  visibility: Visibility;
  season: number | null;
  episode: number | null;
}

interface Season {
  season_number: number;
  episode_count: number;
}

const toInt = (v: string | undefined) => {
  const n = v ? parseInt(v, 10) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
};

/**
 * Escrever/editar review. Rota: /review/editor?title=tv-1399[&season=2&episode=3]
 * ou /review/editor?id=<uuid> para editar. Reviews novas guardam rascunho sozinhas.
 */
export default function ReviewEditorScreen() {
  const params = useLocalSearchParams<{ title?: string; id?: string; season?: string; episode?: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const { userId } = useMe();
  const isEdit = !!params.id;

  const existing = useReview(params.id ?? null, userId);
  const ref = isEdit
    ? existing.data?.titles
      ? { type: existing.data.titles.type, tmdbId: existing.data.titles.tmdb_id }
      : null
    : parseTitleRouteId(params.title);
  const title = useTitle(ref?.type ?? null, ref?.tmdbId ?? null);
  const tv = useTMDBTVDetails(ref?.type === 'tv' && !(Array.isArray(title.data?.seasons) && title.data.seasons.length) ? ref.tmdbId : null);

  const initial: ReviewDraft = {
    content: '',
    mode: 'single',
    rating: null,
    criteria: [],
    spoilers: false,
    visibility: 'public',
    season: toInt(params.season),
    episode: toInt(params.episode),
  };
  const draft = useDraft<ReviewDraft>(isEdit ? null : params.title ? `review:${params.title}` : null, initial);
  const d = draft.value;
  const set = (patch: Partial<ReviewDraft>) => draft.setValue((prev) => ({ ...prev, ...patch }));

  // Editando: carrega a review uma vez
  const populated = useRef(false);
  const [baseline, setBaseline] = useState<string | null>(null);
  useEffect(() => {
    if (!isEdit || populated.current || !existing.data) return;
    populated.current = true;
    const r = existing.data;
    const criteria = parseCriteriaScores(r.rating_criteria);
    const next: ReviewDraft = {
      content: r.content,
      mode: criteria.length ? 'criteria' : 'single',
      rating: Number(r.rating_overall),
      criteria,
      spoilers: !!r.spoilers,
      visibility: (r.visibility ?? 'public') as Visibility,
      season: r.season_number,
      episode: r.episode_number,
    };
    draft.setValue(next);
    setBaseline(JSON.stringify(next));
  }, [isEdit, existing.data, draft.setValue]);

  // Avisa uma vez quando abriu com rascunho salvo
  const announced = useRef(false);
  useEffect(() => {
    if (draft.restored && !announced.current) {
      announced.current = true;
      toast({ type: 'info', title: 'Rascunho recuperado', description: 'Continuamos de onde você parou.' });
    }
  }, [draft.restored, toast]);

  const create = useCreateReview();
  const update = useUpdateReview();
  const [error, setError] = useState<string | null>(null);

  const isTV = ref?.type === 'tv';
  const name = getTitleName(title.data) || existing.data?.titles?.title || '';
  const seasons = useMemo(
    () =>
      ((Array.isArray(title.data?.seasons) && title.data!.seasons.length ? title.data!.seasons : tv.data?.seasons ?? []) as unknown as Season[]).filter(
        (s) => s.season_number > 0 && s.episode_count > 0
      ),
    [title.data, tv.data]
  );
  const episodeCount = seasons.find((s) => s.season_number === d.season)?.episode_count ?? 0;
  const finalRating = d.mode === 'criteria' ? weightedScore(d.criteria) : d.rating;
  const dirty = isEdit ? baseline !== null && JSON.stringify(d) !== baseline : !!d.content.trim() || d.rating != null;

  const close = () => {
    if (isEdit && dirty) {
      Alert.alert('Descartar alterações?', 'O que você mudou nesta review se perde.', [
        { text: 'Continuar editando', style: 'cancel' },
        { text: 'Descartar', style: 'destructive', onPress: () => router.back() },
      ]);
      return;
    }
    if (!isEdit && dirty) toast({ type: 'default', title: 'Rascunho guardado', description: 'Fica aqui quando você voltar.' });
    router.canGoBack() ? router.back() : router.replace('/');
  };

  const submit = () => {
    if (!userId) return;
    if (finalRating == null) {
      setError(d.mode === 'criteria' ? 'Dê nota para pelo menos um critério.' : 'Dê uma nota antes de publicar.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    if (!d.content.trim()) {
      setError('Escreva alguma coisa: uma frase já vale.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    setError(null);
    const payload = {
      content: d.content.trim(),
      rating_overall: finalRating,
      rating_criteria: (d.mode === 'criteria' && d.criteria.length ? d.criteria : null) as unknown as Json,
      spoilers: d.spoilers,
      visibility: d.visibility,
      season_number: isTV ? d.season : null,
      episode_number: isTV && d.season ? d.episode : null,
    };
    const onError = (e: Error) => toast({ type: 'error', title: 'Não deu para salvar', description: e.message });

    if (isEdit) {
      update.mutate(
        { id: params.id!, ...payload },
        {
          onSuccess: () => {
            toast({ type: 'success', title: 'Review atualizada' });
            router.back();
          },
          onError,
        }
      );
      return;
    }
    const titleId = title.data?.id;
    if (!titleId) {
      toast({ type: 'error', title: 'O título não carregou', description: 'Confira a conexão e tente de novo.' });
      title.refetch();
      return;
    }
    create.mutate(
      { user_id: userId, title_id: titleId, ...payload },
      {
        onSuccess: async (row) => {
          await draft.clear();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          toast({ type: 'success', title: 'Review publicada' });
          router.replace(`/review/${row.id}` as Href);
        },
        onError,
      }
    );
  };

  const loading = (isEdit && existing.isLoading) || !draft.loaded;

  return (
    <KeyboardAvoidingView className="flex-1 bg-bg" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <EditorHeader
        title={isEdit ? 'Editar review' : 'Nova review'}
        onClose={close}
        onSubmit={submit}
        submitLabel={isEdit ? 'Salvar' : 'Publicar'}
        submitting={create.isPending || update.isPending}
        disabled={loading}
      />
      {loading ? (
        <View className="gap-4 p-5">
          <Skeleton height={64} />
          <Skeleton height={48} />
          <Skeleton height={220} />
        </View>
      ) : isEdit && !existing.data ? (
        <View className="flex-1 items-center justify-center p-8">
          <Text className="text-center text-body-md text-fg-muted">Essa review não existe mais ou não é sua.</Text>
        </View>
      ) : (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-7 p-5 pb-16">
          <TitleStrip name={name} posterPath={title.data?.poster_path ?? existing.data?.titles?.poster_path} kind={isTV ? 'Série' : 'Filme'} />

          {isTV && seasons.length > 0 && (
            <View className="flex-row gap-3">
              <Select
                className="flex-1"
                label="Sobre"
                value={d.season ? String(d.season) : 'all'}
                onChange={(v) => set({ season: v === 'all' ? null : parseInt(v, 10), episode: null })}
                options={[{ value: 'all', label: 'A série toda' }, ...seasons.map((s) => ({ value: String(s.season_number), label: `Temporada ${s.season_number}` }))]}
              />
              {d.season && episodeCount > 0 ? (
                <Select
                  className="flex-1"
                  label="Episódio"
                  value={d.episode ? String(d.episode) : 'all'}
                  onChange={(v) => set({ episode: v === 'all' ? null : parseInt(v, 10) })}
                  options={[{ value: 'all', label: 'Temporada toda' }, ...Array.from({ length: episodeCount }, (_, i) => ({ value: String(i + 1), label: `Episódio ${i + 1}` }))]}
                />
              ) : null}
            </View>
          )}

          <View className="gap-3">
            <View className="flex-row items-center justify-between">
              <Text className="text-heading-sm">
                Nota{finalRating != null ? <Text className="text-heading-sm text-accent-text">{`  ${formatRating(finalRating)}`}</Text> : null}
              </Text>
              <Segmented
                value={d.mode}
                onChange={(mode) => set({ mode })}
                options={[
                  { value: 'single', label: 'Única' },
                  { value: 'criteria', label: 'Critérios' },
                ]}
                accessibilityLabel="Tipo de nota"
              />
            </View>
            {d.mode === 'single' ? (
              <View className="items-center py-1">
                <RatingInput value={d.rating ?? 0} onChange={(rating) => set({ rating })} />
              </View>
            ) : (
              <CriteriaRating userId={userId} value={d.criteria} onChange={(criteria) => set({ criteria })} />
            )}
          </View>

          <View className="gap-2">
            <Text className="text-heading-sm">O que você achou</Text>
            <MarkdownEditor
              value={d.content}
              onChange={(content) => set({ content })}
              placeholder="Sem pressa. Conte o que ficou na cabeça depois dos créditos."
              footerNote={!isEdit && draft.savedAt ? `Rascunho salvo ${draft.savedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : null}
            />
          </View>

          <View className="gap-5 rounded-2xl border border-border bg-bg-elevated p-4">
            <ToggleRow
              label="Tem spoiler"
              hint="A review inteira fica escondida até a pessoa tocar. Para esconder só um trecho, use o botão de spoiler no editor."
              value={d.spoilers}
              onChange={(spoilers) => set({ spoilers })}
            />
            <View className="h-px bg-border-subtle" />
            <VisibilityPicker value={d.visibility} onChange={(visibility) => set({ visibility })} />
          </View>

          {error ? (
            <Pressable onPress={() => setError(null)} className="rounded-xl bg-error-light px-4 py-3" accessibilityLiveRegion="polite">
              <Text className="text-body-sm">{error}</Text>
            </Pressable>
          ) : null}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}
