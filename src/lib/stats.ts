import { STAT_KEYS } from './typeInfo';
import type { Stats } from './types';

export const RANDBATS_EV = 84;
export const DEFAULT_IV = 31;

export function calcStats(base: Stats, level: number, evs: Partial<Stats> = {}, ivs: Partial<Stats> = {}): Stats {
  const out = {} as Stats;
  for (const k of STAT_KEYS) {
    const ev = evs[k] ?? RANDBATS_EV;
    const iv = ivs[k] ?? DEFAULT_IV;
    const core = Math.floor(((2 * base[k] + iv + Math.floor(ev / 4)) * level) / 100);
    out[k] = k === 'hp' ? (base.hp === 1 ? 1 : core + level + 10) : core + 5;
  }
  return out;
}
