import { expect, it } from 'vitest';
import { compareSpeed, type SpeedContext } from './speed';

const ctx = (over: Partial<SpeedContext> = {}): SpeedContext =>
  ({ meName: 'Carchacrok', themName: 'Archéodong', theirItems: [], theirPriority: [], myPriority: [], ...over });

it('compare les vitesses', () => {
  expect(compareSpeed(194, 161, ctx()).result).toBe('faster');
  expect(compareSpeed(161, 194, ctx()).result).toBe('slower');
  expect(compareSpeed(150, 150, ctx()).result).toBe('tie');
});

it('nomme clairement qui a Mouchoir Choix et la priorité', () => {
  const r = compareSpeed(194, 108, ctx({
    theirItems: ['choicescarf', 'leftovers'],
    theirPriority: [{ name: 'Vive-Attaque', priority: 1 }],
    myPriority: [{ name: 'Coup Bas', priority: 1 }],
  }));
  expect(r.notes).toEqual([
    'Archéodong peut tenir un Mouchoir Choix : Vitesse 162',
    'Archéodong peut frapper en premier avec Vive-Attaque (+1)',
    'Carchacrok peut frapper en premier avec Coup Bas (+1)',
  ]);
});

it('signale quand le Mouchoir Choix ferait passer devant', () => {
  const r = compareSpeed(194, 140, ctx({ theirItems: ['choicescarf'] }));
  expect(r.notes).toEqual(['Archéodong peut tenir un Mouchoir Choix : Vitesse 210, il te dépasserait']);
});
