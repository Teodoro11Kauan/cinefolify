import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { CalendarDays, FileText, PenTool, Pencil, UserCheck, UserPlus } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  useFollow,
  useFollowCounts,
  useProfileByUsername,
  useToggleFollow,
  useUpdateProfile,
  useUserReviews,
  useSpoilerCheck,
  useUserTheories,
  useUserTitles,
  type UserProfile,
} from '@cinefolify/core/hooks';
import { markdownExcerpt, STATUS_LABEL, titleRouteId, type ListStatus } from '@cinefolify/core/utils';
import { useToast } from '@cinefolify/ui';
import { AvatarPicker } from '@/components/AvatarPicker';
import { Dialog } from '@/components/Dialog';
import { Page } from '@/components/layout';
import { Poster, Submark, UserAvatar } from '@/components/media';
import { FollowsDialog } from '@/components/people';
import { ScoreBadge } from '@/components/Rating';
import { VisibilityBadge } from '@/components/social';
import { UsernameField, useUsernameCheck } from '@/components/UsernameField';
import { Button, EmptyState, ErrorNote, Field, FullScreenLoader, Input, Segmented, Skeleton, Tabs, Textarea } from '@/components/ui';
import { springs, useMotionPresets } from '@/lib/motion';
import { displayNameOf, useMe } from '@/lib/session';
import { relative } from '@/lib/utils';
import NotFoundPage from './NotFound';

type Tab = 'reviews' | 'theories' | 'lists';

export default function ProfilePage() {
  const { username } = useParams();
  const { userId, profile, profileQuery } = useMe();
  if (!username) {
    if (profileQuery.isLoading) return <FullScreenLoader label="Carregando perfil" />;
    if (!profile) return <NotFoundPage message="Não achamos o seu perfil." />;
    return <ProfileView profile={profile} isMe />;
  }
  return <ProfileByUsername username={username} myId={userId} />;
}

function ProfileByUsername({ username, myId }: { username: string; myId: string | null }) {
  const q = useProfileByUsername(username);
  if (q.isLoading) return <FullScreenLoader label="Carregando perfil" />;
  if (q.error) {
    return (
      <Page>
        <ErrorNote error={q.error} onRetry={() => q.refetch()} />
      </Page>
    );
  }
  if (!q.data) return <NotFoundPage message={`Ninguém usa @${username} por aqui.`} />;
  return <ProfileView key={q.data.id} profile={q.data} isMe={q.data.id === myId} />;
}

