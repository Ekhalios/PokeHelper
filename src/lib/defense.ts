import { typeEffectiveness } from './typeChart';
import { TYPES } from './typeInfo';
import type { TeraType, TypeId } from './types';

export interface MoveHit { moveId?: string | null; type: TypeId; }

export interface DefenseSummary {
  weak: { type: TypeId; mult: number }[];
  resist: { type: TypeId; mult: number }[];
  immune: TypeId[];
}

export function hitMultiplier(
  hit: MoveHit, defTypes: TypeId[], defAbility: string | null = null, atkAbility: string | null = null,
): number {
  const moveId = hit.moveId ?? null;
  let m = 1;
  for (const t of defTypes) {
    let f = typeEffectiveness(hit.type, t);
    if (moveId === 'freezedry' && t === 'Water') f = 2;
    if (moveId === 'thousandarrows' && t === 'Flying') f = 1;
    if (f === 0 && t === 'Ghost' && (hit.type === 'Normal' || hit.type === 'Fighting')
      && (atkAbility === 'scrappy' || atkAbility === 'mindseye')) f = 1;
    if (moveId === 'flyingpress') f *= typeEffectiveness('Flying', t);
    m *= f;
  }
  return applyDefAbility(m, hit, defAbility);
}

function applyDefAbility(m: number, hit: MoveHit, ability: string | null): number {
  if (!ability || m === 0) return m;
  const t = hit.type;
  switch (ability) {
    case 'levitate': return t === 'Ground' && hit.moveId !== 'thousandarrows' ? 0 : m;
    case 'eartheater': return t === 'Ground' ? 0 : m;
    case 'waterabsorb': case 'stormdrain': return t === 'Water' ? 0 : m;
    case 'dryskin': return t === 'Water' ? 0 : t === 'Fire' ? m * 1.25 : m;
    case 'voltabsorb': case 'lightningrod': case 'motordrive': return t === 'Electric' ? 0 : m;
    case 'flashfire': case 'wellbakedbody': return t === 'Fire' ? 0 : m;
    case 'sapsipper': return t === 'Grass' ? 0 : m;
    case 'thickfat': return t === 'Fire' || t === 'Ice' ? m * 0.5 : m;
    case 'heatproof': case 'waterbubble': return t === 'Fire' ? m * 0.5 : m;
    case 'purifyingsalt': return t === 'Ghost' ? m * 0.5 : m;
    case 'filter': case 'solidrock': case 'prismarmor': return m > 1 ? m * 0.75 : m;
    case 'wonderguard': return m > 1 ? m : 0;
    case 'terashell': return 0.5;
    default: return m;
  }
}

export function defenseSummary(defTypes: TypeId[], defAbility: string | null = null): DefenseSummary {
  const out: DefenseSummary = { weak: [], resist: [], immune: [] };
  for (const type of TYPES) {
    const mult = hitMultiplier({ type }, defTypes, defAbility);
    if (mult === 0) out.immune.push(type);
    else if (mult > 1) out.weak.push({ type, mult });
    else if (mult < 1) out.resist.push({ type, mult });
  }
  out.weak.sort((a, b) => b.mult - a.mult);
  out.resist.sort((a, b) => a.mult - b.mult);
  return out;
}

export function defensiveTypes(base: TypeId[], tera: TeraType | null): TypeId[] {
  return tera && tera !== 'Stellar' ? [tera] : base;
}
