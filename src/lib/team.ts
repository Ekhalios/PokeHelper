import { computeMatchup, type AttackView, type MatchupView } from './matchup';
import type { BattleField, Side } from './matchupState';
import type { GameData } from './types';
import { teamMemberSide, type SnapshotTeamMon } from './snapshot';

export type SwitchVerdict = 'good' | 'ok' | 'bad';

/** Bilan d'un matchup : dégâts max subis / infligés et verdict. */
export interface Assessment {
  /** Dégâts max (en % de ses PV max) que l'adversaire peut lui infliger. */
  taken: number | null;
  /** Dégâts max (en % des PV max adverses) qu'il peut infliger avec ses vraies attaques. */
  dealt: number | null;
  faster: boolean | null;
  verdict: SwitchVerdict | null;
}

export interface TeamOption extends Assessment {
  index: number;
  mon: SnapshotTeamMon;
  side: Side;
  pokemonId: string | null;
  /** Matchup complet contre l'adversaire actuel (pour la carte d'aperçu). */
  view: MatchupView | null;
}

function maxDamage(attack: AttackView | null, onlyIds: string[] = []): number | null {
  if (!attack) return null;
  const values = attack.damaging
    .filter((l) => !onlyIds.length || onlyIds.includes(l.moveId))
    .map((l) => l.damage?.maxPct)
    .filter((v): v is number => typeof v === 'number');
  return values.length ? Math.max(...values) : 0;
}

/**
 * Verdict contre l'adversaire actuel :
 * - risqué si l'adversaire peut lui faire ≥ 75 % ou le mettre K.O. avec ses PV actuels ;
 * - bon s'il subit < 50 % et frappe fort (≥ 50 %) ou passe devant ;
 * - moyen sinon.
 */
export function verdictOf(taken: number, dealt: number, faster: boolean, hpPercent: number): SwitchVerdict {
  if (taken >= 75 || taken >= hpPercent) return 'bad';
  if (taken < 50 && (dealt >= 50 || faster)) return 'good';
  return 'ok';
}

/** Évalue un matchup déjà calculé (mon côté = `me`). Mes attaques sont limitées à mon set connu. */
export function assessView(view: MatchupView, me: Side): Assessment {
  if (!view.me.pokemon || !view.them.pokemon) return { taken: null, dealt: null, faster: null, verdict: null };
  const taken = maxDamage(view.theirAttacks);
  const dealt = maxDamage(view.myAttacks, me.pinned);
  const faster = view.speed ? view.speed.result === 'faster' : null;
  const hp = me.live?.hpPercent ?? 100;
  const verdict = taken === null || dealt === null ? null : verdictOf(taken, dealt, faster === true, hp);
  return { taken, dealt, faster, verdict };
}

export function evaluateTeam(data: GameData, team: SnapshotTeamMon[], them: Side, field?: BattleField): TeamOption[] {
  return team.map((mon, index) => {
    const side = teamMemberSide(data, mon);
    if (mon.fainted || !side.pokemonId || !them.pokemonId) {
      return { index, mon, side, pokemonId: side.pokemonId, view: null, taken: null, dealt: null, faster: null, verdict: null };
    }
    const view = computeMatchup(data, { me: side, them, field });
    return { index, mon, side, pokemonId: side.pokemonId, view, ...assessView(view, side) };
  });
}
