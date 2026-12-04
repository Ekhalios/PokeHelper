import { toId } from '../../src/lib/text';

export const CSV_FILES = [
  'pokemon', 'pokemon_species_names', 'pokemon_forms', 'pokemon_form_names',
  'moves', 'move_names', 'move_flavor_text',
  'abilities', 'ability_names', 'ability_flavor_text',
  'items', 'item_names', 'item_flavor_text',
] as const;

export type CsvTables = Record<string, Record<string, string>[]>;

export interface French {
  speciesName(num: number): string | undefined;
  genus(num: number): string | undefined;
  formName(showdownId: string, num?: number): string | undefined;
  moveName(id: string): string | undefined;
  moveDesc(id: string): string | undefined;
  abilityName(id: string): string | undefined;
  abilityDesc(id: string): string | undefined;
  itemName(id: string): string | undefined;
  itemDesc(id: string): string | undefined;
  /** Taille en mètres (donnée PokéAPI, absente de @pkmn/dex). */
  heightm(showdownId: string, num: number): number | undefined;
}

/** Formes Showdown dont l'identifiant ne correspond pas à celui de PokéAPI. */
export const FORM_OVERRIDES: Record<string, string> = {
  basculegionf: 'basculegion-female',
  greninjabond: 'greninja-battle-bond',
  indeedeef: 'indeedee-female',
  meowsticf: 'meowstic-female',
  necrozmadawnwings: 'necrozma-dawn',
  necrozmaduskmane: 'necrozma-dusk',
  ogerponcornerstone: 'ogerpon-cornerstone-mask',
  ogerponhearthflame: 'ogerpon-hearthflame-mask',
  ogerponwellspring: 'ogerpon-wellspring-mask',
  oinkolognef: 'oinkologne-female',
  squawkabillyblue: 'squawkabilly-blue-plumage',
  squawkabillywhite: 'squawkabilly-white-plumage',
  squawkabillyyellow: 'squawkabilly-yellow-plumage',
  taurospaldeaaqua: 'tauros-paldea-aqua-breed',
  taurospaldeablaze: 'tauros-paldea-blaze-breed',
  taurospaldeacombat: 'tauros-paldea-combat-breed',
  darmanitangalar: 'darmanitan-galar-standard',
  mausholdfour: 'maushold-family-of-four',
  miniormeteor: 'minior-red-meteor',
  rockruffdusk: 'rockruff-own-tempo',
};

/** Attaques Showdown dont l'identifiant ne correspond pas à celui de PokéAPI. */
export const MOVE_OVERRIDES: Record<string, string> = {
  visegrip: 'vice-grip',
};

/** Objets Showdown dont l'identifiant ne correspond pas à celui de PokéAPI. */
export const ITEM_OVERRIDES: Record<string, string> = {
  prettyfeather: 'pretty-wing',
};

const FR = '5';

export function cleanText(s: string): string {
  return s.replace(/[\n\f\r­]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function namesBy(rows: Record<string, string>[], idCol: string, nameCol = 'name', langCol = 'local_language_id') {
  const m = new Map<string, string>();
  for (const r of rows) if (r[langCol] === FR && r[nameCol]) m.set(r[idCol], r[nameCol]);
  return m;
}

function latestText(rows: Record<string, string>[], idCol: string) {
  const best = new Map<string, { vg: number; text: string }>();
  for (const r of rows) {
    if (r.language_id !== FR) continue;
    const vg = Number(r.version_group_id);
    const cur = best.get(r[idCol]);
    if (!cur || vg > cur.vg) best.set(r[idCol], { vg, text: cleanText(r.flavor_text) });
  }
  return new Map([...best].map(([k, v]) => [k, v.text]));
}

/** Identifiant normalisé → id PokéAPI. En cas de doublon, la première ligne gagne. */
function identToId(rows: Record<string, string>[]) {
  const m = new Map<string, string>();
  for (const r of rows) {
    const key = toId(r.identifier);
    if (!m.has(key)) m.set(key, r.id);
  }
  return m;
}

function applyOverrides(ids: Map<string, string>, overrides: Record<string, string>) {
  for (const [sd, ident] of Object.entries(overrides)) {
    const id = ids.get(toId(ident));
    if (id) ids.set(sd, id);
  }
}

export function buildFrench(t: CsvTables): French {
  const speciesNames = namesBy(t.pokemon_species_names, 'pokemon_species_id');
  const heightByIdent = new Map<string, number>();
  const heightBySpecies = new Map<string, number>();
  for (const r of t.pokemon ?? []) {
    const h = Number(r.height) / 10;
    if (!heightByIdent.has(toId(r.identifier))) heightByIdent.set(toId(r.identifier), h);
    if (r.is_default === '1') heightBySpecies.set(r.species_id, h);
  }
  const genera = namesBy(t.pokemon_species_names, 'pokemon_species_id', 'genus');
  const formIds = identToId(t.pokemon_forms);
  const formNames = namesBy(t.pokemon_form_names, 'pokemon_form_id', 'pokemon_name');
  const formLabels = namesBy(t.pokemon_form_names, 'pokemon_form_id', 'form_name');
  const moveIds = identToId(t.moves);
  applyOverrides(moveIds, MOVE_OVERRIDES);
  const moveNames = namesBy(t.move_names, 'move_id');
  const moveDescs = latestText(t.move_flavor_text, 'move_id');
  const abilityIds = identToId(t.abilities);
  const abilityNames = namesBy(t.ability_names, 'ability_id');
  const abilityDescs = latestText(t.ability_flavor_text, 'ability_id');
  const itemIds = identToId(t.items);
  applyOverrides(itemIds, ITEM_OVERRIDES);
  const itemNames = namesBy(t.item_names, 'item_id');
  const itemDescs = latestText(t.item_flavor_text, 'item_id');

  const via = (ids: Map<string, string>, values: Map<string, string>) => (id: string) => {
    const key = ids.get(id);
    return key ? values.get(key) : undefined;
  };

  return {
    speciesName: (num) => speciesNames.get(String(num)),
    genus: (num) => genera.get(String(num)),
    formName: (sid, num) => {
      const ident = FORM_OVERRIDES[sid] ? toId(FORM_OVERRIDES[sid]) : sid;
      const fid = formIds.get(ident);
      if (!fid) return undefined;
      const full = formNames.get(fid);
      if (full) return full;
      const label = formLabels.get(fid);
      const base = num !== undefined ? speciesNames.get(String(num)) : undefined;
      return label && base ? `${base} (${label})` : undefined;
    },
    moveName: via(moveIds, moveNames),
    moveDesc: via(moveIds, moveDescs),
    abilityName: via(abilityIds, abilityNames),
    abilityDesc: via(abilityIds, abilityDescs),
    itemName: via(itemIds, itemNames),
    itemDesc: via(itemIds, itemDescs),
    heightm: (sid, num) => heightByIdent.get(sid) ?? heightBySpecies.get(String(num)),
  };
}
