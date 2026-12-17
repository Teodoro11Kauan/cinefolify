import { describe, expect, it } from 'vitest';
import { cleanPeopleQuery, mergeSuggestions, peoplePatterns, rankPeople, type Person } from '../people';

const p = (id: string, username: string, display_name: string | null = null): Person => ({ id, username, display_name, avatar_url: null });

describe('busca de pessoas', () => {
  it('limpa @, espaços e curingas', () => {
    expect(cleanPeopleQuery('  @@Joao  Silva ')).toBe('Joao Silva');
    expect(cleanPeopleQuery('%*\\')).toBe('');
  });

  it('escapa o _ e afrouxa letras com acento', () => {
    expect(peoplePatterns('ana_b')).toEqual({ exact: '%ana\\_b%', loose: '%____b%' });
    expect(peoplePatterns('João').loose).toBe('%j___%');
  });

  it('ignora acento, tira sobras e repetidos, e ordena', () => {
    const people = [p('1', 'maria_joao'), p('2', 'xis', 'João Pedro'), p('3', 'joao'), p('4', 'jeep', 'Jeep'), p('3', 'joao')];
    expect(rankPeople(people, 'joao').map((x) => x.id)).toEqual(['3', '2', '1']);
    expect(rankPeople(people, 'JOÃO').map((x) => x.id)).toEqual(['3', '2', '1']);
  });
});

it('sugestões: sem mim, sem quem já sigo, com motivo e sem repetir', () => {
  const r = mergeSuggestions({
    myId: 'eu',
    followingIds: ['sigo'],
    followers: [p('fa', 'fa'), p('sigo', 'sigo')],
    friendsOfFriends: [p('um', 'um'), p('dois', 'dois'), p('dois', 'dois'), p('eu', 'eu'), p('fa', 'fa')],
    recent: [p('dois', 'dois'), p('novo', 'novo')],
  });
  expect(r.map((x) => [x.id, x.reason])).toEqual([
    ['fa', 'Segue você'],
    ['dois', 'Seguido por 2 pessoas que você segue'],
    ['um', 'Seguido por 1 pessoa que você segue'],
    ['novo', null],
  ]);
});
