import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@cinefolify/api/supabase-client';
import { cleanPeopleQuery, mergeSuggestions, peoplePatterns, rankPeople, type Person } from '@cinefolify/core/utils';
import { useToggleFollow } from './index';

const COLS = 'id, username, display_name, avatar_url, bio';

const peopleOf = (rows: unknown) => ((rows ?? []) as { person: Person | null }[]).flatMap((r) => (r.person ? [r.person] : []));

/** Pessoas por nome ou @usuário (a partir de 2 letras). Não traz quem está buscando. */
export function usePeopleSearch(raw: string, myId: string | null) {
  const term = cleanPeopleQuery(raw);
  return useQuery({
    queryKey: ['people-search', term.toLowerCase(), myId],
    enabled: term.length >= 2,
    staleTime: 1000 * 60,
    queryFn: async (): Promise<Person[]> => {
      const { exact, loose } = peoplePatterns(term);
      const find = (column: 'username' | 'display_name', pattern: string) => supabase.from('profiles').select(COLS).ilike(column, pattern).limit(50);
      const results = await Promise.all([find('username', exact), find('display_name', exact), find('display_name', loose)]);
      const failed = results.find((r) => r.error);
      if (failed?.error) throw failed.error;
      const people = results.flatMap((r) => (r.data ?? []) as Person[]).filter((p) => p.id !== myId);
      return rankPeople(people, term).slice(0, 30);
    },
  });
}

/** Quem eu sigo, para pintar os botões de uma lista com uma consulta só. */
export function useFollowingIds(userId: string | null) {
  const query = useQuery({
    queryKey: ['following', userId, 'ids'],
    enabled: !!userId,
    staleTime: 1000 * 60,
    queryFn: async () => {
      const { data, error } = await supabase.from('follows').select('following_id').eq('follower_id', userId!);
      if (error) throw error;
      return (data ?? []).map((f) => f.following_id);
    },
  });
  const ids = useMemo(() => new Set(query.data ?? []), [query.data]);
  return { ids, isLoading: query.isLoading };
}

/**
 * Sugestões de quem seguir. A lista não muda ao seguir alguém dela: a pessoa
 * continua ali como "Seguindo", e dá para desfazer.
 */
export function useSuggestedPeople(userId: string | null) {
  return useQuery({
    queryKey: ['people-suggested', userId],
    enabled: !!userId,
    staleTime: 1000 * 60 * 5,
    queryFn: async () => {
      const [mine, fans, recent] = await Promise.all([
        supabase.from('follows').select('following_id').eq('follower_id', userId!),
        supabase
          .from('follows')
          .select('person:profiles!follower_id (id, username, display_name, avatar_url, bio)')
          .eq('following_id', userId!)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase.from('profiles').select(COLS).neq('id', userId!).order('created_at', { ascending: false }).limit(50),
      ]);
      const error = mine.error ?? fans.error ?? recent.error;
      if (error) throw error;
      const followingIds = (mine.data ?? []).map((f) => f.following_id);
      let friendsOfFriends: Person[] = [];
      if (followingIds.length) {
        const friends = await supabase
          .from('follows')
          .select('person:profiles!following_id (id, username, display_name, avatar_url, bio)')
          .in('follower_id', followingIds.slice(0, 100))
          .limit(500);
        if (friends.error) throw friends.error;
        friendsOfFriends = peopleOf(friends.data);
      }
      return mergeSuggestions({ myId: userId!, followingIds, followers: peopleOf(fans.data), friendsOfFriends, recent: (recent.data ?? []) as Person[] });
    },
  });
}

/** Estado do botão Seguir: responde na hora e volta atrás se o servidor recusar. */
export function useFollowButton(myId: string | null, targetId: string, isFollowing: boolean, onError: (e: Error) => void) {
  const toggle = useToggleFollow();
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  // A lista de quem eu sigo recarregou: vale o que o servidor disse
  useEffect(() => setOptimistic(null), [isFollowing]);
  const following = optimistic ?? isFollowing;
  const press = () => {
    // O toggle confere e inverte no servidor: dois toques em paralelo se anulariam
    if (!myId || toggle.isPending) return;
    setOptimistic(!following);
    toggle.mutate(
      { followerId: myId, followingId: targetId },
      {
        onError: (e) => {
          setOptimistic(null);
          onError(e);
        },
      }
    );
  };
  return { following, press };
}