function ProfileView({ profile, isMe }: { profile: UserProfile; isMe: boolean }) {
  const { userId } = useMe();
  const { toast } = useToast();
  const { reduced } = useMotionPresets();
  const counts = useFollowCounts(profile.id);
  const reviews = useUserReviews(profile.id);
  const theories = useUserTheories(profile.id);
  const follow = useFollow(isMe ? null : userId, isMe ? null : profile.id);
  const toggle = useToggleFollow();
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>('reviews');
  const [editOpen, setEditOpen] = useState(false);
  const [people, setPeople] = useState<'followers' | 'following' | null>(null);
  const name = displayNameOf(profile);
  const following = optimistic ?? !!follow.data;

  const onFollow = () => {
    // O toggle do core checa e inverte no servidor: dois cliques em paralelo se anulariam
    if (!userId || toggle.isPending) return;
    setOptimistic(!following);
    toggle.mutate(
      { followerId: userId, followingId: profile.id },
      {
        onError: (e) => {
          setOptimistic(null);
          toast({ type: 'error', title: 'Não deu para seguir agora', description: e.message });
        },
        onSettled: () => follow.refetch().finally(() => setOptimistic(null)),
      }
    );
  };

  const since = profile.created_at ? format(parseISO(profile.created_at), "MMMM 'de' yyyy", { locale: ptBR }) : null;
  const followerCount = counts.data ? counts.data.followers + (optimistic === null ? 0 : optimistic === !!follow.data ? 0 : optimistic ? 1 : -1) : null;

  return (
    <div>
      <div className="relative h-44 overflow-hidden bg-accent" aria-hidden>
        <motion.div
          className="absolute -right-10 -top-16 h-80 text-brand-carbon/10"
          initial={reduced ? false : { rotate: -8, opacity: 0 }}
          animate={{ rotate: 0, opacity: 1 }}
          transition={springs.soft}
        >
          <Submark className="h-80" />
        </motion.div>
        <div className="absolute bottom-0 left-0 h-16 w-2/3 rounded-tr-[3rem] bg-bg" />
      </div>

      <Page className="pt-0">
        <motion.div
          initial={reduced ? false : { scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={springs.snappy}
          className="relative -mt-16 flex w-fit rounded-full ring-[6px] ring-bg"
        >
          <UserAvatar src={profile.avatar_url} name={name} size={128} />
        </motion.div>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-display-md font-bold text-fg">{name}</h1>
            <p className="text-body-md text-fg-muted">@{profile.username}</p>
          </div>
          <div>
            {isMe ? (
              <Button variant="secondary" icon={<Pencil className="h-4 w-4" />} onClick={() => setEditOpen(true)}>
                Editar perfil
              </Button>
            ) : (
              <Button
                variant={following ? 'secondary' : 'primary'}
                icon={following ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                onClick={onFollow}
                disabled={follow.isLoading || !userId}
                aria-pressed={following}
              >
                {following ? 'Seguindo' : 'Seguir'}
              </Button>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <div className="space-y-5">
            {profile.bio ? <p className="whitespace-pre-wrap text-body-md text-fg">{profile.bio}</p> : isMe ? <p className="text-body-sm text-fg-muted">Sem bio ainda. Conte o que você gosta de ver.</p> : null}
            <dl className="flex flex-wrap gap-x-6 gap-y-3">
              {[
                { label: 'seguidores', value: followerCount, open: () => setPeople('followers') },
                { label: 'seguindo', value: counts.data?.following ?? null, open: () => setPeople('following') },
                { label: 'reviews', value: reviews.data?.length ?? null, open: null },
                { label: 'teorias', value: theories.data?.length ?? null, open: null },
              ].map((c) => (
                <div key={c.label} className="relative flex items-baseline gap-1.5">
                  <dd className="font-display text-heading-md font-bold tabular-nums text-fg">{c.value ?? '—'}</dd>
                  <dt className="text-body-sm text-fg-muted">
                    {c.open ? (
                      // after:inset-0 estende o clique para o número
                      <button type="button" onClick={c.open} className="underline-offset-4 after:absolute after:inset-0 hover:text-fg hover:underline">
                        {c.label}
                      </button>
                    ) : (
                      c.label
                    )}
                  </dt>
                </div>
              ))}
            </dl>
            {since && (
              <p className="flex items-center gap-1.5 text-caption text-fg-muted">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                No Cinefolify desde {since}
              </p>
            )}
          </div>

          <div className="min-w-0">
            <Tabs
              label="Conteúdo do perfil"
              value={tab}
              onChange={setTab}
              options={[
                { value: 'reviews', label: 'Reviews', count: reviews.data?.length },
                { value: 'theories', label: 'Teorias', count: theories.data?.length },
                { value: 'lists', label: 'Listas' },
              ]}
            />
            <div className="mt-6">
              {tab === 'reviews' && <ReviewsTab q={reviews} isMe={isMe} name={name} />}
              {tab === 'theories' && <TheoriesTab q={theories} isMe={isMe} name={name} />}
              {tab === 'lists' && <ListsTab userId={profile.id} isMe={isMe} name={name} />}
            </div>
          </div>
        </div>
      </Page>
      <FollowsDialog userId={profile.id} kind={people} onClose={() => setPeople(null)} />

      {isMe && <EditProfileDialog open={editOpen} onClose={() => setEditOpen(false)} profile={profile} />}
    </div>
  );
}

function ReviewsTab({ q, isMe, name }: { q: ReturnType<typeof useUserReviews>; isMe: boolean; name: string }) {
  const checkSpoiler = useSpoilerCheck(useMe().userId);
  const { list, listItem } = useMotionPresets();
  if (q.isLoading) return <RowsSkeleton />;
  if (q.error) return <ErrorNote error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data?.length) {
    return (
      <EmptyState
        title={isMe ? 'Você ainda não escreveu reviews' : `${name} ainda não escreveu reviews`}
        action={isMe ? <Link to="/search" className="btn-primary h-10 px-4 text-body-sm">Buscar algo para avaliar</Link> : undefined}
      />
    );
  }
  return (
    <motion.ul variants={list} initial="hidden" animate="show" className="space-y-3">
      {q.data.map((r) => (
        <motion.li key={r.id} variants={listItem}>
          <Link to={`/review/${r.id}`} className="group flex gap-4 rounded-2xl border border-border bg-bg-elevated p-4 transition-shadow hover:shadow-medium">
            {r.titles && <Poster path={r.titles.poster_path} title={r.titles.title} type={r.titles.type} size="w92" className="w-14 shrink-0" rounded="rounded-lg" />}
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <p className="truncate text-body-md font-semibold text-fg group-hover:text-accent-text">{r.titles?.title ?? 'Título'}</p>
                <ScoreBadge value={r.rating_overall} size="sm" />
              </div>
              <p className="mt-1 line-clamp-2 text-body-sm text-fg-muted">{checkSpoiler({ kind: 'review', titleId: r.title_id, titleType: r.titles?.type, season: r.season_number, episode: r.episode_number, isOwner: isMe }).message ?? (r.spoilers ? 'Tem spoiler. Abra para ler.' : markdownExcerpt(r.content, 200) || 'Só a nota.')}</p>
              <p className="mt-2 flex items-center gap-2 text-caption text-fg-muted">
                {relative(r.created_at)}
                <VisibilityBadge value={r.visibility} />
              </p>
            </div>
          </Link>
        </motion.li>
      ))}
    </motion.ul>
  );
}

function TheoriesTab({ q, isMe, name }: { q: ReturnType<typeof useUserTheories>; isMe: boolean; name: string }) {
  const checkSpoiler = useSpoilerCheck(useMe().userId);
  const { list, pop } = useMotionPresets();
  if (q.isLoading) return <RowsSkeleton />;
  if (q.error) return <ErrorNote error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data?.length) return <EmptyState title={isMe ? 'Nenhuma teoria ainda' : `${name} ainda não lançou teorias`}>{isMe ? 'Abra um título e use Nova teoria.' : null}</EmptyState>;
  return (
    <motion.ul variants={list} initial="hidden" animate="show" className="grid gap-3 sm:grid-cols-2">
      {q.data.map((t) => {
        const Icon = t.type === 'canvas' ? PenTool : FileText;
        const spoiler = checkSpoiler({ kind: 'theory', titleId: t.title_id, titleType: t.titles?.type, season: t.season_number, episode: t.episode_number, isOwner: isMe });
        return (
          <motion.li key={t.id} variants={pop}>
            <Link to={`/theory/${t.id}`} className="group block h-full rounded-2xl border border-border bg-bg-elevated p-4 transition-shadow hover:shadow-medium">
              <p className="overline flex items-center gap-1.5 text-secondary-text">
                <Icon className="h-3.5 w-3.5" aria-hidden />
                {t.titles?.title ?? 'Teoria'}
              </p>
              {spoiler.hidden ? (
                <p className="mt-2 text-body-sm text-fg-muted">{spoiler.message}</p>
              ) : (
                <p className="mt-2 text-heading-sm text-fg group-hover:text-accent-text">“{t.name}”</p>
              )}
              <p className="mt-2 flex items-center gap-2 text-caption text-fg-muted">
                {relative(t.created_at)}
                <VisibilityBadge value={t.visibility} />
              </p>
            </Link>
          </motion.li>
        );
      })}
    </motion.ul>
  );
}

function ListsTab({ userId, isMe, name }: { userId: string; isMe: boolean; name: string }) {
  const q = useUserTitles(userId);
  const [status, setStatus] = useState<ListStatus>('watched');
  const { list, pop } = useMotionPresets();
  if (q.isLoading) return <RowsSkeleton />;
  if (q.error) return <ErrorNote error={q.error} onRetry={() => q.refetch()} />;
  const entries = (q.data ?? []).filter((e) => e.titles && e.status === status);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          size="sm"
          label="Status"
          value={status}
          onChange={setStatus}
          options={(['watched', 'watching', 'interested'] as ListStatus[]).map((s) => ({
            value: s,
            label: s === 'watched' ? 'Assistidos' : STATUS_LABEL[s],
            count: (q.data ?? []).filter((e) => e.status === s).length,
          }))}
        />
        {isMe && (
          <Link to="/lists" className="text-body-sm font-medium text-fg underline underline-offset-4">
            Abrir listas completas
          </Link>
        )}
      </div>
      {!entries.length ? (
        <p className="text-body-sm text-fg-muted">{isMe ? 'Nada aqui ainda.' : `Nada visível na lista de ${name}.`}</p>
      ) : (
        <motion.ul key={status} variants={list} initial="hidden" animate="show" className="grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-6">
          {entries.slice(0, 48).map((e) => (
            <motion.li key={e.id} variants={pop}>
              <Link to={`/title/${titleRouteId(e.titles!.type, e.titles!.tmdb_id)}`} className="group block" title={e.titles!.title}>
                <div className="relative">
                  <Poster path={e.titles!.poster_path} title={e.titles!.title} type={e.titles!.type} size="w185" className="transition-transform duration-300 group-hover:-translate-y-1" />
                  {e.rating_overall != null && <ScoreBadge value={e.rating_overall} size="sm" className="absolute bottom-1.5 right-1.5 shadow-soft" />}
                </div>
              </Link>
            </motion.li>
          ))}
        </motion.ul>
      )}
    </div>
  );
}

function RowsSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-24 w-full rounded-2xl" />
      ))}
    </div>
  );
}

