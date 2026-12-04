import type { BattleField, Screens } from './matchupState';

const WEATHER_FR: Record<string, string> = {
  Sun: 'Soleil', Rain: 'Pluie', Sand: 'Tempête de sable', Snow: 'Neige', Hail: 'Grêle',
  'Harsh Sunshine': 'Soleil intense', 'Heavy Rain': 'Pluie battante', 'Strong Winds': 'Vents forts',
};
const TERRAIN_FR: Record<string, string> = {
  Electric: 'Champ Électrifié', Grassy: 'Champ Herbu', Misty: 'Champ Brumeux', Psychic: 'Champ Psychique',
};

export interface FieldChip { label: string; kind: 'weather' | 'terrain' | 'screen'; side?: 'me' | 'them'; }

function screenChips(s: Screens, side: 'me' | 'them'): FieldChip[] {
  const out: FieldChip[] = [];
  if (s.reflect) out.push({ label: 'Protection', kind: 'screen', side });
  if (s.lightscreen) out.push({ label: 'Mur Lumière', kind: 'screen', side });
  if (s.auroraveil) out.push({ label: 'Voile Aurore', kind: 'screen', side });
  return out;
}

/** Conditions actives à afficher (toutes prises en compte dans les dégâts). */
export function fieldChips(field: BattleField | undefined): FieldChip[] {
  if (!field) return [];
  const out: FieldChip[] = [];
  if (field.weather) out.push({ label: WEATHER_FR[field.weather] ?? field.weather, kind: 'weather' });
  if (field.terrain) out.push({ label: TERRAIN_FR[field.terrain] ?? field.terrain, kind: 'terrain' });
  return [...out, ...screenChips(field.meScreens, 'me'), ...screenChips(field.themScreens, 'them')];
}
