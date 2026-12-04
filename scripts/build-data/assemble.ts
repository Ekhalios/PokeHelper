import type { Dex, Species } from '@pkmn/dex';
import { toId } from '../../src/lib/text';
import { TERA_TYPES } from '../../src/lib/typeInfo';
import type {
  AbilityEntry, GameData, ItemEntry, Learnsets, MoveEntry, PokemonEntry, RandbatsEntry, Stats, TeraType, TypeId,
} from '../../src/lib/types';
import type { French } from './french';
import { describeMove, moveTags, type RawMove } from './moveEffects';

export type ModdedDex = ReturnType<typeof Dex.forGen>;

interface RawRole { abilities?: string[]; items?: string[]; teraTypes?: string[]; moves: string[]; evs?: Partial<Stats>; ivs?: Partial<Stats>; }
export type RawRandbats = Record<string, {
  level: number; abilities?: string[]; items?: string[]; evs?: Partial<Stats>; ivs?: Partial<Stats>; roles: Record<string, RawRole>;
}>;

export const ROLE_FR: Record<string, string> = {
  'Bulky Support': 'Support résistant',
  'Bulky Setup': 'Boost résistant',
  'Tera Blast user': 'Utilisateur de Téra Explosion',
  'Fast Support': 'Support rapide',
  'Fast Attacker': 'Attaquant rapide',
  'Wallbreaker': 'Briseur de murs',
  'Bulky Attacker': 'Attaquant résistant',
  'AV Pivot': 'Pivot Veste de Combat',
  'Setup Sweeper': 'Nettoyeur à boost',
  'Fast Bulky Setup': 'Boost rapide et résistant',
};

export interface Report { missing: string[]; errors: string[]; }

const ALLOWED = new Set<string | null>([null, 'Past']);
const GEN_ENDS = [151, 251, 386, 493, 649, 721, 809, 905, 1025];
const genOf = (num: number) => { const i = GEN_ENDS.findIndex((e) => num <= e); return i === -1 ? 9 : i + 1; };
const allowed = (x: { exists: boolean; num: number; isNonstandard?: string | null }) =>
  x.exists && x.num > 0 && ALLOWED.has(x.isNonstandard ?? null);
/** Formes sans intérêt en combat (cosmétiques, Totem, Gigamax, Téra d'Ogerpon). */
const EXCLUDED_FORME = /(Totem|Gmax|Tera)$/;
const COSMETIC_BASES = new Set(['Pikachu', 'Alcremie']);
const keepSpecies = (s: Species) =>
  allowed(s) && !EXCLUDED_FORME.test(s.forme) && !(s.forme && COSMETIC_BASES.has(s.baseSpecies));

export interface SpriteSet { front: string; back: string; static: string; }

