import type { TeraType } from './types';

/**
 * Icônes de types (SVG blancs) — github.com/duiker101/pokemon-type-svg-icons,
 * « for any use ». Pas d'icône pour Stellaire.
 */
const icons = import.meta.glob('../assets/types/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export function typeIcon(type: TeraType): string | undefined {
  return icons[`../assets/types/${type.toLowerCase()}.svg`];
}
