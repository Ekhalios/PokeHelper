import { calculate, Field, Generations, Move, Pokemon } from '@smogon/calc';
import { DEFAULT_IV, RANDBATS_EV } from './stats';
import type { StatKey, Stats } from './types';

const gen = Generations.get(9);

/** Un combattant tel que le calculateur le voit (noms anglais de Showdown). */
export interface Combatant {
  nameEn: string;
  level: number;
  evs?: Partial<Stats>;
  ivs?: Partial<Stats>;
  /** Objets possibles ('' = aucun). Plusieurs valeurs = objet inconnu. */
  items: { nameEn: string; label: string }[];
  /** Talents possibles. Plusieurs valeurs = talent inconnu. */
  abilities: string[];
  teraType: string | null;
  boosts?: Partial<Record<StatKey, number>>;
  status?: string;
  /** PV actuels en % (100 = PV pleins). */
  hpPercent: number;
}

/** Conditions du terrain pour un calcul (écrans du côté du défenseur). */
export interface DamageField {
  weather?: string | null;
  terrain?: string | null;
  defenderScreens?: { reflect: boolean; lightscreen: boolean; auroraveil: boolean };
}

function buildField(f?: DamageField): Field | undefined {
  if (!f) return undefined;
  const s = f.defenderScreens;
  return new Field({
    weather: (f.weather ?? undefined) as never,
    terrain: (f.terrain ?? undefined) as never,
    defenderSide: { isReflect: !!s?.reflect, isLightScreen: !!s?.lightscreen, isAuroraVeil: !!s?.auroraveil },
  });
}

export interface DamageDetail { label: string; minPct: number; maxPct: number; }
export interface DamageResult {
  minPct: number;
  maxPct: number;
  /** Nombre de coups pour mettre K.O. dans le pire cas pour le défenseur (null = plus de 4). */
  koHits: number | null;
  /** Probabilité de ce K.O. (1 = garanti). */
  koChance: number | null;
  details: DamageDetail[];
}

const STAT_KEYS: StatKey[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const full = (v: number, over?: Partial<Stats>) => Object.fromEntries(STAT_KEYS.map((k) => [k, over?.[k] ?? v])) as Stats;
const round1 = (n: number) => Math.round(n * 10) / 10;
const STATUSES = new Set(['brn', 'par', 'psn', 'tox', 'slp', 'frz']);

function build(c: Combatant, item: string, ability: string): Pokemon {
  const options = {
    level: c.level,
    evs: full(RANDBATS_EV, c.evs),
    ivs: full(DEFAULT_IV, c.ivs),
    item: item || undefined,
    ability: ability || undefined,
    teraType: (c.teraType ?? undefined) as never,
    boosts: c.boosts,
    status: (STATUSES.has(c.status ?? '') ? c.status : '') as never,
  };
  const mon = new Pokemon(gen, c.nameEn, options);
  if (c.hpPercent < 100) {
    const curHP = Math.max(1, Math.round((mon.maxHP() * c.hpPercent) / 100));
    return new Pokemon(gen, c.nameEn, { ...options, curHP });
  }
  return mon;
}

function range(r: ReturnType<typeof calculate>): [number, number] {
  const [min, max] = r.range();
  return [min, max];
}

/**
 * Dégâts d'une attaque en % des PV max du défenseur. Quand un objet ou un talent
 * est inconnu, toutes les combinaisons sont calculées et l'enveloppe est renvoyée.
 * Renvoie null si le calculateur ne sait pas traiter l'attaque.
 */
export function computeDamage(attacker: Combatant, defender: Combatant, moveEn: string, field?: DamageField): DamageResult | null {
  try {
    const move = new Move(gen, moveEn);
    if (move.category === 'Status') return null;
    const aItems = attacker.items.length ? attacker.items : [{ nameEn: '', label: '' }];
    const dItems = defender.items.length ? defender.items : [{ nameEn: '', label: '' }];
    const aAbilities = attacker.abilities.length ? attacker.abilities : [''];
    const dAbilities = defender.abilities.length ? defender.abilities : [''];
    const labelBy = aItems.length > 1 ? 'attacker' : dItems.length > 1 ? 'defender' : null;

    let minPct = Infinity;
    let maxPct = -Infinity;
    let worst: { maxPct: number; koHits: number | null; koChance: number | null } | null = null;
    const details = new Map<string, DamageDetail>();

    for (const aItem of aItems) for (const aAb of aAbilities) {
      const atk = build(attacker, aItem.nameEn, aAb);
      for (const dItem of dItems) for (const dAb of dAbilities) {
        const def = build(defender, dItem.nameEn, dAb);
        const result = calculate(gen, atk, def, move.clone(), buildField(field));
        const [lo, hi] = range(result);
        const maxHP = def.maxHP();
        const lowPct = round1((lo / maxHP) * 100);
        const highPct = round1((hi / maxHP) * 100);
        minPct = Math.min(minPct, lowPct);
        maxPct = Math.max(maxPct, highPct);
        if (!worst || highPct > worst.maxPct) {
          const ko = hi > 0 ? result.kochance() : { n: 0, chance: undefined };
          worst = { maxPct: highPct, koHits: ko.n > 0 ? ko.n : null, koChance: ko.n > 0 ? ko.chance ?? null : null };
        }
        if (labelBy) {
          const label = (labelBy === 'attacker' ? aItem.label : dItem.label) || 'sans objet';
          const d = details.get(label);
          details.set(label, d
            ? { label, minPct: Math.min(d.minPct, lowPct), maxPct: Math.max(d.maxPct, highPct) }
            : { label, minPct: lowPct, maxPct: highPct });
        }
      }
    }
    if (!worst) return null;
    return { minPct, maxPct, koHits: worst.koHits, koChance: worst.koChance, details: [...details.values()] };
  } catch {
    return null;
  }
}

/** Libellé FR du risque de K.O. */
export function koLabel(r: Pick<DamageResult, 'koHits' | 'koChance'>): string | null {
  if (!r.koHits || r.koChance === 0) return null;
  const sure = r.koChance === null || r.koChance >= 0.999;
  const pct = r.koChance === null ? '' : r.koChance < 0.005 ? ' (<1 %)' : ` (${Math.round(r.koChance * 100)} %)`;
  if (r.koHits === 1) return sure ? 'KO direct' : `KO possible${pct}`;
  return sure ? `KO en ${r.koHits}` : `KO en ${r.koHits}${pct}`;
}
