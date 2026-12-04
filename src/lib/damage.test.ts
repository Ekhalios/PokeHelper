import { describe, expect, it } from 'vitest';
import { computeDamage, koLabel, type Combatant } from './damage';

const garchomp = (over: Partial<Combatant> = {}): Combatant => ({
  nameEn: 'Garchomp', level: 74, items: [{ nameEn: 'Choice Band', label: 'Bandeau Choix' }], abilities: ['Rough Skin'],
  teraType: null, hpPercent: 100, ...over,
});
const corviknight = (over: Partial<Combatant> = {}): Combatant => ({
  nameEn: 'Corviknight', level: 80, items: [{ nameEn: 'Leftovers', label: 'Restes' }], abilities: ['Pressure'],
  teraType: null, hpPercent: 100, ...over,
});

describe('computeDamage', () => {
  it('correspond au calculateur officiel (Crocs Feu Bandeau Choix sur Corvaillus)', () => {
    const r = computeDamage(garchomp(), corviknight(), 'Fire Fang')!;
    expect(r.minPct).toBe(39.6);
    expect(r.maxPct).toBe(47.2);
    expect(r.koHits).toBe(3);
    expect(r.details).toEqual([]);
  });

  it('donne une fourchette quand l’objet de l’attaquant est inconnu', () => {
    const r = computeDamage(garchomp({ items: [{ nameEn: 'Choice Band', label: 'Bandeau Choix' }, { nameEn: 'Leftovers', label: 'Restes' }] }), corviknight(), 'Fire Fang')!;
    expect(r.details.map((d) => d.label)).toEqual(['Bandeau Choix', 'Restes']);
    expect(r.maxPct).toBe(47.2);
    expect(r.minPct).toBeLessThan(30);
  });

  it('tient compte des PV actuels du défenseur pour le K.O.', () => {
    const r = computeDamage(garchomp(), corviknight({ hpPercent: 40 }), 'Fire Fang')!;
    expect(r.koHits).toBe(1);
    expect(r.maxPct).toBe(47.2);
  });

  it('immunité et attaque de statut', () => {
    expect(computeDamage(garchomp(), corviknight(), 'Earthquake')).toMatchObject({ minPct: 0, maxPct: 0, koHits: null });
    expect(computeDamage(garchomp(), corviknight(), 'Swords Dance')).toBeNull();
  });

  it('applique le Téra défensif', () => {
    const plain = computeDamage(corviknight(), garchomp(), 'Body Press')!;
    const tera = computeDamage(corviknight(), garchomp({ teraType: 'Steel' }), 'Body Press')!;
    expect(tera.maxPct).toBeGreaterThan(plain.maxPct * 1.8);
  });
});

it('koLabel', () => {
  expect(koLabel({ koHits: 1, koChance: 1 })).toBe('KO direct');
  expect(koLabel({ koHits: 1, koChance: 0.31 })).toBe('KO possible (31 %)');
  expect(koLabel({ koHits: 2, koChance: 1 })).toBe('KO en 2');
  expect(koLabel({ koHits: 3, koChance: 0.5 })).toBe('KO en 3 (50 %)');
  expect(koLabel({ koHits: null, koChance: null })).toBeNull();
});
