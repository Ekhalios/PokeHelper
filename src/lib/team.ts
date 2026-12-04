import { computeMatchup, type AttackView } from './matchup';
import type { BattleField, Side } from './matchupState';
import type { GameData } from './types';
import { teamMemberSide, type SnapshotTeamMon } from './snapshot';

export type SwitchVerdict = 'good' | 'ok' | 'bad';

export interface TeamOption {
  index: number;
  mon: SnapshotTeamMon;
  side: Side;
  pokemonId: string | null;
  /** Dégâts max (en % de ses PV max) que l'adversaire peut lui infliger. */
  taken: number | null;
  /** Dégâts max (en % des PV max adverses) qu'il peut infliger avec ses vraies attaques. */
  dealt: number | null;
  faster: boolean | null;
  verdict: SwitchVerdict | null;
}

function maxDamage(attack: AttackView | null): number | null {
  if (!attack) return null;
  const values = attack.damaging.map((l) => l.damage?.maxPct).filter((v): v is number => typeof v === 'number');
  return values.length ? Math.max(...values) : 0;
}

/**
 * Verdict de switch contre l'adversaire actuel :
 * - risqué si l'adversaire peut lui faire ≥ 75 % ou le mettre K.O. avec ses PV actuels ;
 * - bon s'il subit < 50 % et frappe fort (≥ 50 %) ou passe devant ;
 * - moyen sinon.
 */
export function verdictOf(taken: number, dealt: number, faster: boolean, hpPercent: number): SwitchVerdict {
  if (taken >= 75 || taken >= hpPercent) return 'bad';
  if (taken < 50 && (dealt >= 50 || faster)) return 'good';
  return 'ok';
}

export function evaluateTeam(data: GameData, team: SnapshotTeamMon[], them: Side, field?: BattleField): TeamOption[] {
  return team.map((mon, index) => {
    const side = teamMemberSide(data, mon);
    if (mon.fainted || !side.pokemonId || !them.pokemonId) {
      return { index, mon, side, pokemonId: side.pokemonId, taken: null, dealt: null, faster: null, verdict: null };
    }
    const view = computeMatchup(data, { me: side, them, field });
    const taken = maxDamage(view.theirAttacks);
    const dealt = maxDamage(view.myAttacks);
    const faster = view.speed ? view.speed.result === 'faster' : null;
    const verdict = taken === null || dealt === null ? null : verdictOf(taken, dealt, faster === true, mon.hpPercent);
    return { index, mon, side, pokemonId: side.pokemonId, taken, dealt, faster, verdict };
  });
}
