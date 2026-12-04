import { TYPE_INFO } from './typeInfo';
import type { TeraType } from './types';

export const NEUTRAL_COLOR = '#5b6cff';

/** Deux couleurs d'accent à partir des types (la 2e reprend la 1re pour un mono-type). */
export function typeColors(types: TeraType[]): [string, string] {
  const c1 = types[0] ? TYPE_INFO[types[0]].color : NEUTRAL_COLOR;
  const c2 = types[1] ? TYPE_INFO[types[1]].color : c1;
  return [c1, c2];
}

/** Sprite pixelisé (gen5) à afficher sans lissage. */
export function isPixelSprite(url: string): boolean {
  return url.includes('/gen5');
}