export async function assemble(
  dex: ModdedDex, fr: French, rawRb: RawRandbats, sprites: (name: string) => SpriteSet,
): Promise<{ data: GameData; learnsets: Learnsets; report: Report }> {
  const missing = new Set<string>();
  const errors: string[] = [];
  const name = <T extends string | undefined>(value: T, key: string, fallback: string): string => {
    if (value) return value;
    missing.add(key);
    return fallback;
  };

  // Attaques
  const moves: Record<string, MoveEntry> = {};
  for (const mv of dex.moves.all()) {
    if (!allowed(mv) || mv.isZ || mv.isMax) continue;
    moves[mv.id] = {
      id: mv.id,
      name: name(fr.moveName(mv.id), `move:${mv.id}`, mv.name),
      nameEn: mv.name,
      type: mv.type as TypeId,
      category: mv.category,
      power: mv.basePower,
      accuracy: mv.accuracy === true ? null : mv.accuracy,
      pp: mv.pp,
      priority: mv.priority,
      tags: moveTags(mv.flags as Record<string, unknown>),
      effects: describeMove(mv as unknown as RawMove),
      description: fr.moveDesc(mv.id) ?? '',
    };
  }

  // Talents
  const abilities: Record<string, AbilityEntry> = {};
  for (const ab of dex.abilities.all()) {
    if (!allowed(ab)) continue;
    if (!fr.abilityName(ab.id) && (ab.isNonstandard || ab.id.startsWith('embodyaspect'))) continue;
    abilities[ab.id] = { id: ab.id, name: name(fr.abilityName(ab.id), `ability:${ab.id}`, ab.name), nameEn: ab.name, description: fr.abilityDesc(ab.id) ?? '' };
  }

  // Objets
  const items: Record<string, ItemEntry> = {};
  for (const it of dex.items.all()) {
    if (!allowed(it)) continue;
    if (!fr.itemName(it.id) && (it.isNonstandard || it.zMove)) continue;
    items[it.id] = { id: it.id, name: name(fr.itemName(it.id), `item:${it.id}`, it.name), nameEn: it.name, description: fr.itemDesc(it.id) ?? '' };
  }

  // Espèces
  const species = [...dex.species.all()].filter(keepSpecies);
  const included = new Set<string>(species.map((s) => s.id));
  const evoLabel = (s: Species): string | null => {
    if (!s.prevo) return null;
    const item = s.evoItem ? items[toId(s.evoItem)]?.name ?? s.evoItem : null;
    switch (s.evoType) {
      case undefined: return s.evoLevel ? `N.${s.evoLevel}` : 'Condition spéciale';
      case 'useItem': return item ?? 'Objet';
      case 'trade': return item ? `Échange en tenant ${item}` : 'Échange';
      case 'levelFriendship': return 'Bonheur';
      case 'levelHold': return item ? `En tenant ${item}` : 'En tenant un objet';
      case 'levelMove': return s.evoMove ? `En connaissant ${moves[toId(s.evoMove)]?.name ?? s.evoMove}` : 'En connaissant une attaque';
      default: return s.evoLevel ? `N.${s.evoLevel} (condition spéciale)` : 'Condition spéciale';
    }
  };

  const pokemon: Record<string, PokemonEntry> = {};
  for (const s of species) {
    const sp = sprites(s.name);
    const frName = s.forme ? fr.formName(s.id, s.num) : fr.speciesName(s.num);
    const base = dex.species.get(s.baseSpecies);
    const formes = [base.id, ...(base.otherFormes ?? []).map(toId)].filter((id) => included.has(id));
    pokemon[s.id] = {
      id: s.id,
      num: s.num,
      name: name(frName, `pokemon:${s.id}`, s.name),
      nameEn: s.name,
      types: s.types as TypeId[],
      baseStats: { ...s.baseStats },
      abilities: [s.abilities[0], s.abilities[1]].filter((a) => !!a).map((a) => toId(String(a))),
      hiddenAbility: s.abilities.H ? toId(s.abilities.H) : null,
      heightm: fr.heightm(s.id, s.num) ?? 0,
      weightkg: s.weightkg,
      genus: fr.genus(s.num) ?? '',
      gen: genOf(s.num),
      prevo: s.prevo && included.has(toId(s.prevo)) ? toId(s.prevo) : null,
      evos: (s.evos ?? []).map(toId).filter((id) => included.has(id)),
      evoLabel: evoLabel(s),
      formes: formes.length ? formes : [s.id],
      sprite: sp.front,
      spriteBack: sp.back,
      spriteStatic: sp.static,
      inRandbats: false,
      estimatedMoves: [],
    };
  }

  // Random Battle
  const randbats: Record<string, RandbatsEntry> = {};
  for (const [speciesName, raw] of Object.entries(rawRb)) {
    const sp = dex.species.get(speciesName);
    if (!sp.exists || !pokemon[sp.id]) { errors.push(`Random Battle : Pokémon inconnu ${speciesName}`); continue; }
    const check = (kind: 'move' | 'ability' | 'item', id: string, table: Record<string, unknown>) => {
      if (!table[id]) errors.push(`Random Battle ${speciesName} : ${kind} inconnu ${id}`);
      else if (missing.has(`${kind}:${id}`)) errors.push(`Random Battle ${speciesName} : traduction FR manquante pour ${kind} ${id}`);
      return id;
    };
    if (missing.has(`pokemon:${sp.id}`)) errors.push(`Random Battle : traduction FR manquante pour ${speciesName}`);
    randbats[sp.id] = {
      level: raw.level,
      roles: Object.entries(raw.roles).map(([roleName, role]) => {
        if (!ROLE_FR[roleName]) errors.push(`Random Battle ${speciesName} : rôle sans traduction « ${roleName} »`);
        const teraTypes = (role.teraTypes ?? []).filter((t) => {
          const ok = (TERA_TYPES as string[]).includes(t);
          if (!ok) errors.push(`Random Battle ${speciesName} : type Téra inconnu ${t}`);
          return ok;
        }) as TeraType[];
        return {
          name: ROLE_FR[roleName] ?? roleName,
          moves: role.moves.map((m) => check('move', toId(m), moves)),
          abilities: (role.abilities ?? raw.abilities ?? []).map((a) => check('ability', toId(a), abilities)),
          items: (role.items ?? raw.items ?? []).map((i) => check('item', toId(i), items)),
          teraTypes,
          ...(role.evs ?? raw.evs ? { evs: role.evs ?? raw.evs } : {}),
          ...(role.ivs ?? raw.ivs ? { ivs: role.ivs ?? raw.ivs } : {}),
        };
      }),
    };
    pokemon[sp.id].inRandbats = true;
  }

  // Learnsets + attaques estimées
  const learnsets: Learnsets = {};
  for (const s of species) {
    const all = new Set<string>();
    const gen9 = new Set<string>();
    let cur: Species | undefined = s;
    while (cur?.exists) {
      let ls = await dex.learnsets.get(cur.id);
      if (!ls?.learnset && cur.changesFrom) ls = await dex.learnsets.get(toId(cur.changesFrom));
      if (!ls?.learnset && cur.baseSpecies !== cur.name) ls = await dex.learnsets.get(toId(cur.baseSpecies));
      for (const [move, sources] of Object.entries(ls?.learnset ?? {})) {
        all.add(move);
        if (sources.some((src) => src.startsWith('9'))) gen9.add(move);
      }
      cur = cur.prevo ? dex.species.get(cur.prevo) : undefined;
    }
    const list = [...(gen9.size ? gen9 : all)].filter((id) => moves[id]);
    list.sort((a, b) => moves[a].name.localeCompare(moves[b].name, 'fr'));
    learnsets[s.id] = list;
    const p = pokemon[s.id];
    if (!p.inRandbats) {
      p.estimatedMoves = list
        .filter((id) => moves[id].category !== 'Status' && moves[id].power > 0 && p.types.includes(moves[id].type))
        .sort((a, b) => moves[b].power - moves[a].power)
        .slice(0, 8);
    }
  }

  return {
    data: { pokemon, moves, abilities, items, randbats },
    learnsets,
    report: { missing: [...missing].sort(), errors },
  };
}
