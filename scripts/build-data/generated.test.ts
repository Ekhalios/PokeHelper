import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { GameData } from '../../src/lib/types';

const DIR = 'public/data';
const has = existsSync(join(DIR, 'pokemon.json'));
const read = <T,>(name: string): T => JSON.parse(readFileSync(join(DIR, `${name}.json`), 'utf8')) as T;

describe.skipIf(!has)('données générées', () => {
  const data: GameData = {
    pokemon: read('pokemon'), moves: read('moves'), abilities: read('abilities'), items: read('items'), randbats: read('randbats'),
  };

  it('contient les traductions attendues', () => {
    expect(data.pokemon.garchomp.name).toBe('Carchacrok');
    expect(data.moves.earthquake.name).toBe('Séisme');
    expect(data.abilities.levitate.name).toBe('Lévitation');
    expect(data.items.choicescarf.name).toBe('Mouchoir Choix');
  });

  it('chaque set Random Battle référence des éléments existants', () => {
    expect(Object.keys(data.randbats).length).toBeGreaterThan(400);
    for (const [id, entry] of Object.entries(data.randbats)) {
      expect(data.pokemon[id], id).toBeDefined();
      for (const role of entry.roles) {
        for (const m of role.moves) expect(data.moves[m], `${id} ${m}`).toBeDefined();
        for (const a of role.abilities) expect(data.abilities[a], `${id} ${a}`).toBeDefined();
        for (const i of role.items) expect(data.items[i], `${id} ${i}`).toBeDefined();
      }
    }
  });
});
