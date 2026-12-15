import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View, useWindowDimensions } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
  useDebounce,
  useFollow,
  useFollowCounts,
  useFollowers,
  useFollowing,
  useTMDBMovieGenres,
  useTMDBTVGenres,
  useToggleFollow,
  useUpdateProfile,
  useUploadAvatar,
  useUserReviews,
  useUserTheories,
  useUserTitles,
  useUsernameAvailability,
  type UserProfile,
} from '@cinefolify/core/hooks';
import {
  computeListStats,
  formatWatchTime,
  sortEntries,
  titleRouteId,
  usernameSchema,
  validationError,
  type ListEntry,
} from '@cinefolify/core/utils';
import { Avatar, Button, Input, Modal, Segmented, Skeleton, Text, formatRating, useThemeColors, useToast } from '@cinefolify/ui';
import { ContentCard, fromReview, fromTheory } from './ContentCard';
import { EmptyState, Enter } from './bits';
import { Poster } from './Poster';
import { pickAvatarImage } from '../lib/native';
import { displayName } from '../lib/session';

type Tab = 'reviews' | 'theories' | 'shelf';

/**
 * Perfil (o meu na aba Perfil e o dos outros em /u/<username>). Avatar grande
 * à esquerda, números ao lado, nome em Comfortaa e três abas de conteúdo.
 */