function EditProfileDialog({ open, onClose, profile }: { open: boolean; onClose: () => void; profile: UserProfile }) {
  const update = useUpdateProfile();
  const navigate = useNavigate();
  const { username: routeUsername } = useParams();
  const { toast } = useToast();
  const [displayName, setDisplayName] = useState(profile.display_name ?? '');
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio ?? '');
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const check = useUsernameCheck(username, profile.id);

  useEffect(() => {
    if (!open) return;
    setDisplayName(profile.display_name ?? '');
    setUsername(profile.username);
    setBio(profile.bio ?? '');
    setUsernameError(null);
  }, [open, profile.display_name, profile.username, profile.bio]);

  const save = () => {
    if (!check.ok) {
      setUsernameError(check.formatError ?? (check.status === 'taken' ? 'Esse nome de usuário já tem dono.' : 'Espere a checagem terminar.'));
      return;
    }
    const nextUsername = username.trim().toLowerCase();
    update.mutate(
      { id: profile.id, display_name: displayName.trim() || nextUsername, username: nextUsername, bio: bio.trim() || null },
      {
        onSuccess: () => {
          toast({ type: 'success', title: 'Perfil atualizado' });
          onClose();
          if (routeUsername && routeUsername !== nextUsername) navigate(`/u/${nextUsername}`, { replace: true });
        },
        onError: (e) => {
          if ((e as { code?: string }).code === '23505') setUsernameError('Esse nome de usuário já tem dono.');
          else toast({ type: 'error', title: 'Não deu para salvar', description: e.message });
        },
      }
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Editar perfil"
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={save} loading={update.isPending}>
            Salvar
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <AvatarPicker userId={profile.id} src={profile.avatar_url} name={displayNameOf(profile)} size={80} />
        <Field label="Nome" htmlFor="edit-name">
          <Input id="edit-name" value={displayName} onChange={(e) => setDisplayName(e.target.value.slice(0, 60))} data-autofocus />
        </Field>
        <UsernameField
          id="edit-username"
          value={username}
          onChange={(v) => {
            setUsername(v);
            setUsernameError(null);
          }}
          check={check}
          error={usernameError}
        />
        <Field label="Bio" htmlFor="edit-bio" hint={`${bio.length}/280`}>
          <Textarea id="edit-bio" value={bio} onChange={(e) => setBio(e.target.value.slice(0, 280))} rows={3} />
        </Field>
      </div>
    </Dialog>
  );
}
