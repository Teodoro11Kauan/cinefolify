import { Link } from 'react-router-dom';
import { UserCheck, UserPlus } from 'lucide-react';
import { useFollowButton, useFollowers, useFollowing, useFollowingIds, usePeopleSearch, useSuggestedPeople } from '@cinefolify/core/hooks';
import type { Person } from '@cinefolify/core/utils';
import { useToast } from '@cinefolify/ui';
import { displayNameOf, useMe } from '@/lib/session';
import { Dialog } from './Dialog';
import { SectionTitle } from './layout';
import { UserAvatar } from './media';
import { Button, ErrorNote, Skeleton } from './ui';

function FollowButton({ person, isFollowing, disabled }: { person: Person; isFollowing: boolean; disabled: boolean }) {
  const { userId } = useMe();
  const { toast } = useToast();
  const { following, press } = useFollowButton(userId, person.id, isFollowing, (e) =>
    toast({ type: 'error', title: 'Não deu para seguir agora', description: e.message })
  );
  return (
    <Button
      size="sm"
      variant={following ? 'secondary' : 'primary'}
      icon={following ? <UserCheck className="h-4 w-4" aria-hidden /> : <UserPlus className="h-4 w-4" aria-hidden />}
      onClick={press}
      disabled={disabled}
      aria-label={`${following ? 'Deixar de seguir' : 'Seguir'} ${displayNameOf(person)}`}
      className="shrink-0"
    >
      {following ? 'Seguindo' : 'Seguir'}
    </Button>
  );
}

/** Pessoas com botão de seguir na própria linha. `reason`: por que foi sugerida. */
export function PeopleList({ people, onOpen }: { people: (Person & { reason?: string | null })[]; onOpen?: () => void }) {
  const { userId } = useMe();
  const { ids, isLoading } = useFollowingIds(userId);
  return (
    <ul className="space-y-1">
      {people.map((p) => {
        const name = displayNameOf(p);
        const detail = p.reason ?? p.bio;
        return (
          <li key={p.id} className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-subtle">
            <Link to={`/u/${p.username}`} onClick={onOpen} className="group flex min-w-0 flex-1 items-center gap-3">
              <UserAvatar src={p.avatar_url} name={name} size={44} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-body-sm font-medium text-fg group-hover:text-accent-text">{name}</span>
                <span className="block truncate text-caption text-fg-muted">@{p.username}</span>
                {detail && (
                  <span className="block truncate text-caption text-fg-muted" title={detail}>
                    {detail}
                  </span>
                )}
              </span>
            </Link>
            {p.id !== userId && <FollowButton person={p} isFollowing={ids.has(p.id)} disabled={isLoading || !userId} />}
          </li>
        );
      })}
    </ul>
  );
}

function PeopleSkeleton() {
  return (
    <div className="space-y-3" aria-label="Carregando pessoas">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-14 w-full" />
      ))}
    </div>
  );
}

/** Aba Pessoas da busca: resultados ou, sem busca, sugestões de quem seguir. */
export function PeopleResults({ searching, query, term }: { searching: boolean; query: ReturnType<typeof usePeopleSearch>; term: string }) {
  const { userId } = useMe();
  const suggested = useSuggestedPeople(userId);
  const active = searching ? query : suggested;
  return (
    <section aria-labelledby="people-heading" className="max-w-2xl">
      <SectionTitle id="people-heading">{searching ? 'Pessoas' : 'Sugestões para seguir'}</SectionTitle>
      {active.isLoading ? (
        <PeopleSkeleton />
      ) : active.error ? (
        <ErrorNote error={active.error} onRetry={() => active.refetch()} />
      ) : active.data?.length ? (
        <PeopleList people={active.data} />
      ) : (
        <p className="text-body-sm text-fg-muted">
          {searching ? `Ninguém com “${term}”. Confira a grafia ou peça o @usuário para a pessoa.` : 'Sem sugestões por enquanto. Busque pelo nome ou pelo @usuário de alguém.'}
        </p>
      )}
    </section>
  );
}

/** Lateral do feed. */
export function WhoToFollow() {
  const { userId } = useMe();
  const { data } = useSuggestedPeople(userId);
  if (!data?.length) return null;
  return (
    <section aria-labelledby="follow-title">
      <SectionTitle
        id="follow-title"
        aside={
          <Link to="/search?tipo=people" className="text-caption text-fg-muted underline-offset-4 hover:text-fg hover:underline">
            Ver mais
          </Link>
        }
      >
        Quem seguir
      </SectionTitle>
      <PeopleList people={data.slice(0, 3)} />
    </section>
  );
}

/** Seguidores ou seguindo de um perfil. */
export function FollowsDialog({ userId, kind, onClose }: { userId: string; kind: 'followers' | 'following' | null; onClose: () => void }) {
  const followers = useFollowers(kind === 'followers' ? userId : null);
  const following = useFollowing(kind === 'following' ? userId : null);
  const q = kind === 'followers' ? followers : following;
  const people = (q.data ?? []).flatMap((f) => (kind === 'followers' ? f.follower : f.following) ?? []);
  return (
    <Dialog open={!!kind} onClose={onClose} title={kind === 'followers' ? 'Seguidores' : 'Seguindo'}>
      {q.isLoading ? (
        <PeopleSkeleton />
      ) : q.error ? (
        <ErrorNote error={q.error} onRetry={() => q.refetch()} />
      ) : people.length ? (
        <PeopleList people={people} onOpen={onClose} />
      ) : (
        <p className="text-body-sm text-fg-muted">{kind === 'followers' ? 'Ninguém segue ainda.' : 'Não segue ninguém ainda.'}</p>
      )}
    </Dialog>
  );
}