export function ProfileView({
  profile,
  isMe,
  currentUserId,
  topBar,
}: {
  profile: UserProfile;
  isMe: boolean;
  currentUserId: string | null;
  topBar?: ReactNode;
}) {
  const router = useRouter();
  const colors = useThemeColors();
  const { toast } = useToast();
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<Tab>('reviews');
  const [people, setPeople] = useState<'followers' | 'following' | null>(null);
  const [editing, setEditing] = useState(false);

  const counts = useFollowCounts(profile.id);
  const follow = useFollow(isMe ? null : currentUserId, isMe ? null : profile.id);
  const toggleFollow = useToggleFollow();
  const upload = useUploadAvatar();
  const reviews = useUserReviews(profile.id, currentUserId);
  const theories = useUserTheories(profile.id, currentUserId);
  const titles = useUserTitles(profile.id);
  const movieGenres = useTMDBMovieGenres();
  const tvGenres = useTMDBTVGenres();

  const entries = (titles.data ?? []) as unknown as ListEntry[];
  const stats = useMemo(() => computeListStats(entries), [entries]);
  const recent = useMemo(() => sortEntries(entries.filter((e) => e.status === 'watched'), 'activity').slice(0, 12), [entries]);
  const genreNames = useMemo(() => {
    const map = new Map<number, string>();
    for (const g of [...(movieGenres.data?.genres ?? []), ...(tvGenres.data?.genres ?? [])]) map.set(g.id, g.name);
    return (profile.favorite_genres ?? []).map((id) => map.get(id)).filter(Boolean) as string[];
  }, [movieGenres.data, tvGenres.data, profile.favorite_genres]);

  const following = !!follow.data;
  const name = displayName(profile);
  const showStats = isMe || profile.show_stats !== false;

  const refreshing = reviews.isRefetching || theories.isRefetching || titles.isRefetching;
  const refresh = () => {
    reviews.refetch();
    theories.refetch();
    titles.refetch();
    counts.refetch();
  };

  const onFollow = () => {
    if (!currentUserId) {
      router.push('/login' as Href);
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleFollow.mutate(
      { followerId: currentUserId, followingId: profile.id },
      { onError: (e) => toast({ type: 'error', title: 'Não deu para seguir', description: e.message }) }
    );
  };

  const changeAvatar = async () => {
    const picked = await pickAvatarImage();
    if (!picked) return;
    upload.mutate(
      { userId: profile.id, file: picked.data, contentType: picked.contentType },
      {
        onSuccess: () => toast({ type: 'success', title: 'Foto atualizada' }),
        onError: (e) => toast({ type: 'error', title: 'Não deu para enviar a foto', description: e.message }),
      }
    );
  };

  const posterWidth = (width - 40 - 16) / 3;

  return (
    <>
      <ScrollView
        contentContainerClassName="pb-24"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#F4743B" />}
      >
        {topBar}
        <View className="gap-5 px-5 pt-2">
          <View className="flex-row items-center gap-5">
            <Pressable
              onPress={isMe ? changeAvatar : undefined}
              disabled={!isMe || upload.isPending}
              accessibilityRole={isMe ? 'button' : 'image'}
              accessibilityLabel={isMe ? 'Trocar foto de perfil' : `Foto de ${name}`}
            >
              <View style={{ transform: [{ rotate: '-3deg' }] }}>
                <Avatar source={profile.avatar_url ? { uri: profile.avatar_url } : undefined} fallback={profile.display_name || profile.username} size="xl" />
              </View>
              {isMe && (
                <View className="absolute -bottom-1 -right-1 h-8 w-8 items-center justify-center rounded-full border-2 border-bg bg-accent">
                  {upload.isPending ? <ActivityIndicator size="small" color="#1B1B1E" /> : <Ionicons name="camera" size={15} color="#1B1B1E" />}
                </View>
              )}
            </Pressable>
            <View className="flex-1 flex-row justify-between">
              <Stat label="Seguidores" value={counts.data?.followers} onPress={() => setPeople('followers')} />
              <Stat label="Seguindo" value={counts.data?.following} onPress={() => setPeople('following')} />
              <Stat label="Assistidos" value={showStats ? stats.byStatus.watched : undefined} />
            </View>
          </View>

          <Enter className="gap-1">
            <Text className="text-display-sm" numberOfLines={2}>
              {profile.display_name || profile.username}
            </Text>
            <Text className="text-body-sm text-fg-muted">@{profile.username}</Text>
            {profile.bio ? <Text className="mt-2 text-body-md">{profile.bio}</Text> : null}
          </Enter>

          {genreNames.length > 0 && (
            <View className="flex-row flex-wrap gap-1.5">
              {genreNames.slice(0, 6).map((g) => (
                <View key={g} className="rounded-full border border-border px-3 py-1">
                  <Text className="text-caption text-fg-muted">{g}</Text>
                </View>
              ))}
            </View>
          )}

          {isMe ? (
            <Button variant="outline" onPress={() => setEditing(true)} icon={<Ionicons name="create-outline" size={17} color={colors.fg} />}>
              Editar perfil
            </Button>
          ) : (
            <Button
              variant={following ? 'outline' : 'primary'}
              onPress={onFollow}
              loading={toggleFollow.isPending || follow.isLoading}
              icon={<Ionicons name={following ? 'checkmark' : 'person-add-outline'} size={17} color={following ? colors.fg : '#1B1B1E'} />}
            >
              {following ? 'Seguindo' : 'Seguir'}
            </Button>
          )}

          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: 'reviews', label: `Reviews${reviews.data?.length ? ` ${reviews.data.length}` : ''}` },
              { value: 'theories', label: `Teorias${theories.data?.length ? ` ${theories.data.length}` : ''}` },
              { value: 'shelf', label: 'Estante' },
            ]}
            accessibilityLabel="Conteúdo do perfil"
          />

          {tab === 'reviews' &&
            (reviews.isLoading ? (
              <Skeleton height={160} />
            ) : !reviews.data?.length ? (
              <EmptyState
                icon="create-outline"
                title={isMe ? 'Você ainda não escreveu reviews.' : 'Nenhuma review por aqui.'}
                description={isMe ? 'Abra um filme que você viu e conte o que achou.' : undefined}
                action={isMe ? <Button size="sm" onPress={() => router.push('/search' as Href)}>Buscar um título</Button> : undefined}
              />
            ) : (
              <View className="gap-3">
                {reviews.data.map((r, i) => (
                  <Enter key={r.id} index={i}>
                    <ContentCard item={fromReview({ ...r, user: profileSummary(profile) })} currentUserId={currentUserId} showTitle />
                  </Enter>
                ))}
              </View>
            ))}

          {tab === 'theories' &&
            (theories.isLoading ? (
              <Skeleton height={120} />
            ) : !theories.data?.length ? (
              <EmptyState icon="bulb-outline" title={isMe ? 'Nenhuma teoria ainda.' : 'Sem teorias publicadas.'} description={isMe ? 'Viu uma pista que ninguém reparou? Ela cabe aqui.' : undefined} />
            ) : (
              <View className="gap-3">
                {theories.data.map((t, i) => (
                  <Enter key={t.id} index={i}>
                    <ContentCard item={fromTheory({ ...t, user: profileSummary(profile) })} currentUserId={currentUserId} showTitle />
                  </Enter>
                ))}
              </View>
            ))}

          {tab === 'shelf' &&
            (!showStats ? (
              <EmptyState icon="lock-closed-outline" title="Estante reservada" description={`${name} prefere não mostrar o que assiste.`} />
            ) : titles.isLoading ? (
              <Skeleton height={180} />
            ) : !entries.length ? (
              <EmptyState icon="albums-outline" title={isMe ? 'Sua estante está vazia.' : 'Estante vazia.'} />
            ) : (
              <View className="gap-5">
                <View className="flex-row flex-wrap gap-y-4 rounded-2xl bg-bg-subtle p-4">
                  <ShelfStat label="Filmes vistos" value={String(stats.moviesWatched)} />
                  <ShelfStat label="Episódios" value={String(stats.episodesWatched)} />
                  <ShelfStat label={stats.estimated ? 'Tempo (aprox.)' : 'Tempo de tela'} value={formatWatchTime(stats.minutesWatched)} />
                  <ShelfStat label="Nota média" value={stats.averageRating != null ? formatRating(stats.averageRating) : '—'} />
                </View>
                {stats.topGenres.length > 0 && (
                  <Text className="text-body-sm text-fg-muted">
                    Mais visto: <Text className="text-body-sm font-semibold">{stats.topGenres.slice(0, 3).map((g) => g.name).join(', ')}</Text>
                  </Text>
                )}
                {recent.length > 0 && (
                  <View className="gap-3">
                    <Text className="text-heading-sm">Assistidos há pouco</Text>
                    <View className="flex-row flex-wrap gap-2">
                      {recent.map((e) => (
                        <Pressable
                          key={e.id}
                          onPress={() => e.titles && router.push(`/title/${titleRouteId(e.titles.type, e.titles.tmdb_id)}` as Href)}
                          className="active:opacity-80"
                          accessibilityRole="link"
                          accessibilityLabel={e.titles?.title}
                        >
                          <Poster path={e.titles?.poster_path} title={e.titles?.title} width={posterWidth} />
                        </Pressable>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            ))}
        </View>
      </ScrollView>

      <PeopleSheet userId={profile.id} kind={people} onClose={() => setPeople(null)} />
      {isMe && <EditProfileSheet visible={editing} onClose={() => setEditing(false)} profile={profile} />}
    </>
  );
}

function profileSummary(p: UserProfile) {
  return { id: p.id, username: p.username, display_name: p.display_name, avatar_url: p.avatar_url };
}

function Stat({ label, value, onPress }: { label: string; value: number | undefined; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} className="items-center active:opacity-60" accessibilityRole={onPress ? 'button' : 'text'}>
      <Text className="text-heading-md">{value ?? '–'}</Text>
      <Text className="text-caption text-fg-muted">{label}</Text>
    </Pressable>
  );
}

function ShelfStat({ label, value }: { label: string; value: string }) {
  return (
    <View className="w-1/2 gap-0.5">
      <Text className="text-heading-md">{value}</Text>
      <Text className="text-caption text-fg-muted">{label}</Text>
    </View>
  );
}

/** Lista de seguidores/seguindo numa folha. */
function PeopleSheet({ userId, kind, onClose }: { userId: string; kind: 'followers' | 'following' | null; onClose: () => void }) {
  const router = useRouter();
  const followers = useFollowers(kind === 'followers' ? userId : null);
  const following = useFollowing(kind === 'following' ? userId : null);
  const query = kind === 'followers' ? followers : following;
  const people = (query.data ?? []).map((f) => (kind === 'followers' ? f.follower : f.following)).filter(Boolean);
  return (
    <Modal visible={!!kind} onClose={onClose} title={kind === 'followers' ? 'Seguidores' : 'Seguindo'}>
      {query.isLoading ? (
        <View className="gap-3">
          <Skeleton height={48} />
          <Skeleton height={48} />
        </View>
      ) : !people.length ? (
        <Text className="py-6 text-center text-body-sm text-fg-muted">{kind === 'followers' ? 'Ninguém segue ainda.' : 'Não segue ninguém ainda.'}</Text>
      ) : (
        <View className="gap-1">
          {people.map((p) => (
            <Pressable
              key={p!.id}
              onPress={() => {
                onClose();
                router.push(`/u/${p!.username}` as Href);
              }}
              className="flex-row items-center gap-3 rounded-xl px-1 py-2 active:bg-bg-subtle"
              accessibilityRole="link"
            >
              <Avatar source={p!.avatar_url ? { uri: p!.avatar_url } : undefined} fallback={p!.display_name || p!.username} size="md" />
              <View className="flex-1">
                <Text className="text-body-md font-semibold">{p!.display_name || p!.username}</Text>
                <Text className="text-caption text-fg-muted">@{p!.username}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </Modal>
  );
}

/** Editar nome, username e bio. */
function EditProfileSheet({ visible, onClose, profile }: { visible: boolean; onClose: () => void; profile: UserProfile }) {
  const { toast } = useToast();
  const update = useUpdateProfile();
  const [displayNameValue, setDisplayName] = useState(profile.display_name ?? '');
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio ?? '');
  const [error, setError] = useState<string | null>(null);
  const debounced = useDebounce(username, 400);
  const availability = useUsernameAvailability(debounced, profile.id);

  useEffect(() => {
    if (!visible) return;
    setDisplayName(profile.display_name ?? '');
    setUsername(profile.username);
    setBio(profile.bio ?? '');
    setError(null);
  }, [visible, profile]);

  const save = () => {
    const err = validationError(usernameSchema, username) ?? (availability.status === 'taken' ? 'Esse nome de usuário já tem dono.' : null);
    setError(err);
    if (err) return;
    update.mutate(
      { id: profile.id, display_name: displayNameValue.trim() || null, username: username.trim().toLowerCase(), bio: bio.trim() || null },
      {
        onSuccess: () => {
          toast({ type: 'success', title: 'Perfil salvo' });
          onClose();
        },
        onError: (e) =>
          /duplicate|unique/i.test(e.message)
            ? setError('Esse nome de usuário acabou de ser usado. Tente outro.')
            : toast({ type: 'error', title: 'Não deu para salvar', description: e.message }),
      }
    );
  };

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title="Editar perfil"
      footer={
        <Button className="flex-1" onPress={save} loading={update.isPending}>
          Salvar
        </Button>
      }
    >
      <View className="gap-4">
        <Input label="Nome" value={displayNameValue} onChangeText={setDisplayName} maxLength={60} />
        <Input
          label="Nome de usuário"
          value={username}
          onChangeText={(t) => {
            setUsername(t.toLowerCase().replace(/\s/g, '_'));
            setError(null);
          }}
          error={error ?? (availability.status === 'taken' ? 'Esse nome de usuário já tem dono.' : undefined)}
          hint={availability.status === 'checking' ? 'Conferindo…' : availability.status === 'available' ? 'Disponível' : undefined}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={30}
          leftIcon={<Text className="text-body-md text-fg-subtle">@</Text>}
        />
        <Input label="Bio" value={bio} onChangeText={setBio} multiline maxLength={160} hint={`${bio.length}/160`} />
      </View>
    </Modal>
  );
}
