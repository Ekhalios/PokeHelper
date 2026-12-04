import { describe, expect, it } from 'vitest';
import { buildIndex, levenshtein, search } from './search';
import { fixture } from '../test/fixture';

const index = buildIndex(fixture);
const first = (q: string) => search(index, q)[0];

describe('search', () => {
  it('trouve par préfixe FR', () => {
    expect(first('carc')).toMatchObject({ kind: 'pokemon', id: 'garchomp', label: 'Carchacrok' });
  });
  it('trouve par nom anglais', () => {
    expect(first('garch')?.id).toBe('garchomp');
  });
  it('ignore accents et ponctuation', () => {
    expect(first('ecras')).toMatchObject({ kind: 'move', id: 'pound' });
    expect(first('archeo')?.id).toBe('bronzong');
  });
  it('tolère une faute de frappe', () => {
    expect(first('carchacrk')?.id).toBe('garchomp');
  });
  it('trouve les talents', () => {
    expect(first('levit')).toMatchObject({ kind: 'ability', id: 'levitate' });
  });
  it('place les Pokémon avant les attaques et Random Battle en premier', () => {
    const ids = search(index, 'ca').map((r) => r.id);
    expect(ids.indexOf('garchomp')).toBeLessThan(ids.indexOf('gabite'));
  });
  it('renvoie vide sans correspondance', () => {
    expect(search(index, 'zzzz')).toEqual([]);
    expect(search(index, '  ')).toEqual([]);
  });
});

it('levenshtein', () => {
  expect(levenshtein('chat', 'chats')).toBe(1);
  expect(levenshtein('kitten', 'sitting')).toBe(3);
});
