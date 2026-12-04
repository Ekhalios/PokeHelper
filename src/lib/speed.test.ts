import { expect, it } from 'vitest';
import { compareSpeed } from './speed';

it('compare les vitesses', () => {
  expect(compareSpeed(194, 161, [], []).result).toBe('faster');
  expect(compareSpeed(161, 194, [], []).result).toBe('slower');
  expect(compareSpeed(150, 150, [], []).result).toBe('tie');
});

it('signale Mouchoir Choix et la priorité adverses', () => {
  const r = compareSpeed(194, 108, ['choicescarf', 'leftovers'], ['Vive-Attaque']);
  expect(r.notes).toEqual(['Mouchoir Choix possible : 162', 'Attaque prioritaire possible : Vive-Attaque']);
});
