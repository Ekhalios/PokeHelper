import { normalizeSearch } from './text';
import type { GameData } from './types';

export type SearchKind = 'pokemon' | 'move' | 'ability';
export interface SearchEntry { kind: SearchKind; id: string; label: string; keys: string[]; boost: number; }
export interface SearchResult { kind: SearchKind; id: string; label: string; score: number; }

const KIND_ORDER: Record<SearchKind, number> = { pokemon: 0, move: 1, ability: 2 };

export function buildIndex(data: GameData): SearchEntry[] {
  const entry = (kind: SearchKind, id: string, label: string, nameEn: string, boost: number): SearchEntry =>
    ({ kind, id, label, keys: [...new Set([normalizeSearch(label), normalizeSearch(nameEn)])], boost });
  return [
    ...Object.values(data.pokemon).map((p) => entry('pokemon', p.id, p.name, p.nameEn, p.inRandbats ? 1 : 0)),
    ...Object.values(data.moves).map((m) => entry('move', m.id, m.name, m.nameEn, 0)),
    ...Object.values(data.abilities).map((a) => entry('ability', a.id, a.name, a.nameEn, 0)),
  ];
}

export function levenshtein(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

function maxTypos(len: number): number {
  return len < 4 ? 0 : len <= 6 ? 1 : 2;
}

function scoreKey(q: string, key: string): number | null {
  if (key.startsWith(q)) return 0;
  if (key.includes(q)) return 1;
  const allowed = maxTypos(q.length);
  if (!allowed) return null;
  const d = Math.min(levenshtein(q, key.slice(0, q.length)), levenshtein(q, key));
  return d <= allowed ? 2 + d : null;
}

export function search(index: SearchEntry[], query: string, limit = 10): SearchResult[] {
  const q = normalizeSearch(query);
  if (!q) return [];
  const scored: (SearchResult & { boost: number })[] = [];
  for (const e of index) {
    let best: number | null = null;
    for (const k of e.keys) {
      const s = scoreKey(q, k);
      if (s !== null && (best === null || s < best)) best = s;
    }
    if (best !== null) scored.push({ kind: e.kind, id: e.id, label: e.label, score: best, boost: e.boost });
  }
  scored.sort((a, b) =>
    a.score - b.score || KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || b.boost - a.boost
    || a.label.length - b.label.length || a.label.localeCompare(b.label, 'fr'));
  return scored.slice(0, limit).map(({ boost: _boost, ...r }) => r);
}
