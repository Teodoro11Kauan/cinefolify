import { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { getTitleName, useCreateTheory, useDraft, useTheory, useTitle, useTMDBTVDetails, useUpdateTheory } from '@cinefolify/core/hooks';
import { parseTitleRouteId } from '@cinefolify/core/utils';
import { Input, Select, Skeleton, Text, useThemeColors, useToast } from '@cinefolify/ui';
import { MarkdownEditor } from '../../src/components/MarkdownEditor';
import { EditorHeader, TitleStrip, VisibilityPicker, type Visibility } from '../../src/components/EditorChrome';
import { useMe } from '../../src/lib/session';

interface TheoryDraft {
  name: string;
  content: string;
  visibility: Visibility;
  // Opcionais: rascunhos antigos não têm
  season?: number | null;
  episode?: number | null;
}

const NAME_MAX = 120;

/**
 * Teoria em texto (markdown). Rota: /theory/editor?title=movie-603 ou ?id=<uuid>.
 * O quadro visual (canvas) é do desktop; aqui dá para editar nome, texto e
 * visibilidade de qualquer teoria sem mexer no quadro.
 */
export default function TheoryEditorScreen() {
  const params = useLocalSearchParams<{ title?: string; id?: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const { toast } = useToast();
  const { userId } = useMe();
  const isEdit = !!params.id;

  const existing = useTheory(params.id ?? null, userId);
  const ref = isEdit
    ? existing.data?.titles
      ? { type: existing.data.titles.type, tmdbId: existing.data.titles.tmdb_id }
      : null
    : parseTitleRouteId(params.title);
  const title = useTitle(isEdit ? null : ref?.type ?? null, isEdit ? null : ref?.tmdbId ?? null);

  const isTV = ref?.type === 'tv';
  const tv = useTMDBTVDetails(isTV ? ref.tmdbId : null);

  const draft = useDraft<TheoryDraft>(isEdit ? null : params.title ? `theory:${params.title}` : null, {
    name: '',
    content: '',
    visibility: 'public',
  });
  const d = draft.value;
  const set = (patch: Partial<TheoryDraft>) => draft.setValue((prev) => ({ ...prev, ...patch }));

  const populated = useRef(false);
  const [baseline, setBaseline] = useState<string | null>(null);
  useEffect(() => {
    if (!isEdit || populated.current || !existing.data) return;
    populated.current = true;
    const t = existing.data;
    const next: TheoryDraft = { name: t.name, content: t.markdown_content ?? '', visibility: t.visibility as Visibility, season: t.season_number, episode: t.episode_number };
    draft.setValue(next);
    setBaseline(JSON.stringify(next));
  }, [isEdit, existing.data, draft.setValue]);

  const announced = useRef(false);
  useEffect(() => {
    if (draft.restored && !announced.current) {
      announced.current = true;
      toast({ type: 'info', title: 'Rascunho recuperado' });
    }
  }, [draft.restored, toast]);

  const create = useCreateTheory();
  const update = useUpdateTheory();
  const [error, setError] = useState<string | null>(null);

  const isCanvas = existing.data?.type === 'canvas';
  const seasons = (tv.data?.seasons ?? []).filter((s) => s.season_number > 0 && s.episode_count > 0);
  const episodeCount = seasons.find((s) => s.season_number === d.season)?.episode_count ?? 0;
  const name = isEdit ? existing.data?.titles?.title ?? '' : getTitleName(title.data);
  const poster = isEdit ? existing.data?.titles?.poster_path : title.data?.poster_path;
  const dirty = isEdit ? baseline !== null && JSON.stringify(d) !== baseline : !!(d.name.trim() || d.content.trim());

  const close = () => {
    if (isEdit && dirty) {
      Alert.alert('Descartar alterações?', undefined, [
        { text: 'Continuar editando', style: 'cancel' },
        { text: 'Descartar', style: 'destructive', onPress: () => router.back() },
      ]);
      return;
    }
    if (!isEdit && dirty) toast({ type: 'default', title: 'Rascunho guardado' });
    router.canGoBack() ? router.back() : router.replace('/');
  };

  const submit = () => {
    if (!userId) return;
    const nameValue = d.name.trim();
    if (!nameValue) {
      setError('Dê um nome para a teoria, tipo "O pai é o vilão".');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    if (!isCanvas && !d.content.trim()) {
      setError('Escreva a teoria: quais pistas você viu?');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    setError(null);
    const onError = (e: Error) => toast({ type: 'error', title: 'Não deu para salvar', description: e.message });
    const markdown_content = d.content.trim() || null;
    const scope = { season_number: isTV ? d.season ?? null : null, episode_number: isTV && d.season ? d.episode ?? null : null };

    if (isEdit) {
      update.mutate(
        { id: params.id!, name: nameValue, markdown_content, visibility: d.visibility, ...scope },
        {
          onSuccess: () => {
            toast({ type: 'success', title: 'Teoria atualizada' });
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
      { user_id: userId, title_id: titleId, name: nameValue, type: 'markdown', markdown_content, visibility: d.visibility, ...scope },
      {
        onSuccess: async (row) => {
          await draft.clear();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          toast({ type: 'success', title: 'Teoria publicada' });
          router.replace(`/theory/${row.id}` as Href);
        },
        onError,
      }
    );
  };

  const loading = (isEdit && existing.isLoading) || !draft.loaded;

  return (
    <KeyboardAvoidingView className="flex-1 bg-bg" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <EditorHeader
        title={isEdit ? 'Editar teoria' : 'Nova teoria'}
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
          <Skeleton height={260} />
        </View>
      ) : isEdit && !existing.data ? (
        <View className="flex-1 items-center justify-center p-8">
          <Text className="text-center text-body-md text-fg-muted">Essa teoria não existe mais ou não é sua.</Text>
        </View>
      ) : (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-6 p-5 pb-16">
          <TitleStrip name={name} posterPath={poster} kind="Teoria sobre" />

          <Input
            label="Nome da teoria"
            value={d.name}
            onChangeText={(t) => set({ name: t.slice(0, NAME_MAX) })}
            placeholder="Ex.: O narrador morreu no primeiro ato"
            hint={`${d.name.length}/${NAME_MAX}`}
            maxLength={NAME_MAX}
          />

          {isCanvas ? (
            <View className="flex-row gap-3 rounded-2xl border border-secondary bg-secondary-light p-4">
              <Ionicons name="easel-outline" size={20} color={colors['secondary-text']} />
              <Text className="flex-1 text-body-sm">
                O quadro desta teoria só abre no desktop e continua igual. Aqui você edita o nome, as notas e quem vê.
              </Text>
            </View>
          ) : null}

          <View className="gap-2">
            <Text className="text-heading-sm">{isCanvas ? 'Notas' : 'A teoria'}</Text>
            <MarkdownEditor
              value={d.content}
              onChange={(content) => set({ content })}
              minHeight={260}
              placeholder="Liste as pistas, ligue os pontos. Use o botão de spoiler para esconder revelações."
              footerNote={!isEdit && draft.savedAt ? `Rascunho salvo ${draft.savedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : null}
            />
          </View>

          {isTV && seasons.length > 0 && (
            <View className="gap-2">
              <View className="flex-row gap-3">
                <Select
                  className="flex-1"
                  label="Até onde vai"
                  value={d.season ? String(d.season) : 'all'}
                  onChange={(v) => set({ season: v === 'all' ? null : parseInt(v, 10), episode: null })}
                  options={[{ value: 'all', label: 'Série inteira' }, ...seasons.map((s) => ({ value: String(s.season_number), label: `Temporada ${s.season_number}` }))]}
                />
                {d.season && episodeCount > 0 ? (
                  <Select
                    className="flex-1"
                    label="Episódio"
                    value={d.episode ? String(d.episode) : 'all'}
                    onChange={(v) => set({ episode: v === 'all' ? null : parseInt(v, 10) })}
                    options={[{ value: 'all', label: 'Temporada toda' }, ...Array.from({ length: episodeCount }, (_, i) => ({ value: String(i + 1), label: `Até o episódio ${i + 1}` }))]}
                  />
                ) : null}
              </View>
              <Text className="text-caption text-fg-muted">Quem ainda não chegou lá vê um aviso no lugar do nome e do texto.</Text>
            </View>
          )}

          <View className="rounded-2xl border border-border bg-bg-elevated p-4">
            <VisibilityPicker value={d.visibility} onChange={(visibility) => set({ visibility })} />
          </View>

          {!isEdit ? (
            <Text className="text-caption text-fg-subtle">Quer desenhar ligações entre personagens? O quadro visual está no Cinefolify para desktop.</Text>
          ) : null}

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
