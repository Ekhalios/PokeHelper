import type { GameData, Learnsets } from '../lib/types';

const FILES = ['pokemon', 'moves', 'abilities', 'items', 'randbats'] as const;

async function getJson<T>(url: string, label: string, fetchFn: typeof fetch): Promise<T> {
  const res = await fetchFn(url);
  if (!res.ok) throw new Error(`${label} : HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export async function loadGameData(base: string = import.meta.env.BASE_URL, fetchFn: typeof fetch = fetch): Promise<GameData> {
  const parts = await Promise.all(FILES.map((f) => getJson<unknown>(`${base}data/${f}.json`, `${f}.json`, fetchFn)));
  return Object.fromEntries(FILES.map((f, i) => [f, parts[i]])) as unknown as GameData;
}

let learnsetsPromise: Promise<Learnsets> | null = null;

export function loadLearnsets(base: string = import.meta.env.BASE_URL, fetchFn: typeof fetch = fetch): Promise<Learnsets> {
  learnsetsPromise ??= getJson<Learnsets>(`${base}data/learnsets.json`, 'learnsets.json', fetchFn).catch((e) => {
    learnsetsPromise = null;
    throw e;
  });
  return learnsetsPromise;
}
