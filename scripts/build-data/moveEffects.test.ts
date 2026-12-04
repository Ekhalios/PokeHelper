import { describe, expect, it } from 'vitest';
import { Dex } from '@pkmn/dex';
import { describeMove, moveTags, type RawMove } from './moveEffects';

const gen = Dex.forGen(9);
const fx = (name: string) => describeMove(gen.moves.get(name) as unknown as RawMove);

describe('describeMove', () => {
  it('effets secondaires avec chance', () => {
    expect(fx('Fire Fang')).toEqual(['10 % de chance de brûler la cible', "10 % de chance d'apeurer la cible"]);
  });
  it('variations de stats du lanceur', () => {
    expect(fx('Close Combat')).toEqual(['Baisse la Défense et la Défense Spéciale du lanceur de 1 cran']);
    expect(fx('Swords Dance')).toEqual(["Augmente l'Attaque du lanceur de 2 crans"]);
    expect(fx('Power-Up Punch')).toEqual(["Augmente l'Attaque du lanceur de 1 cran"]);
  });
  it('variations de stats de la cible', () => {
    expect(fx('Crunch')).toEqual(['20 % de chance de baisser la Défense de la cible de 1 cran']);
  });
  it('priorité, changement, contrecoup, drain, soin, multi-coups', () => {
    expect(fx('Quick Attack')).toEqual(['Priorité +1']);
    expect(fx('U-turn')).toEqual(["Le lanceur est remplacé après l'attaque"]);
    expect(fx('Brave Bird')).toEqual(['Le lanceur subit 33 % des dégâts infligés en contrecoup']);
    expect(fx('Drain Punch')).toEqual(['Récupère 50 % des dégâts infligés']);
    expect(fx('Recover')).toEqual(['Restaure 50 % des PV max du lanceur']);
    expect(fx('Bullet Seed')).toEqual(['Frappe 2 à 5 fois']);
  });
  it('statut principal', () => {
    expect(fx('Toxic')).toEqual(['Empoisonne gravement la cible']);
    expect(fx('Will-O-Wisp')).toEqual(['Brûle la cible']);
  });
  it('attaque sans effet', () => {
    expect(fx('Earthquake')).toEqual([]);
  });
});

it('moveTags', () => {
  expect(moveTags(gen.moves.get('Fire Fang').flags)).toEqual(['Contact', 'Morsure']);
  expect(moveTags(gen.moves.get('Boomburst').flags)).toEqual(['Son']);
});
