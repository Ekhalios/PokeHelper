import type { MoveCategory, StatKey, TeraType, TypeId } from './types';

export const TYPES: TypeId[] = [
  'Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice', 'Fighting', 'Poison', 'Ground',
  'Flying', 'Psychic', 'Bug', 'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy',
];
export const TERA_TYPES: TeraType[] = [...TYPES, 'Stellar'];

export const TYPE_INFO: Record<TeraType, { name: string; color: string }> = {
  Normal: { name: 'Normal', color: '#A8A77A' },
  Fire: { name: 'Feu', color: '#EE8130' },
  Water: { name: 'Eau', color: '#6390F0' },
  Electric: { name: 'Électrik', color: '#D9B01E' },
  Grass: { name: 'Plante', color: '#6DB544' },
  Ice: { name: 'Glace', color: '#5FB8B4' },
  Fighting: { name: 'Combat', color: '#C22E28' },
  Poison: { name: 'Poison', color: '#A33EA1' },
  Ground: { name: 'Sol', color: '#C9A445' },
  Flying: { name: 'Vol', color: '#8D74E0' },
  Psychic: { name: 'Psy', color: '#F95587' },
  Bug: { name: 'Insecte', color: '#93A517' },
  Rock: { name: 'Roche', color: '#B6A136' },
  Ghost: { name: 'Spectre', color: '#735797' },
  Dragon: { name: 'Dragon', color: '#6F35FC' },
  Dark: { name: 'Ténèbres', color: '#705746' },
  Steel: { name: 'Acier', color: '#8E8EAA' },
  Fairy: { name: 'Fée', color: '#D685AD' },
  Stellar: { name: 'Stellaire', color: '#40B5A5' },
};

export const STAT_KEYS: StatKey[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
export const STAT_LABELS: Record<StatKey, string> = {
  hp: 'PV', atk: 'Attaque', def: 'Défense', spa: 'Atq. Spé', spd: 'Déf. Spé', spe: 'Vitesse',
};
export const CATEGORY_FR: Record<MoveCategory, string> = {
  Physical: 'Physique', Special: 'Spéciale', Status: 'Statut',
};

export const STAT_SHORT: Record<StatKey, string> = {
  hp: 'PV', atk: 'Atq', def: 'Déf', spa: 'AtqS', spd: 'DéfS', spe: 'Vit',
};
