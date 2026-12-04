import type { GameData, MoveCategory, MoveEntry, PokemonEntry, Stats, TypeId } from '../lib/types';

const stats = (hp: number, atk: number, def: number, spa: number, spd: number, spe: number): Stats =>
  ({ hp, atk, def, spa, spd, spe });

function mon(p: Partial<PokemonEntry> & Pick<PokemonEntry, 'id' | 'num' | 'name' | 'nameEn' | 'types' | 'baseStats'>): PokemonEntry {
  return {
    abilities: [], hiddenAbility: null, heightm: 1, weightkg: 10, genus: 'Pokémon Test', gen: 4,
    prevo: null, evos: [], evoLabel: null, formes: [p.id], sprite: '', spriteBack: '', spriteStatic: '', inRandbats: false, estimatedMoves: [],
    ...p,
  };
}

function move(
  id: string, name: string, nameEn: string, type: TypeId, category: MoveCategory, power: number,
  extra: Partial<MoveEntry> = {},
): MoveEntry {
  return { id, name, nameEn, type, category, power, accuracy: 100, pp: 10, priority: 0, tags: [], effects: [], description: '', ...extra };
}

export const fixture: GameData = {
  pokemon: {
    gible: mon({ id: 'gible', num: 443, name: 'Griknot', nameEn: 'Gible', types: ['Dragon', 'Ground'], baseStats: stats(58, 70, 45, 40, 45, 42), abilities: ['sandveil'], hiddenAbility: 'roughskin', evos: ['gabite'], estimatedMoves: ['earthquake', 'outrage'] }),
    gabite: mon({ id: 'gabite', num: 444, name: 'Carmache', nameEn: 'Gabite', types: ['Dragon', 'Ground'], baseStats: stats(68, 90, 65, 50, 55, 82), abilities: ['sandveil'], hiddenAbility: 'roughskin', prevo: 'gible', evos: ['garchomp'], evoLabel: 'N.24' }),
    garchomp: mon({ id: 'garchomp', num: 445, name: 'Carchacrok', nameEn: 'Garchomp', types: ['Dragon', 'Ground'], baseStats: stats(108, 130, 95, 80, 85, 102), abilities: ['sandveil'], hiddenAbility: 'roughskin', prevo: 'gabite', evoLabel: 'N.48', inRandbats: true, heightm: 1.9, weightkg: 95, genus: 'Pokémon Supersonic' }),
    corviknight: mon({ id: 'corviknight', num: 823, name: 'Corvaillus', nameEn: 'Corviknight', types: ['Flying', 'Steel'], baseStats: stats(98, 87, 105, 53, 85, 67), abilities: ['pressure', 'unnerve'], hiddenAbility: 'mirrorarmor', inRandbats: true, gen: 8 }),
    bronzong: mon({ id: 'bronzong', num: 437, name: 'Archéodong', nameEn: 'Bronzong', types: ['Steel', 'Psychic'], baseStats: stats(67, 89, 116, 79, 116, 33), abilities: ['levitate', 'heatproof'], hiddenAbility: 'heavymetal', inRandbats: true }),
  },
  moves: {
    earthquake: move('earthquake', 'Séisme', 'Earthquake', 'Ground', 'Physical', 100),
    firefang: move('firefang', 'Crocs Feu', 'Fire Fang', 'Fire', 'Physical', 65, { accuracy: 95, tags: ['Contact', 'Morsure'], effects: ['10 % de chance de brûler la cible'], description: 'Morsure enflammée.' }),
    outrage: move('outrage', 'Colère', 'Outrage', 'Dragon', 'Physical', 120),
    stoneedge: move('stoneedge', 'Lame de Roc', 'Stone Edge', 'Rock', 'Physical', 100, { accuracy: 80 }),
    swordsdance: move('swordsdance', 'Danse-Lames', 'Swords Dance', 'Normal', 'Status', 0, { accuracy: null }),
    bravebird: move('bravebird', 'Rapace', 'Brave Bird', 'Flying', 'Physical', 120),
    bodypress: move('bodypress', 'Big Splash', 'Body Press', 'Fighting', 'Physical', 80),
    ironhead: move('ironhead', 'Tête de Fer', 'Iron Head', 'Steel', 'Physical', 80),
    uturn: move('uturn', 'Demi-Tour', 'U-turn', 'Bug', 'Physical', 70),
    bulkup: move('bulkup', 'Gonflette', 'Bulk Up', 'Fighting', 'Status', 0, { accuracy: null }),
    roost: move('roost', 'Atterrissage', 'Roost', 'Flying', 'Status', 0, { accuracy: null }),
    icebeam: move('icebeam', 'Laser Glace', 'Ice Beam', 'Ice', 'Special', 90),
    quickattack: move('quickattack', 'Vive-Attaque', 'Quick Attack', 'Normal', 'Physical', 40, { priority: 1 }),
    pound: move('pound', "Écras'Face", 'Pound', 'Normal', 'Physical', 40),
  },
  abilities: {
    sandveil: { id: 'sandveil', name: 'Voile Sable', nameEn: 'Sand Veil', description: "Augmente l'esquive dans une tempête de sable." },
    roughskin: { id: 'roughskin', name: 'Peau Dure', nameEn: 'Rough Skin', description: "Blesse l'attaquant qui utilise une attaque directe." },
    pressure: { id: 'pressure', name: 'Pression', nameEn: 'Pressure', description: 'Les attaques adverses consomment plus de PP.' },
    unnerve: { id: 'unnerve', name: 'Tension', nameEn: 'Unnerve', description: "L'ennemi ne peut pas manger de Baie." },
    mirrorarmor: { id: 'mirrorarmor', name: 'Miroir-Armure', nameEn: 'Mirror Armor', description: 'Renvoie les baisses de stats.' },
    levitate: { id: 'levitate', name: 'Lévitation', nameEn: 'Levitate', description: 'Le Pokémon flotte.' },
    heatproof: { id: 'heatproof', name: 'Ignifu', nameEn: 'Heatproof', description: 'Réduit les dégâts Feu.' },
    heavymetal: { id: 'heavymetal', name: 'Heavy Metal', nameEn: 'Heavy Metal', description: 'Double le poids.' },
  },
  items: {
    lifeorb: { id: 'lifeorb', name: 'Orbe Vie', nameEn: 'Life Orb', description: 'Augmente la puissance des attaques.' },
    choicescarf: { id: 'choicescarf', name: 'Mouchoir Choix', nameEn: 'Choice Scarf', description: 'Augmente la Vitesse.' },
    leftovers: { id: 'leftovers', name: 'Restes', nameEn: 'Leftovers', description: 'Restaure des PV à chaque tour.' },
    loadeddice: { id: 'loadeddice', name: 'Dé Pipé', nameEn: 'Loaded Dice', description: 'Plus de coups pour les attaques multiples.' },
  },
  randbats: {
    garchomp: {
      level: 74,
      roles: [
        { name: 'Nettoyeur à boost', moves: ['earthquake', 'firefang', 'stoneedge', 'swordsdance'], abilities: ['roughskin'], items: ['loadeddice'], teraTypes: ['Fire', 'Steel'] },
        { name: 'Support rapide', moves: ['earthquake', 'outrage'], abilities: ['roughskin'], items: ['lifeorb'], teraTypes: ['Steel'] },
      ],
    },
    corviknight: {
      level: 84,
      roles: [{ name: 'Support résistant', moves: ['bravebird', 'bodypress', 'bulkup', 'ironhead', 'roost', 'uturn'], abilities: ['pressure', 'mirrorarmor'], items: ['leftovers'], teraTypes: ['Dragon'] }],
    },
    bronzong: {
      level: 88,
      roles: [{ name: 'Support résistant', moves: ['ironhead', 'earthquake', 'quickattack'], abilities: ['levitate', 'heatproof'], items: ['choicescarf', 'leftovers'], teraTypes: ['Water'] }],
    },
  },
};
