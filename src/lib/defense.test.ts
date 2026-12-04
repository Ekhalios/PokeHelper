import { describe, expect, it } from 'vitest';
import { defenseSummary, defensiveTypes, hitMultiplier } from './defense';
import { modifiesTypes } from './abilityEffects';

describe('hitMultiplier', () => {
  it('applique la table des types', () => {
    expect(hitMultiplier({ type: 'Ice' }, ['Dragon', 'Ground'])).toBe(4);
    expect(hitMultiplier({ type: 'Electric' }, ['Dragon', 'Ground'])).toBe(0);
  });
  it('gère les attaques spéciales', () => {
    expect(hitMultiplier({ moveId: 'freezedry', type: 'Ice' }, ['Water', 'Ground'])).toBe(4);
    expect(hitMultiplier({ moveId: 'flyingpress', type: 'Fighting' }, ['Normal', 'Grass'])).toBe(4);
    expect(hitMultiplier({ moveId: 'thousandarrows', type: 'Ground' }, ['Flying', 'Steel'])).toBe(2);
    expect(hitMultiplier({ moveId: 'thousandarrows', type: 'Ground' }, ['Steel'], 'levitate')).toBe(2);
  });
  it('applique les talents défensifs', () => {
    expect(hitMultiplier({ type: 'Ground' }, ['Steel', 'Psychic'])).toBe(2);
    expect(hitMultiplier({ type: 'Ground' }, ['Steel', 'Psychic'], 'levitate')).toBe(0);
    expect(hitMultiplier({ type: 'Fire' }, ['Steel', 'Psychic'], 'heatproof')).toBe(1);
    expect(hitMultiplier({ type: 'Water' }, ['Fire'], 'waterabsorb')).toBe(0);
    expect(hitMultiplier({ type: 'Fire' }, ['Grass'], 'dryskin')).toBe(2.5);
    expect(hitMultiplier({ type: 'Ice' }, ['Dragon', 'Ground'], 'filter')).toBe(3);
    expect(hitMultiplier({ type: 'Normal' }, ['Bug', 'Ghost'], 'wonderguard')).toBe(0);
    expect(hitMultiplier({ type: 'Fire' }, ['Bug', 'Ghost'], 'wonderguard')).toBe(2);
    expect(hitMultiplier({ type: 'Fighting' }, ['Normal'], 'terashell')).toBe(0.5);
    expect(hitMultiplier({ type: 'Ghost' }, ['Normal'], 'terashell')).toBe(0);
  });
  it('applique Querelleur côté attaquant', () => {
    expect(hitMultiplier({ type: 'Normal' }, ['Ghost'], null, 'scrappy')).toBe(1);
    expect(hitMultiplier({ type: 'Fighting' }, ['Ghost', 'Dark'], null, 'mindseye')).toBe(2);
  });
});

describe('defenseSummary', () => {
  it('classe faiblesses, résistances et immunités', () => {
    const s = defenseSummary(['Dragon', 'Ground']);
    expect(s.weak).toEqual([
      { type: 'Ice', mult: 4 }, { type: 'Dragon', mult: 2 }, { type: 'Fairy', mult: 2 },
    ]);
    expect(s.resist).toEqual([
      { type: 'Fire', mult: 0.5 }, { type: 'Poison', mult: 0.5 }, { type: 'Rock', mult: 0.5 },
    ]);
    expect(s.immune).toEqual(['Electric']);
  });
  it('tient compte du talent', () => {
    expect(defenseSummary(['Steel', 'Psychic'], 'levitate').immune).toEqual(['Poison', 'Ground']);
  });
});

describe('defensiveTypes', () => {
  it('remplace les types par le Téra, sauf Stellaire', () => {
    expect(defensiveTypes(['Dragon', 'Ground'], 'Steel')).toEqual(['Steel']);
    expect(defensiveTypes(['Dragon', 'Ground'], 'Stellar')).toEqual(['Dragon', 'Ground']);
    expect(defensiveTypes(['Dragon', 'Ground'], null)).toEqual(['Dragon', 'Ground']);
  });
});

it('modifiesTypes', () => {
  expect(modifiesTypes('levitate')).toBe(true);
  expect(modifiesTypes('roughskin')).toBe(false);
});
