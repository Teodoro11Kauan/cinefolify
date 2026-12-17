/** Busca e sugestões de pessoas: partes puras (as consultas ficam em hooks/people). */

export interface Person {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  bio?: string | null;
}

export interface PersonSuggestion extends Person {
  /** Por que aparece na lista ("Segue você"...) */
  reason: string | null;
}

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Tira o @ do começo, sobra de espaço e os curingas do ILIKE/PostgREST. */
export function cleanPeopleQuery(raw: string): string {
  return raw.trim().replace(/^@+/, '').replace(/[%*\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 50);
}

/**
 * Padrões do ILIKE. O banco não ignora acento, então `loose` troca as letras
 * que podem ter acento por "_" (qualquer letra); `rankPeople` tira as sobras.
 */
export function peoplePatterns(term: string): { exact: string; loose: string } {
  return {
    exact: `%${term.replace(/_/g, '\\_')}%`,
    loose: `%${fold(term).replace(/[aeioucn]/g, '_')}%`,
  };
}

/** Só quem bate de verdade, sem repetir: começo do @ ou do nome vem primeiro. */
export function rankPeople<T extends Person>(people: T[], term: string): T[] {
  const q = fold(term);
  const score = (p: T) => {
    const user = fold(p.username);
    const name = fold(p.display_name ?? '');
    if (user === q) return 0;
    if (user.startsWith(q) || name.startsWith(q)) return 1;
    if (name.includes(` ${q}`)) return 2;
    return user.includes(q) || name.includes(q) ? 3 : -1;
  };
  return [...new Map(people.map((p) => [p.id, p])).values()]
    .map((p) => ({ p, s: score(p) }))
    .filter((x) => x.s >= 0)
    .sort((a, b) => a.s - b.s || a.p.username.localeCompare(b.p.username))
    .map((x) => x.p);
}

interface SuggestionInput {
  myId: string;
  followingIds: string[];
  followers: Person[];
  /** Uma entrada por "quem eu sigo segue": repetidos contam como pessoas em comum */
  friendsOfFriends: Person[];
  recent: Person[];
}

/** Quem seguir: quem já me segue, depois amigos de amigos, depois contas novas. */
export function mergeSuggestions(input: SuggestionInput, limit = 12): PersonSuggestion[] {
  const skip = new Set([input.myId, ...input.followingIds]);
  const out: PersonSuggestion[] = [];
  const add = (p: Person, reason: string | null) => {
    if (skip.has(p.id)) return;
    skip.add(p.id);
    out.push({ ...p, reason });
  };
  input.followers.forEach((p) => add(p, 'Segue você'));
  const common = new Map<string, { p: Person; n: number }>();
  for (const p of input.friendsOfFriends) common.set(p.id, { p, n: (common.get(p.id)?.n ?? 0) + 1 });
  [...common.values()]
    .sort((a, b) => b.n - a.n)
    .forEach(({ p, n }) => add(p, n === 1 ? 'Seguido por 1 pessoa que você segue' : `Seguido por ${n} pessoas que você segue`));
  input.recent.forEach((p) => add(p, null));
  return out.slice(0, limit);
}
