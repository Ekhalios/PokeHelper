import { CATEGORY_FR } from '../lib/typeInfo';
import type { MoveCategory } from '../lib/types';

/** Pictogramme de catégorie : éclat (physique), ondes (spéciale), demi-lune (statut). */
export function CategoryIcon({ category }: { category: MoveCategory }) {
  return (
    <span className={`cat-icon cat-${category}`} title={CATEGORY_FR[category]} aria-label={CATEGORY_FR[category]} role="img">
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
        {category === 'Physical' && <path d="M8 0l1.9 5.1L15 3.4l-3.4 4.4L16 10l-5.4.6L11 16l-3-4.4L5 16l.4-5.4L0 10l4.4-2.2L1 3.4l5.1 1.7z" fill="currentColor" />}
        {category === 'Special' && (
          <g fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="8" cy="8" r="2.4" fill="currentColor" />
            <circle cx="8" cy="8" r="5" />
            <circle cx="8" cy="8" r="7.1" opacity=".5" />
          </g>
        )}
        {category === 'Status' && (
          <g>
            <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="M8 1.5a6.5 6.5 0 0 1 0 13z" fill="currentColor" />
          </g>
        )}
      </svg>
    </span>
  );
}
