# PokeHelper Web : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remplacer le build Unity de PokeHelper par un site web statique, entièrement en français, pour Showdown gén. 9 Random Battle. Il doit offrir un écran Matchup (moi à gauche, adversaire à droite), une recherche rapide, une fiche Pokémon et des infobulles détaillées.

**Architecture:** Un script Node (`scripts/build-data/`) télécharge les données Showdown (`@pkmn/dex`), les sets Random Battle et les CSV PokéAPI. Il les fusionne en JSON français dans `public/data/`. Le site Vite + React charge ces JSON au démarrage. Toute la logique (types, stats, sets, recherche, matchup) vit dans `src/lib/` en fonctions pures testées.

**Tech Stack:** Node ≥ 22, Vite, React 19, TypeScript, Vitest, @testing-library/react, jsdom, tsx, @pkmn/dex, @pkmn/img, GitHub Actions + GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-04-pokehelper-web-design.md`

## Global Constraints

- Tout texte visible est **en français**. Les noms anglais ne servent qu'à la recherche.
- Format unique : `gen9randombattle`. Source des sets : `https://pkmn.github.io/randbats/data/gen9randombattle.json`.
- Les stats Random Battle sont calculées avec **IV 31, EV 84** et une nature neutre, en appliquant les `evs`/`ivs` du set s'ils sont présents.
- Disposition : **colonne de gauche = moi, colonne de droite = adversaire**, partout.
- Thème sombre : fond `#16181f`, cartes `#20232d`, bordures `#2d3140`, texte `#e8e9ee`, texte secondaire `#8b90a3`.
- `base` Vite : `/PokeHelper/` (GitHub Pages `https://ekhalios.github.io/PokeHelper/`).
- Données générées dans `public/data/` (ignoré par git). Le build échoue si un élément de Random Battle n'a pas de nom FR.
- Identifiants internes : identifiants Showdown (`garchomp`, `firefang`) et types en anglais (`'Fire'`). Seul l'affichage est en français.
- Clé localStorage : `pokehelper:matchup:v1`.
- Travail sur la branche `refonte-web`. Le push final vers `main` sur `Ekhalios/PokeHelper` est **autorisé par l'utilisateur** une fois tout vérifié.

## Structure des fichiers

```
index.html                         Point d'entrée Vite
package.json / tsconfig.json / vite.config.ts / .gitignore
.github/workflows/deploy.yml       Build + tests + Pages (push main, lundi, manuel)
scripts/build-data/
  csv.ts            Parseur CSV (RFC 4180)
  french.ts         Tables PokéAPI → accès aux noms/descriptions FR
  moveEffects.ts    Effets FR générés + étiquettes d'une attaque
  assemble.ts       Fusion Showdown + Random Battle + FR → GameData, learnsets, rapport
  index.ts          Téléchargement, assemblage, écriture de public/data/*.json
  *.test.ts
src/
  main.tsx, App.tsx, styles.css
  lib/
    types.ts        Types des données (GameData…)
    text.ts         toId, normalizeSearch
    typeInfo.ts     Types (noms FR, couleurs), libellés de stats et catégories
    format.ts       formatMult
    typeChart.ts    Table des types gén. 9
    abilityEffects.ts  Talents qui modifient les types (+ textes FR)
    defense.ts      hitMultiplier, defenseSummary, defensiveTypes
    stats.ts        calcStats
    speed.ts        compareSpeed
    sets.ts         getSetInfo
    search.ts       buildIndex, search
    evolution.ts    evolutionStages
    matchupState.ts Reducer + persistance de l'état
    matchup.ts      computeMatchup
  data/loadData.ts  Chargement des JSON
  hooks/useMatchupState.ts
  components/
    TypeBadge.tsx, Tooltip.tsx, SearchPalette.tsx, PokemonCard.tsx,
    SpeedBanner.tsx, MoveList.tsx, DefenseSummary.tsx, MatchupScreen.tsx, PokemonPanel.tsx
  test/fixture.ts   Petit jeu de données de test
```

---

### Task 1: Squelette du projet

Supprime le build Unity et met en place Vite + React + TS + Vitest. À la fin de la tâche, une page « PokeHelper » s'affiche et `npm test` passe.

**Files:**
- Delete: `Build/`, `StreamingAssets/`, `TemplateData/`, `index.html` (Unity), `.nojekyll`
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `src/smoke.test.ts`

**Interfaces:**
- Produces: les scripts npm `data`, `dev`, `build`, `test`, `preview`, utilisés par toutes les tâches suivantes.

- [ ] **Step 1: Supprimer le build Unity**

```bash
git rm -r -q Build StreamingAssets TemplateData index.html .nojekyll
```

- [ ] **Step 2: Créer `package.json`**

```json
{
  "name": "pokehelper",
  "private": true,
  "version": "2.0.0",
  "type": "module",
  "scripts": {
    "data": "tsx scripts/build-data/index.ts",
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "test": "vitest run",
    "preview": "vite preview"
  }
}
```

- [ ] **Step 3: Installer les dépendances**

```bash
npm install react react-dom
npm install -D typescript vite @vitejs/plugin-react vitest jsdom @testing-library/react @types/react @types/react-dom @types/node tsx @pkmn/dex @pkmn/img
```

Expected : installation sans erreur, et `package.json` contient `dependencies` et `devDependencies`.

- [ ] **Step 4: Créer `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "allowImportingTsExtensions": false,
    "types": ["vite/client", "node"]
  },
  "include": ["src", "scripts", "vite.config.ts"]
}
```

- [ ] **Step 5: Créer `vite.config.ts`**

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/PokeHelper/',
  plugins: [react()],
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    testTimeout: 60000,
  },
});
```

- [ ] **Step 6: Créer `.gitignore`**

```
node_modules/
dist/
public/data/
.cache/
.superpowers/
```

- [ ] **Step 7: Créer `index.html`**

```html
<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>PokeHelper</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 8: Créer `src/main.tsx`, un `src/App.tsx` provisoire et `src/styles.css`**

`src/main.tsx` :
```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

`src/App.tsx` (remplacé à la Task 10) :
```tsx
export default function App() {
  return <div className="fullscreen">PokeHelper</div>;
}
```

`src/styles.css` (feuille complète, utilisée par toutes les tâches UI) :
```css
:root {
  --bg: #16181f; --card: #20232d; --card2: #1b1e27; --border: #2d3140; --border2: #3a3f52;
  --text: #e8e9ee; --muted: #8b90a3; --accent: #6f35fc;
  --good: #7ee2a0; --good-bg: #1f3b2a; --great-bg: #174a2c; --bad: #f09a9a; --bad-bg: #3b2326;
  --gold: #ffd34d; --gold-bg: #2f2a14;
  font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; font-size: 14px; line-height: 1.45;
  color: var(--text); background: var(--bg); color-scheme: dark;
}
* { box-sizing: border-box; }
body { margin: 0; min-width: 680px; }
button { font: inherit; color: inherit; cursor: pointer; }
.muted { color: var(--muted); }
.fullscreen { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; }
.app { max-width: 1100px; margin: 0 auto; padding: 12px 16px 40px; }
.topbar { display: flex; gap: 10px; align-items: center; margin-bottom: 12px; }
.logo { font-weight: 800; letter-spacing: .5px; }
.btn { background: var(--card); border: 1px solid var(--border2); border-radius: 8px; padding: 6px 10px; }
.btn:hover { border-color: var(--accent); }
.link { background: none; border: 0; color: var(--muted); text-decoration: underline; padding: 0; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px; }
.card { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 10px 12px; min-width: 0; }
.lbl { display: block; font-size: 10.5px; letter-spacing: .6px; text-transform: uppercase; color: var(--muted); margin: 8px 0 3px; }
.lbl:first-child { margin-top: 0; }
.type-badge { display: inline-block; padding: 1px 8px; border-radius: 10px; font-size: 11.5px; font-weight: 700; color: #fff; margin: 1px; border: 0; text-shadow: 0 1px 1px rgba(0,0,0,.35); }
.type-badge.dim { opacity: .35; }
.chip { display: inline-block; background: #2a2e3b; border: 1px solid transparent; border-radius: 6px; padding: 1px 7px; margin: 1px; font-size: 12.5px; }
.chip.active { border-color: var(--accent); background: #2d2650; }
button.chip:hover { border-color: var(--border2); }
/* recherche */
.search { position: relative; flex: 1; }
.search input { width: 100%; background: var(--card); border: 1px solid var(--border2); border-radius: 8px; padding: 8px 10px; color: var(--text); font: inherit; }
.search input:focus { outline: none; border-color: var(--accent); }
.results { position: absolute; z-index: 20; left: 0; right: 0; top: calc(100% + 4px); background: var(--card); border: 1px solid var(--border); border-radius: 8px; padding: 4px; margin: 0; list-style: none; box-shadow: 0 10px 30px rgba(0,0,0,.5); }
.results li { padding: 5px 8px; border-radius: 6px; display: flex; justify-content: space-between; align-items: center; cursor: pointer; }
.results li.sel { background: #2d3150; }
.results .kind { font-size: 11px; color: var(--muted); }
.kbd { border: 1px solid var(--border2); border-radius: 4px; padding: 0 5px; font-size: 11px; color: var(--muted); }
/* carte pokémon */
.pk { display: flex; gap: 10px; align-items: center; }
.sprite { width: 64px; height: 64px; image-rendering: pixelated; flex: none; background: #2d3140; border-radius: 50%; }
.pk-name { font-size: 17px; font-weight: 700; background: none; border: 0; padding: 0; }
.pk-name:hover { text-decoration: underline; }
.pk-level { color: var(--muted); font-size: 12px; margin-left: 4px; }
.card-head { display: flex; justify-content: space-between; align-items: center; }
.tera select { background: var(--card2); color: var(--text); border: 1px dashed var(--border2); border-radius: 6px; padding: 1px 4px; font: inherit; font-size: 12px; }
.statline { color: var(--muted); }
.statline b { color: var(--text); }
.warn { color: var(--gold); }
/* vitesse */
.speed { margin-top: 10px; padding: 7px 10px; border-radius: 8px; background: var(--gold-bg); color: var(--gold); font-weight: 600; text-align: center; }
.speed small { display: block; font-weight: 400; opacity: .85; }
/* attaques */
.moves { list-style: none; margin: 0; padding: 0; }
.move-line { display: grid; grid-template-columns: 1fr 70px 42px 50px; gap: 6px; align-items: center; padding: 3px 8px; border-radius: 6px; margin: 2px 0; background: #262a36; }
.move-line.pinnable { cursor: pointer; }
.move-line.pinned { outline: 1px solid var(--accent); }
.move-line .mult { text-align: right; font-weight: 700; }
.move-line.m-high { background: var(--good-bg); color: var(--good); }
.move-line.m-x4 { background: var(--great-bg); color: #8ff0b3; }
.move-line.m-low { background: var(--bad-bg); color: var(--bad); }
.move-line.m0 { color: #5f6475; text-decoration: line-through; }
.cat { font-size: 10.5px; padding: 0 5px; border-radius: 4px; text-align: center; }
.cat-Physical { background: #5b2b1f; color: #ffb199; }
.cat-Special { background: #1f3657; color: #9cc4ff; }
.cat-Status { background: #33364a; color: #c9ccd8; }
.note { color: var(--muted); font-size: 12px; margin-top: 6px; }
/* défense */
.def-row { margin: 3px 0; }
.def-row > span:first-child { color: var(--muted); display: inline-block; width: 78px; }
/* infobulles */
.info { position: relative; cursor: help; border-bottom: 1px dotted var(--muted); }
.tip { position: absolute; z-index: 30; left: 0; top: calc(100% + 6px); width: 320px; cursor: default; }
.info-card { background: #262a36; border: 1px solid var(--border2); border-radius: 8px; padding: 9px 10px; box-shadow: 0 8px 24px rgba(0,0,0,.55); font-size: 12.5px; color: var(--text); text-decoration: none; font-weight: 400; text-align: left; }
.info-title { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.info-title b { font-size: 14px; }
.kv { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; margin: 6px 0; text-align: center; }
.kv div { background: var(--card2); border-radius: 5px; padding: 2px; }
.kv small { display: block; color: var(--muted); font-size: 10px; }
.tag { display: inline-block; font-size: 10.5px; background: #3b2f6b; border-radius: 4px; padding: 0 6px; margin: 1px; }
.fx { margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--border2); }
.pinned-tip { position: fixed; right: 16px; bottom: 16px; width: 340px; z-index: 40; }
.pinned-tip .close { position: absolute; top: 4px; right: 8px; background: none; border: 0; color: var(--muted); }
/* panneau fiche */
.panel { position: fixed; top: 0; right: 0; bottom: 0; width: min(520px, 92vw); background: var(--card2); border-left: 3px solid var(--accent); padding: 14px 16px; overflow-y: auto; z-index: 35; box-shadow: -10px 0 30px rgba(0,0,0,.5); }
.panel-head { display: flex; gap: 12px; align-items: center; }
.panel-head .sprite { width: 80px; height: 80px; }
.panel .close { position: absolute; top: 8px; right: 12px; background: none; border: 0; color: var(--muted); font-size: 18px; }
.tabs { display: flex; gap: 4px; margin: 12px 0 6px; border-bottom: 1px solid var(--border); }
.tabs button { background: none; border: 0; border-bottom: 2px solid transparent; padding: 4px 10px; color: var(--muted); }
.tabs button.on { color: var(--text); border-bottom-color: var(--accent); font-weight: 600; }
.stat-row { display: grid; grid-template-columns: 70px 34px 1fr; gap: 6px; align-items: center; margin: 2px 0; }
.stat-bar { height: 8px; border-radius: 4px; }
.ability-box { background: var(--card); border-radius: 6px; padding: 5px 8px; margin: 3px 0; }
.evo { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.role { background: var(--card); border-radius: 6px; padding: 6px 8px; margin: 4px 0; }
.filters { display: flex; gap: 6px; margin-bottom: 6px; }
.filters select { background: var(--card); color: var(--text); border: 1px solid var(--border2); border-radius: 6px; font: inherit; font-size: 12.5px; }
```

- [ ] **Step 9: Écrire un test de fumée `src/smoke.test.ts`**

```ts
import { expect, it } from 'vitest';

it('vitest fonctionne', () => {
  expect(1 + 1).toBe(2);
});
```

- [ ] **Step 10: Vérifier**

Run: `npm test`
Expected: `1 passed`.

Run: `npm run build`
Expected: build terminé et `dist/index.html` créé.

- [ ] **Step 11: Commit**

```bash
git add -A
git commit -m "chore: remplace le build Unity par un squelette Vite + React + TS"
```

---

### Task 2: Types, textes et table des types

**Files:**
- Create: `src/lib/types.ts`, `src/lib/text.ts`, `src/lib/typeInfo.ts`, `src/lib/format.ts`, `src/lib/typeChart.ts`
- Test: `src/lib/text.test.ts`, `src/lib/format.test.ts`, `src/lib/typeChart.test.ts`
- Delete: `src/smoke.test.ts`

**Interfaces:**
- Produces:
  - `types.ts` : `TypeId`, `TeraType`, `StatKey`, `Stats`, `MoveCategory`, `PokemonEntry`, `MoveEntry`, `AbilityEntry`, `ItemEntry`, `RandbatsRole`, `RandbatsEntry`, `GameData`, `Learnsets`
  - `text.ts` : `toId(s: string): string`, `normalizeSearch(s: string): string`
  - `typeInfo.ts` : `TYPES: TypeId[]`, `TERA_TYPES: TeraType[]`, `TYPE_INFO: Record<TeraType, {name: string; color: string}>`, `STAT_KEYS: StatKey[]`, `STAT_LABELS: Record<StatKey, string>`, `CATEGORY_FR: Record<MoveCategory, string>`
  - `format.ts` : `formatMult(m: number): string`
  - `typeChart.ts` : `typeEffectiveness(attack: TypeId, defend: TypeId): number`, `effectiveness(attack: TypeId, defTypes: TypeId[]): number`

- [ ] **Step 1: Créer `src/lib/types.ts`** (types seuls, sans test)

```ts
export type TypeId =
  | 'Normal' | 'Fire' | 'Water' | 'Electric' | 'Grass' | 'Ice' | 'Fighting' | 'Poison' | 'Ground'
  | 'Flying' | 'Psychic' | 'Bug' | 'Rock' | 'Ghost' | 'Dragon' | 'Dark' | 'Steel' | 'Fairy';
export type TeraType = TypeId | 'Stellar';
export type StatKey = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';
export type Stats = Record<StatKey, number>;
export type MoveCategory = 'Physical' | 'Special' | 'Status';

export interface PokemonEntry {
  id: string;
  num: number;
  name: string;            // FR
  nameEn: string;          // recherche uniquement
  types: TypeId[];
  baseStats: Stats;
  abilities: string[];     // ids des talents normaux
  hiddenAbility: string | null;
  heightm: number;
  weightkg: number;
  genus: string;           // ex. « Pokémon Supersonic »
  gen: number;
  prevo: string | null;
  evos: string[];
  evoLabel: string | null; // condition FR pour évoluer depuis prevo, ex. « N.48 »
  formes: string[];        // ids des formes liées, forme de base en premier
  sprite: string;          // URL
  inRandbats: boolean;
  estimatedMoves: string[]; // attaques STAB offensives, seulement hors Random Battle
}

export interface MoveEntry {
  id: string;
  name: string;
  nameEn: string;
  type: TypeId;
  category: MoveCategory;
  power: number;           // 0 si pas de puissance fixe
  accuracy: number | null; // null = ne rate jamais
  pp: number;
  priority: number;
  tags: string[];          // FR : Contact, Morsure…
  effects: string[];       // FR générés
  description: string;     // texte officiel FR
}

export interface AbilityEntry { id: string; name: string; nameEn: string; description: string; }
export interface ItemEntry { id: string; name: string; nameEn: string; description: string; }

export interface RandbatsRole {
  name: string;            // FR
  moves: string[];
  abilities: string[];
  items: string[];
  teraTypes: TeraType[];
  evs?: Partial<Stats>;
  ivs?: Partial<Stats>;
}
export interface RandbatsEntry { level: number; roles: RandbatsRole[]; }

export interface GameData {
  pokemon: Record<string, PokemonEntry>;
  moves: Record<string, MoveEntry>;
  abilities: Record<string, AbilityEntry>;
  items: Record<string, ItemEntry>;
  randbats: Record<string, RandbatsEntry>;
}

export type Learnsets = Record<string, string[]>;
```

- [ ] **Step 2: Écrire les tests en échec**

`src/lib/text.test.ts` :
```ts
import { describe, expect, it } from 'vitest';
import { normalizeSearch, toId } from './text';

describe('toId', () => {
  it('garde seulement a-z0-9 en minuscules', () => {
    expect(toId('Fire Fang')).toBe('firefang');
    expect(toId('Farfetch’d')).toBe('farfetchd');
    expect(toId('Tauros-Paldea-Aqua')).toBe('taurospaldeaaqua');
  });
});

describe('normalizeSearch', () => {
  it('retire accents, ponctuation et majuscules', () => {
    expect(normalizeSearch("Écras'Face")).toBe('ecrasface');
    expect(normalizeSearch('  Électrik ')).toBe('electrik');
    expect(normalizeSearch('Méga-Carchacrok')).toBe('megacarchacrok');
  });
});
```

`src/lib/format.test.ts` :
```ts
import { expect, it } from 'vitest';
import { formatMult } from './format';

it('formate les multiplicateurs', () => {
  expect(formatMult(4)).toBe('×4');
  expect(formatMult(2)).toBe('×2');
  expect(formatMult(1)).toBe('×1');
  expect(formatMult(0.5)).toBe('×½');
  expect(formatMult(0.25)).toBe('×¼');
  expect(formatMult(0)).toBe('×0');
  expect(formatMult(0.75)).toBe('×0,75');
  expect(formatMult(1.25)).toBe('×1,25');
});
```

`src/lib/typeChart.test.ts` (compare à la table officielle de Showdown) :
```ts
import { describe, expect, it } from 'vitest';
import { Dex } from '@pkmn/dex';
import { effectiveness, typeEffectiveness } from './typeChart';
import { TYPES } from './typeInfo';

describe('typeChart', () => {
  it('correspond exactement à la table de Showdown gén. 9', () => {
    const gen = Dex.forGen(9);
    const code: Record<number, number> = { 0: 1, 1: 2, 2: 0.5, 3: 0 };
    for (const def of TYPES) {
      const taken = gen.types.get(def).damageTaken as Record<string, number>;
      for (const atk of TYPES) {
        expect(typeEffectiveness(atk, def), `${atk} → ${def}`).toBe(code[taken[atk]]);
      }
    }
  });

  it('multiplie sur deux types', () => {
    expect(effectiveness('Ice', ['Dragon', 'Ground'])).toBe(4);
    expect(effectiveness('Electric', ['Dragon', 'Ground'])).toBe(0);
    expect(effectiveness('Fire', ['Flying', 'Steel'])).toBe(2);
    expect(effectiveness('Grass', ['Flying', 'Steel'])).toBe(0.25);
  });
});
```

- [ ] **Step 3: Lancer les tests pour vérifier qu'ils échouent**

Run: `npm test`
Expected : FAIL, modules `./text`, `./format`, `./typeChart`, `./typeInfo` introuvables.

- [ ] **Step 4: Implémenter**

`src/lib/text.ts` :
```ts
export function toId(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function normalizeSearch(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}
```

`src/lib/typeInfo.ts` :
```ts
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
```

`src/lib/format.ts` :
```ts
export function formatMult(m: number): string {
  if (m === 0.5) return '×½';
  if (m === 0.25) return '×¼';
  return `×${String(m).replace('.', ',')}`;
}
```

`src/lib/typeChart.ts` :
```ts
import type { TypeId } from './types';

const CHART: Record<TypeId, { x2: TypeId[]; x05: TypeId[]; x0: TypeId[] }> = {
  Normal: { x2: [], x05: ['Rock', 'Steel'], x0: ['Ghost'] },
  Fire: { x2: ['Grass', 'Ice', 'Bug', 'Steel'], x05: ['Fire', 'Water', 'Rock', 'Dragon'], x0: [] },
  Water: { x2: ['Fire', 'Ground', 'Rock'], x05: ['Water', 'Grass', 'Dragon'], x0: [] },
  Electric: { x2: ['Water', 'Flying'], x05: ['Electric', 'Grass', 'Dragon'], x0: ['Ground'] },
  Grass: { x2: ['Water', 'Ground', 'Rock'], x05: ['Fire', 'Grass', 'Poison', 'Flying', 'Bug', 'Dragon', 'Steel'], x0: [] },
  Ice: { x2: ['Grass', 'Ground', 'Flying', 'Dragon'], x05: ['Fire', 'Water', 'Ice', 'Steel'], x0: [] },
  Fighting: { x2: ['Normal', 'Ice', 'Rock', 'Dark', 'Steel'], x05: ['Poison', 'Flying', 'Psychic', 'Bug', 'Fairy'], x0: ['Ghost'] },
  Poison: { x2: ['Grass', 'Fairy'], x05: ['Poison', 'Ground', 'Rock', 'Ghost'], x0: ['Steel'] },
  Ground: { x2: ['Fire', 'Electric', 'Poison', 'Rock', 'Steel'], x05: ['Grass', 'Bug'], x0: ['Flying'] },
  Flying: { x2: ['Grass', 'Fighting', 'Bug'], x05: ['Electric', 'Rock', 'Steel'], x0: [] },
  Psychic: { x2: ['Fighting', 'Poison'], x05: ['Psychic', 'Steel'], x0: ['Dark'] },
  Bug: { x2: ['Grass', 'Psychic', 'Dark'], x05: ['Fire', 'Fighting', 'Poison', 'Flying', 'Ghost', 'Steel', 'Fairy'], x0: [] },
  Rock: { x2: ['Fire', 'Ice', 'Flying', 'Bug'], x05: ['Fighting', 'Ground', 'Steel'], x0: [] },
  Ghost: { x2: ['Psychic', 'Ghost'], x05: ['Dark'], x0: ['Normal'] },
  Dragon: { x2: ['Dragon'], x05: ['Steel'], x0: ['Fairy'] },
  Dark: { x2: ['Psychic', 'Ghost'], x05: ['Fighting', 'Dark', 'Fairy'], x0: [] },
  Steel: { x2: ['Ice', 'Rock', 'Fairy'], x05: ['Fire', 'Water', 'Electric', 'Steel'], x0: [] },
  Fairy: { x2: ['Fighting', 'Dragon', 'Dark'], x05: ['Fire', 'Poison', 'Steel'], x0: [] },
};

export function typeEffectiveness(attack: TypeId, defend: TypeId): number {
  const c = CHART[attack];
  if (c.x0.includes(defend)) return 0;
  if (c.x2.includes(defend)) return 2;
  if (c.x05.includes(defend)) return 0.5;
  return 1;
}

export function effectiveness(attack: TypeId, defTypes: TypeId[]): number {
  return defTypes.reduce((m, t) => m * typeEffectiveness(attack, t), 1);
}
```

- [ ] **Step 5: Supprimer le test de fumée et lancer les tests**

```bash
git rm -q src/smoke.test.ts
```
Run: `npm test`
Expected : PASS (text, format, typeChart).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(lib): types de données, normalisation de texte et table des types"
```

---

### Task 3: Talents et calcul défensif

**Files:**
- Create: `src/lib/abilityEffects.ts`, `src/lib/defense.ts`
- Test: `src/lib/defense.test.ts`

**Interfaces:**
- Consumes: `typeEffectiveness` (Task 2), `TYPES`, `TypeId`, `TeraType`
- Produces:
  - `TYPE_ABILITY_TEXT: Record<string, string>`, `modifiesTypes(abilityId: string): boolean`
  - `interface MoveHit { moveId?: string | null; type: TypeId }`
  - `hitMultiplier(hit: MoveHit, defTypes: TypeId[], defAbility?: string | null, atkAbility?: string | null): number`
  - `interface DefenseSummary { weak: { type: TypeId; mult: number }[]; resist: { type: TypeId; mult: number }[]; immune: TypeId[] }`
  - `defenseSummary(defTypes: TypeId[], defAbility?: string | null): DefenseSummary`
  - `defensiveTypes(base: TypeId[], tera: TeraType | null): TypeId[]`

- [ ] **Step 1: Écrire le test en échec `src/lib/defense.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { defenseSummary, defensiveTypes, hitMultiplier } from './defense';
import { modifiesTypes } from './abilityEffects';

describe('hitMultiplier', () => {
  it('applique la table des types', () => {
    expect(hitMultiplier({ type: 'Ice' }, ['Dragon', 'Ground'])).toBe(4);
    expect(hitMultiplier({ type: 'Electric' }, ['Dragon', 'Ground'])).toBe(0);
  });
  it('gère les attaques spéciales', () => {
    expect(hitMultiplier({ moveId: 'freezedry', type: 'Ice' }, ['Water', 'Ground'])).toBe(4);
    expect(hitMultiplier({ moveId: 'flyingpress', type: 'Fighting' }, ['Normal', 'Grass'])).toBe(4);
    expect(hitMultiplier({ moveId: 'thousandarrows', type: 'Ground' }, ['Flying', 'Steel'])).toBe(2);
    expect(hitMultiplier({ moveId: 'thousandarrows', type: 'Ground' }, ['Steel'], 'levitate')).toBe(2);
  });
  it('applique les talents défensifs', () => {
    expect(hitMultiplier({ type: 'Ground' }, ['Steel', 'Psychic'])).toBe(2);
    expect(hitMultiplier({ type: 'Ground' }, ['Steel', 'Psychic'], 'levitate')).toBe(0);
    expect(hitMultiplier({ type: 'Fire' }, ['Steel', 'Psychic'], 'heatproof')).toBe(1);
    expect(hitMultiplier({ type: 'Water' }, ['Fire'], 'waterabsorb')).toBe(0);
    expect(hitMultiplier({ type: 'Fire' }, ['Grass'], 'dryskin')).toBe(2.5);
    expect(hitMultiplier({ type: 'Ice' }, ['Dragon', 'Ground'], 'filter')).toBe(3);
    expect(hitMultiplier({ type: 'Normal' }, ['Bug', 'Ghost'], 'wonderguard')).toBe(0);
    expect(hitMultiplier({ type: 'Fire' }, ['Bug', 'Ghost'], 'wonderguard')).toBe(2);
    expect(hitMultiplier({ type: 'Fighting' }, ['Normal'], 'terashell')).toBe(0.5);
    expect(hitMultiplier({ type: 'Ghost' }, ['Normal'], 'terashell')).toBe(0);
  });
  it('applique Querelleur côté attaquant', () => {
    expect(hitMultiplier({ type: 'Normal' }, ['Ghost'], null, 'scrappy')).toBe(1);
    expect(hitMultiplier({ type: 'Fighting' }, ['Ghost', 'Dark'], null, 'mindseye')).toBe(2);
  });
});

describe('defenseSummary', () => {
  it('classe faiblesses, résistances et immunités', () => {
    const s = defenseSummary(['Dragon', 'Ground']);
    expect(s.weak).toEqual([
      { type: 'Ice', mult: 4 }, { type: 'Dragon', mult: 2 }, { type: 'Fairy', mult: 2 },
    ]);
    expect(s.resist).toEqual([
      { type: 'Fire', mult: 0.5 }, { type: 'Poison', mult: 0.5 }, { type: 'Rock', mult: 0.5 },
    ]);
    expect(s.immune).toEqual(['Electric']);
  });
  it('tient compte du talent', () => {
    expect(defenseSummary(['Steel', 'Psychic'], 'levitate').immune).toEqual(['Poison', 'Ground']);
  });
});

describe('defensiveTypes', () => {
  it('remplace les types par le Téra, sauf Stellaire', () => {
    expect(defensiveTypes(['Dragon', 'Ground'], 'Steel')).toEqual(['Steel']);
    expect(defensiveTypes(['Dragon', 'Ground'], 'Stellar')).toEqual(['Dragon', 'Ground']);
    expect(defensiveTypes(['Dragon', 'Ground'], null)).toEqual(['Dragon', 'Ground']);
  });
});

it('modifiesTypes', () => {
  expect(modifiesTypes('levitate')).toBe(true);
  expect(modifiesTypes('roughskin')).toBe(false);
});
```

- [ ] **Step 2: Lancer pour vérifier l'échec**

Run: `npx vitest run src/lib/defense.test.ts`
Expected : FAIL, modules introuvables.

- [ ] **Step 3: Implémenter `src/lib/abilityEffects.ts`**

```ts
export const TYPE_ABILITY_TEXT: Record<string, string> = {
  levitate: 'Immunité aux attaques de type Sol (sauf Mille Flèches).',
  eartheater: 'Immunité aux attaques de type Sol : elles soignent 25 % des PV max.',
  waterabsorb: 'Immunité aux attaques de type Eau : elles soignent 25 % des PV max.',
  stormdrain: "Immunité aux attaques de type Eau : elles augmentent l'Attaque Spéciale d'un cran.",
  dryskin: 'Immunité aux attaques de type Eau (soigne 25 % des PV max). Les attaques de type Feu infligent 25 % de dégâts en plus.',
  voltabsorb: 'Immunité aux attaques de type Électrik : elles soignent 25 % des PV max.',
  lightningrod: "Immunité aux attaques de type Électrik : elles augmentent l'Attaque Spéciale d'un cran.",
  motordrive: "Immunité aux attaques de type Électrik : elles augmentent la Vitesse d'un cran.",
  flashfire: 'Immunité aux attaques de type Feu : elles augmentent de 50 % la puissance des attaques Feu du Pokémon.',
  wellbakedbody: 'Immunité aux attaques de type Feu : elles augmentent la Défense de deux crans.',
  sapsipper: "Immunité aux attaques de type Plante : elles augmentent l'Attaque d'un cran.",
  thickfat: 'Les attaques de type Feu et Glace infligent moitié moins de dégâts.',
  heatproof: 'Les attaques de type Feu infligent moitié moins de dégâts.',
  waterbubble: 'Les attaques de type Feu infligent moitié moins de dégâts. Immunité à la brûlure.',
  purifyingsalt: 'Les attaques de type Spectre infligent moitié moins de dégâts. Immunité aux problèmes de statut.',
  filter: 'Les attaques super efficaces infligent 25 % de dégâts en moins.',
  solidrock: 'Les attaques super efficaces infligent 25 % de dégâts en moins.',
  prismarmor: 'Les attaques super efficaces infligent 25 % de dégâts en moins.',
  wonderguard: 'Seules les attaques super efficaces touchent ce Pokémon.',
  terashell: 'À PV max, toutes les attaques sont peu efficaces (×½) sur ce Pokémon.',
  scrappy: 'Les attaques Normal et Combat touchent les Pokémon de type Spectre.',
  mindseye: 'Les attaques Normal et Combat touchent les Pokémon de type Spectre. La précision ne peut pas baisser.',
};

export function modifiesTypes(abilityId: string): boolean {
  return abilityId in TYPE_ABILITY_TEXT;
}
```

- [ ] **Step 4: Implémenter `src/lib/defense.ts`**

```ts
import { typeEffectiveness } from './typeChart';
import { TYPES } from './typeInfo';
import type { TeraType, TypeId } from './types';

export interface MoveHit { moveId?: string | null; type: TypeId; }

export interface DefenseSummary {
  weak: { type: TypeId; mult: number }[];
  resist: { type: TypeId; mult: number }[];
  immune: TypeId[];
}

export function hitMultiplier(
  hit: MoveHit, defTypes: TypeId[], defAbility: string | null = null, atkAbility: string | null = null,
): number {
  const moveId = hit.moveId ?? null;
  let m = 1;
  for (const t of defTypes) {
    let f = typeEffectiveness(hit.type, t);
    if (moveId === 'freezedry' && t === 'Water') f = 2;
    if (moveId === 'thousandarrows' && t === 'Flying') f = 1;
    if (f === 0 && t === 'Ghost' && (hit.type === 'Normal' || hit.type === 'Fighting')
      && (atkAbility === 'scrappy' || atkAbility === 'mindseye')) f = 1;
    if (moveId === 'flyingpress') f *= typeEffectiveness('Flying', t);
    m *= f;
  }
  return applyDefAbility(m, hit, defAbility);
}

function applyDefAbility(m: number, hit: MoveHit, ability: string | null): number {
  if (!ability || m === 0) return m;
  const t = hit.type;
  switch (ability) {
    case 'levitate': return t === 'Ground' && hit.moveId !== 'thousandarrows' ? 0 : m;
    case 'eartheater': return t === 'Ground' ? 0 : m;
    case 'waterabsorb': case 'stormdrain': return t === 'Water' ? 0 : m;
    case 'dryskin': return t === 'Water' ? 0 : t === 'Fire' ? m * 1.25 : m;
    case 'voltabsorb': case 'lightningrod': case 'motordrive': return t === 'Electric' ? 0 : m;
    case 'flashfire': case 'wellbakedbody': return t === 'Fire' ? 0 : m;
    case 'sapsipper': return t === 'Grass' ? 0 : m;
    case 'thickfat': return t === 'Fire' || t === 'Ice' ? m * 0.5 : m;
    case 'heatproof': case 'waterbubble': return t === 'Fire' ? m * 0.5 : m;
    case 'purifyingsalt': return t === 'Ghost' ? m * 0.5 : m;
    case 'filter': case 'solidrock': case 'prismarmor': return m > 1 ? m * 0.75 : m;
    case 'wonderguard': return m > 1 ? m : 0;
    case 'terashell': return 0.5;
    default: return m;
  }
}

export function defenseSummary(defTypes: TypeId[], defAbility: string | null = null): DefenseSummary {
  const out: DefenseSummary = { weak: [], resist: [], immune: [] };
  for (const type of TYPES) {
    const mult = hitMultiplier({ type }, defTypes, defAbility);
    if (mult === 0) out.immune.push(type);
    else if (mult > 1) out.weak.push({ type, mult });
    else if (mult < 1) out.resist.push({ type, mult });
  }
  out.weak.sort((a, b) => b.mult - a.mult);
  out.resist.sort((a, b) => a.mult - b.mult);
  return out;
}

export function defensiveTypes(base: TypeId[], tera: TeraType | null): TypeId[] {
  return tera && tera !== 'Stellar' ? [tera] : base;
}
```

Note : `Array.prototype.sort` est stable, donc les égalités gardent l'ordre de `TYPES`, ce qui correspond aux attentes du test.

- [ ] **Step 5: Vérifier**

Run: `npx vitest run src/lib/defense.test.ts`
Expected : PASS.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(lib): calcul défensif avec talents, Téra et attaques spéciales"
```

---

### Task 4: Données de test, stats, vitesse et sets

**Files:**
- Create: `src/test/fixture.ts`, `src/lib/stats.ts`, `src/lib/speed.ts`, `src/lib/sets.ts`
- Test: `src/lib/stats.test.ts`, `src/lib/speed.test.ts`, `src/lib/sets.test.ts`

**Interfaces:**
- Consumes: `GameData`, `Stats`, `RandbatsRole`, `TeraType`, `STAT_KEYS`
- Produces:
  - `fixture: GameData` (Griknot, Carmache, Carchacrok, Corvaillus, Archéodong et leurs attaques)
  - `RANDBATS_EV = 84`, `DEFAULT_IV = 31`, `calcStats(base: Stats, level: number, evs?: Partial<Stats>, ivs?: Partial<Stats>): Stats`
  - `type SpeedResult = 'faster' | 'slower' | 'tie'`, `interface SpeedComparison { mine: number; theirs: number; result: SpeedResult; notes: string[] }`, `compareSpeed(mine: number, theirs: number, theirItems: string[], theirPriorityMoves: string[]): SpeedComparison`
  - `interface SetInfo { inRandbats: boolean; level: number; roles: RandbatsRole[]; moves: { id: string; roles: string[] }[]; abilities: string[]; items: string[]; teraTypes: TeraType[]; evs?: Partial<Stats>; ivs?: Partial<Stats>; estimated: boolean }`, `getSetInfo(data: GameData, pokemonId: string): SetInfo`

- [ ] **Step 1: Créer `src/test/fixture.ts`**

```ts
import type { GameData, MoveCategory, MoveEntry, PokemonEntry, Stats, TypeId } from '../lib/types';

const stats = (hp: number, atk: number, def: number, spa: number, spd: number, spe: number): Stats =>
  ({ hp, atk, def, spa, spd, spe });

function mon(p: Partial<PokemonEntry> & Pick<PokemonEntry, 'id' | 'num' | 'name' | 'nameEn' | 'types' | 'baseStats'>): PokemonEntry {
  return {
    abilities: [], hiddenAbility: null, heightm: 1, weightkg: 10, genus: 'Pokémon Test', gen: 4,
    prevo: null, evos: [], evoLabel: null, formes: [p.id], sprite: '', inRandbats: false, estimatedMoves: [],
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
```

- [ ] **Step 2: Écrire les tests en échec**

`src/lib/stats.test.ts` :
```ts
import { expect, it } from 'vitest';
import { calcStats } from './stats';
import { fixture } from '../test/fixture';

it('calcule les stats Random Battle (IV 31, EV 84)', () => {
  const s = calcStats(fixture.pokemon.garchomp.baseStats, 74);
  expect(s.hp).toBe(282);
  expect(s.atk).toBe(235);
  expect(s.spe).toBe(194);
  expect(calcStats(fixture.pokemon.corviknight.baseStats, 84)).toMatchObject({ hp: 302, spe: 161 });
});

it('applique les EV/IV du set', () => {
  expect(calcStats(fixture.pokemon.garchomp.baseStats, 74, { atk: 0 }).atk).toBe(220);
  expect(calcStats(fixture.pokemon.garchomp.baseStats, 74, {}, { spe: 0 }).spe).toBe(171);
});

it('Munja garde 1 PV', () => {
  expect(calcStats({ hp: 1, atk: 90, def: 45, spa: 30, spd: 30, spe: 40 }, 90).hp).toBe(1);
});
```

Vérification à la main de `spe` avec IV 0 : (204 + 0 + 21) × 74 / 100 = 166,5, arrondi à 166, + 5 = 171.

`src/lib/speed.test.ts` :
```ts
import { expect, it } from 'vitest';
import { compareSpeed } from './speed';

it('compare les vitesses', () => {
  expect(compareSpeed(194, 161, [], []).result).toBe('faster');
  expect(compareSpeed(161, 194, [], []).result).toBe('slower');
  expect(compareSpeed(150, 150, [], []).result).toBe('tie');
});

it('signale Mouchoir Choix et la priorité adverses', () => {
  const r = compareSpeed(194, 108, ['choicescarf', 'leftovers'], ['Vive-Attaque']);
  expect(r.notes).toEqual(['Mouchoir Choix possible : 162', 'Attaque prioritaire possible : Vive-Attaque']);
});
```

`src/lib/sets.test.ts` :
```ts
import { expect, it } from 'vitest';
import { getSetInfo } from './sets';
import { fixture } from '../test/fixture';

it("fait l'union des rôles Random Battle", () => {
  const s = getSetInfo(fixture, 'garchomp');
  expect(s.inRandbats).toBe(true);
  expect(s.level).toBe(74);
  expect(s.moves.map((m) => m.id)).toEqual(['earthquake', 'firefang', 'stoneedge', 'swordsdance', 'outrage']);
  expect(s.moves[0].roles).toEqual(['Nettoyeur à boost', 'Support rapide']);
  expect(s.abilities).toEqual(['roughskin']);
  expect(s.items).toEqual(['loadeddice', 'lifeorb']);
  expect(s.teraTypes).toEqual(['Fire', 'Steel']);
  expect(s.estimated).toBe(false);
});

it('estime un Pokémon absent de Random Battle', () => {
  const s = getSetInfo(fixture, 'gible');
  expect(s).toMatchObject({ inRandbats: false, level: 100, estimated: true, items: [], teraTypes: [] });
  expect(s.moves.map((m) => m.id)).toEqual(['earthquake', 'outrage']);
  expect(s.abilities).toEqual(['sandveil', 'roughskin']);
});
```

- [ ] **Step 3: Lancer pour vérifier l'échec**

Run: `npx vitest run src/lib/stats.test.ts src/lib/speed.test.ts src/lib/sets.test.ts`
Expected : FAIL, modules introuvables.

- [ ] **Step 4: Implémenter**

`src/lib/stats.ts` :
```ts
import { STAT_KEYS } from './typeInfo';
import type { Stats } from './types';

export const RANDBATS_EV = 84;
export const DEFAULT_IV = 31;

export function calcStats(base: Stats, level: number, evs: Partial<Stats> = {}, ivs: Partial<Stats> = {}): Stats {
  const out = {} as Stats;
  for (const k of STAT_KEYS) {
    const ev = evs[k] ?? RANDBATS_EV;
    const iv = ivs[k] ?? DEFAULT_IV;
    const core = Math.floor(((2 * base[k] + iv + Math.floor(ev / 4)) * level) / 100);
    out[k] = k === 'hp' ? (base.hp === 1 ? 1 : core + level + 10) : core + 5;
  }
  return out;
}
```

`src/lib/speed.ts` :
```ts
export type SpeedResult = 'faster' | 'slower' | 'tie';
export interface SpeedComparison { mine: number; theirs: number; result: SpeedResult; notes: string[]; }

export function compareSpeed(mine: number, theirs: number, theirItems: string[], theirPriorityMoves: string[]): SpeedComparison {
  const result: SpeedResult = mine > theirs ? 'faster' : mine < theirs ? 'slower' : 'tie';
  const notes: string[] = [];
  if (theirItems.includes('choicescarf')) notes.push(`Mouchoir Choix possible : ${Math.floor(theirs * 1.5)}`);
  if (theirPriorityMoves.length) notes.push(`Attaque prioritaire possible : ${theirPriorityMoves.join(', ')}`);
  return { mine, theirs, result, notes };
}
```

`src/lib/sets.ts` :
```ts
import type { GameData, RandbatsRole, Stats, TeraType } from './types';

export interface SetInfo {
  inRandbats: boolean;
  level: number;
  roles: RandbatsRole[];
  moves: { id: string; roles: string[] }[];
  abilities: string[];
  items: string[];
  teraTypes: TeraType[];
  evs?: Partial<Stats>;
  ivs?: Partial<Stats>;
  estimated: boolean;
}

const uniq = <T,>(xs: T[]): T[] => [...new Set(xs)];

export function getSetInfo(data: GameData, pokemonId: string): SetInfo {
  const p = data.pokemon[pokemonId];
  const rb = data.randbats[pokemonId];
  if (!rb) {
    return {
      inRandbats: false, level: 100, roles: [],
      moves: p.estimatedMoves.map((id) => ({ id, roles: [] })),
      abilities: uniq([...p.abilities, ...(p.hiddenAbility ? [p.hiddenAbility] : [])]),
      items: [], teraTypes: [], estimated: true,
    };
  }
  const moves = new Map<string, string[]>();
  for (const r of rb.roles) for (const m of r.moves) moves.set(m, [...(moves.get(m) ?? []), r.name]);
  const first = rb.roles[0];
  return {
    inRandbats: true, level: rb.level, roles: rb.roles,
    moves: [...moves].map(([id, roles]) => ({ id, roles })),
    abilities: uniq(rb.roles.flatMap((r) => r.abilities)),
    items: uniq(rb.roles.flatMap((r) => r.items)),
    teraTypes: uniq(rb.roles.flatMap((r) => r.teraTypes)),
    evs: first?.evs, ivs: first?.ivs, estimated: false,
  };
}
```

- [ ] **Step 5: Vérifier**

Run: `npx vitest run src/lib`
Expected : PASS.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(lib): stats au niveau Random Battle, vitesse et résolution des sets"
```

---

### Task 5: Recherche et évolutions

**Files:**
- Create: `src/lib/search.ts`, `src/lib/evolution.ts`
- Test: `src/lib/search.test.ts`, `src/lib/evolution.test.ts`

**Interfaces:**
- Consumes: `normalizeSearch`, `GameData`, `PokemonEntry`, `fixture`
- Produces:
  - `type SearchKind = 'pokemon' | 'move' | 'ability'`
  - `interface SearchEntry { kind: SearchKind; id: string; label: string; keys: string[]; boost: number }`
  - `interface SearchResult { kind: SearchKind; id: string; label: string; score: number }`
  - `buildIndex(data: GameData): SearchEntry[]`, `search(index: SearchEntry[], query: string, limit?: number): SearchResult[]`, `levenshtein(a: string, b: string): number`
  - `evolutionStages(data: GameData, id: string): PokemonEntry[][]`

- [ ] **Step 1: Écrire les tests en échec**

`src/lib/search.test.ts` :
```ts
import { describe, expect, it } from 'vitest';
import { buildIndex, levenshtein, search } from './search';
import { fixture } from '../test/fixture';

const index = buildIndex(fixture);
const first = (q: string) => search(index, q)[0];

describe('search', () => {
  it('trouve par préfixe FR', () => {
    expect(first('carc')).toMatchObject({ kind: 'pokemon', id: 'garchomp', label: 'Carchacrok' });
  });
  it('trouve par nom anglais', () => {
    expect(first('garch')?.id).toBe('garchomp');
  });
  it('ignore accents et ponctuation', () => {
    expect(first('ecras')).toMatchObject({ kind: 'move', id: 'pound' });
    expect(first('archeo')?.id).toBe('bronzong');
  });
  it('tolère une faute de frappe', () => {
    expect(first('carchacrk')?.id).toBe('garchomp');
  });
  it('trouve les talents', () => {
    expect(first('levit')).toMatchObject({ kind: 'ability', id: 'levitate' });
  });
  it('place les Pokémon avant les attaques et Random Battle en premier', () => {
    const ids = search(index, 'ca').map((r) => r.id);
    expect(ids.indexOf('garchomp')).toBeLessThan(ids.indexOf('gabite'));
  });
  it('renvoie vide sans correspondance', () => {
    expect(search(index, 'zzzz')).toEqual([]);
    expect(search(index, '  ')).toEqual([]);
  });
});

it('levenshtein', () => {
  expect(levenshtein('chat', 'chats')).toBe(1);
  expect(levenshtein('kitten', 'sitting')).toBe(3);
});
```

`src/lib/evolution.test.ts` :
```ts
import { expect, it } from 'vitest';
import { evolutionStages } from './evolution';
import { fixture } from '../test/fixture';

it("reconstruit la chaîne d'évolution depuis n'importe quel stade", () => {
  const ids = (id: string) => evolutionStages(fixture, id).map((stage) => stage.map((p) => p.id));
  expect(ids('garchomp')).toEqual([['gible'], ['gabite'], ['garchomp']]);
  expect(ids('gible')).toEqual([['gible'], ['gabite'], ['garchomp']]);
  expect(ids('corviknight')).toEqual([['corviknight']]);
});
```

- [ ] **Step 2: Lancer pour vérifier l'échec**

Run: `npx vitest run src/lib/search.test.ts src/lib/evolution.test.ts`
Expected : FAIL, modules introuvables.

- [ ] **Step 3: Implémenter `src/lib/search.ts`**

```ts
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
```

- [ ] **Step 4: Implémenter `src/lib/evolution.ts`**

```ts
import type { GameData, PokemonEntry } from './types';

export function evolutionStages(data: GameData, id: string): PokemonEntry[][] {
  let root = data.pokemon[id];
  while (root?.prevo && data.pokemon[root.prevo]) root = data.pokemon[root.prevo];
  if (!root) return [];
  const stages: PokemonEntry[][] = [];
  let current = [root];
  while (current.length) {
    stages.push(current);
    current = current.flatMap((p) => p.evos.map((e) => data.pokemon[e]).filter((p): p is PokemonEntry => !!p));
  }
  return stages;
}
```

- [ ] **Step 5: Vérifier**

Run: `npx vitest run src/lib`
Expected : PASS.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(lib): recherche floue FR/EN et chaîne d'évolution"
```

---

### Task 6: État du Matchup et calcul du Matchup

**Files:**
- Create: `src/lib/matchupState.ts`, `src/lib/matchup.ts`
- Test: `src/lib/matchupState.test.ts`, `src/lib/matchup.test.ts`

**Interfaces:**
- Consumes: `getSetInfo`, `SetInfo`, `calcStats`, `compareSpeed`, `SpeedComparison`, `defenseSummary`, `DefenseSummary`, `defensiveTypes`, `hitMultiplier`, `modifiesTypes`, `fixture`
- Produces:
  - `interface Side { pokemonId: string | null; manualTypes: TypeId[] | null; tera: TeraType | null; activeAbility: string | null; pinned: string[] }`
  - `type SideKey = 'me' | 'them'`, `interface MatchupState { me: Side; them: Side }`
  - `type MatchupAction = { type: 'assign'; side: SideKey; pokemonId: string } | { type: 'setTera'; side: SideKey; tera: TeraType | null } | { type: 'toggleAbility'; side: SideKey; abilityId: string } | { type: 'setManualTypes'; side: SideKey; types: TypeId[] | null } | { type: 'togglePin'; moveId: string } | { type: 'clearPins' } | { type: 'swap' }`
  - `emptySide(): Side`, `initialState(): MatchupState`, `matchupReducer(state, action): MatchupState`, `STORAGE_KEY`, `loadState(storage: Pick<Storage, 'getItem'>, data?: GameData): MatchupState`, `saveState(storage: Pick<Storage, 'setItem'>, state: MatchupState): void`
  - `interface SideView { pokemon: PokemonEntry | null; set: SetInfo | null; stats: Stats | null; baseTypes: TypeId[]; defTypes: TypeId[]; possibleAbilities: string[]; activeAbility: string | null; warnAbilities: string[]; defense: DefenseSummary | null }`
  - `interface MoveLine { moveId: string; multiplier: number }`, `interface AttackView { damaging: MoveLine[]; status: string[]; hiddenCount: number }`
  - `interface MatchupView { me: SideView; them: SideView; myAttacks: AttackView | null; theirAttacks: AttackView | null; speed: SpeedComparison | null }`
  - `buildSideView(data: GameData, side: Side): SideView`, `computeMatchup(data: GameData, state: MatchupState): MatchupView`

- [ ] **Step 1: Écrire `src/lib/matchupState.test.ts` (en échec)**

```ts
import { describe, expect, it } from 'vitest';
import { initialState, loadState, matchupReducer, saveState, STORAGE_KEY } from './matchupState';
import { fixture } from '../test/fixture';

describe('matchupReducer', () => {
  it('assign remet le côté à zéro', () => {
    let s = matchupReducer(initialState(), { type: 'assign', side: 'them', pokemonId: 'garchomp' });
    s = matchupReducer(s, { type: 'setTera', side: 'them', tera: 'Steel' });
    s = matchupReducer(s, { type: 'assign', side: 'them', pokemonId: 'bronzong' });
    expect(s.them).toEqual({ pokemonId: 'bronzong', manualTypes: null, tera: null, activeAbility: null, pinned: [] });
  });
  it('toggleAbility active puis désactive', () => {
    let s = matchupReducer(initialState(), { type: 'toggleAbility', side: 'me', abilityId: 'levitate' });
    expect(s.me.activeAbility).toBe('levitate');
    s = matchupReducer(s, { type: 'toggleAbility', side: 'me', abilityId: 'levitate' });
    expect(s.me.activeAbility).toBeNull();
  });
  it('togglePin limite à 4 attaques', () => {
    let s = initialState();
    for (const m of ['a', 'b', 'c', 'd', 'e']) s = matchupReducer(s, { type: 'togglePin', moveId: m });
    expect(s.me.pinned).toEqual(['a', 'b', 'c', 'd']);
    s = matchupReducer(s, { type: 'togglePin', moveId: 'b' });
    expect(s.me.pinned).toEqual(['a', 'c', 'd']);
    expect(matchupReducer(s, { type: 'clearPins' }).me.pinned).toEqual([]);
  });
  it('setManualTypes bascule en mode types', () => {
    let s = matchupReducer(initialState(), { type: 'assign', side: 'them', pokemonId: 'garchomp' });
    s = matchupReducer(s, { type: 'setManualTypes', side: 'them', types: ['Water'] });
    expect(s.them).toMatchObject({ pokemonId: null, manualTypes: ['Water'] });
    s = matchupReducer(s, { type: 'setManualTypes', side: 'them', types: null });
    expect(s.them.manualTypes).toBeNull();
  });
  it('swap échange les côtés et vide les épingles', () => {
    let s = matchupReducer(initialState(), { type: 'assign', side: 'me', pokemonId: 'corviknight' });
    s = matchupReducer(s, { type: 'assign', side: 'them', pokemonId: 'garchomp' });
    s = matchupReducer(s, { type: 'togglePin', moveId: 'bravebird' });
    s = matchupReducer(s, { type: 'swap' });
    expect(s.me.pokemonId).toBe('garchomp');
    expect(s.them.pokemonId).toBe('corviknight');
    expect(s.me.pinned).toEqual([]);
  });
});

describe('persistance', () => {
  const memory = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  };
  it('sauvegarde puis recharge', () => {
    const st = memory();
    const s = matchupReducer(initialState(), { type: 'assign', side: 'them', pokemonId: 'garchomp' });
    saveState(st, s);
    expect(loadState(st, fixture)).toEqual(s);
  });
  it('ignore un JSON invalide ou un Pokémon inconnu', () => {
    const st = memory();
    st.setItem(STORAGE_KEY, '{oups');
    expect(loadState(st, fixture)).toEqual(initialState());
    st.setItem(STORAGE_KEY, JSON.stringify({ me: { pokemonId: 'inconnu' }, them: {} }));
    expect(loadState(st, fixture)).toEqual(initialState());
  });
});
```

- [ ] **Step 2: Écrire `src/lib/matchup.test.ts` (en échec)**

```ts
import { describe, expect, it } from 'vitest';
import { computeMatchup } from './matchup';
import { emptySide, initialState, type MatchupState } from './matchupState';
import { fixture } from '../test/fixture';

const state = (me: Partial<MatchupState['me']>, them: Partial<MatchupState['them']>): MatchupState =>
  ({ me: { ...emptySide(), ...me }, them: { ...emptySide(), ...them } });

describe('computeMatchup', () => {
  it('Corvaillus (moi) contre Carchacrok', () => {
    const v = computeMatchup(fixture, state({ pokemonId: 'corviknight' }, { pokemonId: 'garchomp' }));
    expect(v.theirAttacks?.damaging).toEqual([
      { moveId: 'firefang', multiplier: 2 },
      { moveId: 'stoneedge', multiplier: 1 },
      { moveId: 'outrage', multiplier: 0.5 },
      { moveId: 'earthquake', multiplier: 0 },
    ]);
    expect(v.theirAttacks?.status).toEqual(['swordsdance']);
    expect(v.myAttacks?.damaging[0]).toEqual({ moveId: 'bravebird', multiplier: 1 });
    expect(v.myAttacks?.status).toEqual(['bulkup', 'roost']);
    expect(v.speed).toMatchObject({ mine: 161, theirs: 194, result: 'slower', notes: [] });
    expect(v.them.activeAbility).toBe('roughskin');
    expect(v.me.activeAbility).toBeNull();
  });

  it('signale les talents possibles qui modifient les types', () => {
    const v = computeMatchup(fixture, state({ pokemonId: 'garchomp' }, { pokemonId: 'bronzong' }));
    expect(v.them.warnAbilities).toEqual(['levitate', 'heatproof']);
    expect(v.myAttacks?.damaging.find((l) => l.moveId === 'earthquake')?.multiplier).toBe(2);
    expect(v.speed?.notes).toEqual(['Mouchoir Choix possible : 162', 'Attaque prioritaire possible : Vive-Attaque']);
  });

  it('applique le talent activé', () => {
    const v = computeMatchup(fixture, state({ pokemonId: 'garchomp' }, { pokemonId: 'bronzong', activeAbility: 'levitate' }));
    expect(v.myAttacks?.damaging.find((l) => l.moveId === 'earthquake')?.multiplier).toBe(0);
    expect(v.them.warnAbilities).toEqual(['heatproof']);
  });

  it('applique le Téra défensif', () => {
    const v = computeMatchup(fixture, state({ pokemonId: 'corviknight' }, { pokemonId: 'garchomp', tera: 'Steel' }));
    expect(v.them.defTypes).toEqual(['Steel']);
    expect(v.myAttacks?.damaging.find((l) => l.moveId === 'bodypress')?.multiplier).toBe(2);
  });

  it('filtre mes attaques épinglées', () => {
    const v = computeMatchup(fixture, state({ pokemonId: 'garchomp', pinned: ['earthquake'] }, { pokemonId: 'bronzong' }));
    expect(v.myAttacks?.damaging.map((l) => l.moveId)).toEqual(['earthquake']);
    expect(v.myAttacks?.status).toEqual([]);
    expect(v.myAttacks?.hiddenCount).toBe(4);
  });

  it('gère les types manuels et les côtés vides', () => {
    const v = computeMatchup(fixture, state({ pokemonId: 'garchomp' }, { manualTypes: ['Water', 'Flying'] }));
    expect(v.them.defense?.weak).toEqual([{ type: 'Electric', mult: 4 }, { type: 'Rock', mult: 2 }]);
    expect(v.myAttacks?.damaging.find((l) => l.moveId === 'earthquake')?.multiplier).toBe(0);
    expect(v.theirAttacks).toBeNull();
    expect(v.speed).toBeNull();
    const empty = computeMatchup(fixture, initialState());
    expect(empty.me.defense).toBeNull();
    expect(empty.myAttacks).toBeNull();
  });
});
```

- [ ] **Step 3: Lancer pour vérifier l'échec**

Run: `npx vitest run src/lib/matchupState.test.ts src/lib/matchup.test.ts`
Expected : FAIL, modules introuvables.

- [ ] **Step 4: Implémenter `src/lib/matchupState.ts`**

```ts
import type { GameData, TeraType, TypeId } from './types';

export interface Side {
  pokemonId: string | null;
  manualTypes: TypeId[] | null;
  tera: TeraType | null;
  activeAbility: string | null;
  pinned: string[];
}
export type SideKey = 'me' | 'them';
export interface MatchupState { me: Side; them: Side; }

export type MatchupAction =
  | { type: 'assign'; side: SideKey; pokemonId: string }
  | { type: 'setTera'; side: SideKey; tera: TeraType | null }
  | { type: 'toggleAbility'; side: SideKey; abilityId: string }
  | { type: 'setManualTypes'; side: SideKey; types: TypeId[] | null }
  | { type: 'togglePin'; moveId: string }
  | { type: 'clearPins' }
  | { type: 'swap' };

export const STORAGE_KEY = 'pokehelper:matchup:v1';
const MAX_PINS = 4;

export const emptySide = (): Side => ({ pokemonId: null, manualTypes: null, tera: null, activeAbility: null, pinned: [] });
export const initialState = (): MatchupState => ({ me: emptySide(), them: emptySide() });

export function matchupReducer(state: MatchupState, action: MatchupAction): MatchupState {
  switch (action.type) {
    case 'assign':
      return { ...state, [action.side]: { ...emptySide(), pokemonId: action.pokemonId } };
    case 'setTera':
      return { ...state, [action.side]: { ...state[action.side], tera: action.tera } };
    case 'toggleAbility': {
      const side = state[action.side];
      return { ...state, [action.side]: { ...side, activeAbility: side.activeAbility === action.abilityId ? null : action.abilityId } };
    }
    case 'setManualTypes':
      return {
        ...state,
        [action.side]: action.types ? { ...emptySide(), manualTypes: action.types } : { ...state[action.side], manualTypes: null },
      };
    case 'togglePin': {
      const pinned = state.me.pinned;
      const next = pinned.includes(action.moveId)
        ? pinned.filter((m) => m !== action.moveId)
        : pinned.length >= MAX_PINS ? pinned : [...pinned, action.moveId];
      return { ...state, me: { ...state.me, pinned: next } };
    }
    case 'clearPins':
      return { ...state, me: { ...state.me, pinned: [] } };
    case 'swap':
      return { me: { ...state.them, pinned: [] }, them: { ...state.me, pinned: [] } };
  }
}

function sanitizeSide(raw: unknown, data?: GameData): Side | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<Side>;
  const side: Side = {
    pokemonId: typeof r.pokemonId === 'string' ? r.pokemonId : null,
    manualTypes: Array.isArray(r.manualTypes) ? r.manualTypes : null,
    tera: typeof r.tera === 'string' ? r.tera : null,
    activeAbility: typeof r.activeAbility === 'string' ? r.activeAbility : null,
    pinned: Array.isArray(r.pinned) ? r.pinned.filter((m): m is string => typeof m === 'string') : [],
  };
  if (data && side.pokemonId && !data.pokemon[side.pokemonId]) return null;
  return side;
}

export function loadState(storage: Pick<Storage, 'getItem'>, data?: GameData): MatchupState {
  try {
    const raw = JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null');
    const me = sanitizeSide(raw?.me, data);
    const them = sanitizeSide(raw?.them, data);
    return me && them ? { me, them } : initialState();
  } catch {
    return initialState();
  }
}

export function saveState(storage: Pick<Storage, 'setItem'>, state: MatchupState): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // stockage plein ou indisponible : on ignore
  }
}
```

- [ ] **Step 5: Implémenter `src/lib/matchup.ts`**

```ts
import { modifiesTypes } from './abilityEffects';
import { defenseSummary, defensiveTypes, hitMultiplier, type DefenseSummary } from './defense';
import type { MatchupState, Side } from './matchupState';
import { getSetInfo, type SetInfo } from './sets';
import { compareSpeed, type SpeedComparison } from './speed';
import { calcStats } from './stats';
import type { GameData, PokemonEntry, Stats, TypeId } from './types';

export interface SideView {
  pokemon: PokemonEntry | null;
  set: SetInfo | null;
  stats: Stats | null;
  baseTypes: TypeId[];
  defTypes: TypeId[];
  possibleAbilities: string[];
  activeAbility: string | null;
  warnAbilities: string[];
  defense: DefenseSummary | null;
}
export interface MoveLine { moveId: string; multiplier: number; }
export interface AttackView { damaging: MoveLine[]; status: string[]; hiddenCount: number; }
export interface MatchupView {
  me: SideView;
  them: SideView;
  myAttacks: AttackView | null;
  theirAttacks: AttackView | null;
  speed: SpeedComparison | null;
}

const EMPTY_VIEW: SideView = {
  pokemon: null, set: null, stats: null, baseTypes: [], defTypes: [],
  possibleAbilities: [], activeAbility: null, warnAbilities: [], defense: null,
};

export function buildSideView(data: GameData, side: Side): SideView {
  if (side.manualTypes) {
    const types = side.manualTypes;
    return { ...EMPTY_VIEW, baseTypes: types, defTypes: types, defense: types.length ? defenseSummary(types) : null };
  }
  const pokemon = side.pokemonId ? data.pokemon[side.pokemonId] : undefined;
  if (!pokemon) return EMPTY_VIEW;
  const set = getSetInfo(data, pokemon.id);
  const possible = set.abilities;
  const active = side.activeAbility ?? (possible.length === 1 ? possible[0] : null);
  const defTypes = defensiveTypes(pokemon.types, side.tera);
  return {
    pokemon, set,
    stats: calcStats(pokemon.baseStats, set.level, set.evs, set.ivs),
    baseTypes: pokemon.types, defTypes,
    possibleAbilities: possible, activeAbility: active,
    warnAbilities: possible.filter((a) => a !== active && modifiesTypes(a)),
    defense: defenseSummary(defTypes, active),
  };
}

function attacks(data: GameData, attacker: SideView, defender: SideView, pinned: string[]): AttackView | null {
  if (!attacker.set || defender.defTypes.length === 0) return null;
  let ids = attacker.set.moves.map((m) => m.id).filter((id) => data.moves[id]);
  let hiddenCount = 0;
  if (pinned.length) {
    const kept = ids.filter((id) => pinned.includes(id));
    hiddenCount = ids.length - kept.length;
    ids = kept;
  }
  const damaging: MoveLine[] = [];
  const status: string[] = [];
  for (const id of ids) {
    const mv = data.moves[id];
    if (mv.category === 'Status') status.push(id);
    else damaging.push({
      moveId: id,
      multiplier: hitMultiplier({ moveId: id, type: mv.type }, defender.defTypes, defender.activeAbility, attacker.activeAbility),
    });
  }
  damaging.sort((a, b) => b.multiplier - a.multiplier || data.moves[b.moveId].power - data.moves[a.moveId].power);
  return { damaging, status, hiddenCount };
}

export function computeMatchup(data: GameData, state: MatchupState): MatchupView {
  const me = buildSideView(data, state.me);
  const them = buildSideView(data, state.them);
  let speed: SpeedComparison | null = null;
  if (me.stats && them.stats && them.set) {
    const priority = them.set.moves
      .map((m) => data.moves[m.id])
      .filter((m) => m && m.priority > 0 && m.category !== 'Status')
      .map((m) => m.name);
    speed = compareSpeed(me.stats.spe, them.stats.spe, them.set.items, priority);
  }
  return {
    me, them,
    myAttacks: attacks(data, me, them, state.me.pinned),
    theirAttacks: attacks(data, them, me, []),
    speed,
  };
}
```

- [ ] **Step 6: Vérifier**

Run: `npx vitest run src/lib`
Expected : PASS. Vérification à la main d'une valeur : dans le test des types manuels Eau/Vol, Électrik donne ×4 et Roche ×2, et Séisme donne ×0 grâce au Vol.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat(lib): état persistant et calcul complet du Matchup"
```

---

### Task 7: Build des données, partie CSV et traductions FR

**Files:**
- Create: `scripts/build-data/csv.ts`, `scripts/build-data/french.ts`
- Test: `scripts/build-data/csv.test.ts`, `scripts/build-data/french.test.ts`

**Interfaces:**
- Consumes: `toId` (`src/lib/text.ts`)
- Produces:
  - `parseCsv(text: string): Record<string, string>[]`
  - `CSV_FILES` (liste des 12 tables PokéAPI), `type CsvTables = Record<string, Record<string, string>[]>`
  - `FORM_OVERRIDES: Record<string, string>`, `cleanText(s: string): string`
  - `interface French { speciesName(num: number): string | undefined; genus(num: number): string | undefined; formName(showdownId: string): string | undefined; moveName(id: string): string | undefined; moveDesc(id: string): string | undefined; abilityName(id: string): string | undefined; abilityDesc(id: string): string | undefined; itemName(id: string): string | undefined; itemDesc(id: string): string | undefined }`
  - `buildFrench(t: CsvTables): French`

- [ ] **Step 1: Écrire les tests en échec**

`scripts/build-data/csv.test.ts` :
```ts
import { expect, it } from 'vitest';
import { parseCsv } from './csv';

it('parse un CSV avec guillemets, virgules et retours à la ligne', () => {
  const text = '﻿id,name,text\r\n1,Séisme,"Une, virgule"\n2,Crocs Feu,"Ligne 1\nLigne 2 ""citée"""\n';
  expect(parseCsv(text)).toEqual([
    { id: '1', name: 'Séisme', text: 'Une, virgule' },
    { id: '2', name: 'Crocs Feu', text: 'Ligne 1\nLigne 2 "citée"' },
  ]);
});
```

`scripts/build-data/french.test.ts` :
```ts
import { expect, it } from 'vitest';
import { buildFrench, cleanText, type CsvTables } from './french';
import { parseCsv } from './csv';

const t = (s: string) => parseCsv(s.trim());
const tables: CsvTables = {
  pokemon_species_names: t('pokemon_species_id,local_language_id,name,genus\n445,9,Garchomp,Mach Pokémon\n445,5,Carchacrok,Pokémon Supersonic'),
  pokemon_forms: t('id,identifier,form_identifier,pokemon_id,introduced_in_version_group_id,is_default,is_battle_only,is_mega,form_order,order\n10200,ogerpon-wellspring-mask,wellspring-mask,1,1,0,0,0,1,1\n10058,garchomp-mega,mega,1,1,0,1,1,1,1'),
  pokemon_form_names: t('pokemon_form_id,local_language_id,form_name,pokemon_name\n10200,5,Masque du Puits,Ogerpon du Puits\n10058,5,Méga-Carchacrok,Méga-Carchacrok'),
  moves: t('id,identifier\n424,fire-fang'),
  move_names: t('move_id,local_language_id,name\n424,5,Crocs Feu\n424,9,Fire Fang'),
  move_flavor_text: t('move_id,version_group_id,language_id,flavor_text\n424,20,5,Ancien texte.\n424,25,5,"Morsure\nenflammée."\n424,25,9,English.'),
  abilities: t('id,identifier\n24,rough-skin'),
  ability_names: t('ability_id,local_language_id,name\n24,5,Peau Dure'),
  ability_flavor_text: t('ability_id,version_group_id,language_id,flavor_text\n24,25,5,Blesse l’attaquant.'),
  items: t('id,identifier\n275,choice-scarf'),
  item_names: t('item_id,local_language_id,name\n275,5,Mouchoir Choix'),
  item_flavor_text: t('item_id,version_group_id,language_id,flavor_text\n275,25,5,Augmente la Vitesse.'),
};

it('traduit espèces, formes, attaques, talents et objets', () => {
  const fr = buildFrench(tables);
  expect(fr.speciesName(445)).toBe('Carchacrok');
  expect(fr.genus(445)).toBe('Pokémon Supersonic');
  expect(fr.formName('garchompmega')).toBe('Méga-Carchacrok');
  expect(fr.formName('ogerponwellspring')).toBe('Ogerpon du Puits');
  expect(fr.formName('inconnu')).toBeUndefined();
  expect(fr.moveName('firefang')).toBe('Crocs Feu');
  expect(fr.moveDesc('firefang')).toBe('Morsure enflammée.');
  expect(fr.abilityName('roughskin')).toBe('Peau Dure');
  expect(fr.abilityDesc('roughskin')).toBe('Blesse l’attaquant.');
  expect(fr.itemName('choicescarf')).toBe('Mouchoir Choix');
  expect(fr.itemDesc('choicescarf')).toBe('Augmente la Vitesse.');
});

it('cleanText remplace les sauts de ligne et césures', () => {
  expect(cleanText('Ligne\nsuite\f fin­')).toBe('Ligne suite fin');
});
```

- [ ] **Step 2: Lancer pour vérifier l'échec**

Run: `npx vitest run scripts`
Expected : FAIL, modules introuvables.

- [ ] **Step 3: Implémenter `scripts/build-data/csv.ts`**

```ts
export function parseCsv(input: string): Record<string, string>[] {
  const text = input.replace(/^﻿/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else field += c;
      continue;
    }
    if (c === '"') { inQuotes = true; continue; }
    if (c === ',') { row.push(field); field = ''; continue; }
    if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
      continue;
    }
    field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  const [header, ...body] = rows.filter((r) => !(r.length === 1 && r[0] === ''));
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])));
}
```

- [ ] **Step 4: Implémenter `scripts/build-data/french.ts`**

```ts
import { toId } from '../../src/lib/text';

export const CSV_FILES = [
  'pokemon_species_names', 'pokemon_forms', 'pokemon_form_names',
  'moves', 'move_names', 'move_flavor_text',
  'abilities', 'ability_names', 'ability_flavor_text',
  'items', 'item_names', 'item_flavor_text',
] as const;

export type CsvTables = Record<string, Record<string, string>[]>;

export interface French {
  speciesName(num: number): string | undefined;
  genus(num: number): string | undefined;
  formName(showdownId: string): string | undefined;
  moveName(id: string): string | undefined;
  moveDesc(id: string): string | undefined;
  abilityName(id: string): string | undefined;
  abilityDesc(id: string): string | undefined;
  itemName(id: string): string | undefined;
  itemDesc(id: string): string | undefined;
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

function identToId(rows: Record<string, string>[]) {
  return new Map(rows.map((r) => [toId(r.identifier), r.id]));
}

export function buildFrench(t: CsvTables): French {
  const speciesNames = namesBy(t.pokemon_species_names, 'pokemon_species_id');
  const genera = namesBy(t.pokemon_species_names, 'pokemon_species_id', 'genus');
  const formIds = identToId(t.pokemon_forms);
  const formNames = namesBy(t.pokemon_form_names, 'pokemon_form_id', 'pokemon_name');
  const moveIds = identToId(t.moves);
  const moveNames = namesBy(t.move_names, 'move_id');
  const moveDescs = latestText(t.move_flavor_text, 'move_id');
  const abilityIds = identToId(t.abilities);
  const abilityNames = namesBy(t.ability_names, 'ability_id');
  const abilityDescs = latestText(t.ability_flavor_text, 'ability_id');
  const itemIds = identToId(t.items);
  const itemNames = namesBy(t.item_names, 'item_id');
  const itemDescs = latestText(t.item_flavor_text, 'item_id');

  const via = (ids: Map<string, string>, values: Map<string, string>) => (id: string) => {
    const key = ids.get(id);
    return key ? values.get(key) : undefined;
  };

  return {
    speciesName: (num) => speciesNames.get(String(num)),
    genus: (num) => genera.get(String(num)),
    formName: (sid) => {
      const ident = FORM_OVERRIDES[sid] ? toId(FORM_OVERRIDES[sid]) : sid;
      const fid = formIds.get(ident);
      return fid ? formNames.get(fid) : undefined;
    },
    moveName: via(moveIds, moveNames),
    moveDesc: via(moveIds, moveDescs),
    abilityName: via(abilityIds, abilityNames),
    abilityDesc: via(abilityIds, abilityDescs),
    itemName: via(itemIds, itemNames),
    itemDesc: via(itemIds, itemDescs),
  };
}
```

- [ ] **Step 5: Vérifier**

Run: `npx vitest run scripts`
Expected : PASS.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(data): parseur CSV et traductions FR depuis PokéAPI"
```

---

### Task 8: Build des données, partie effets d'attaque en français

**Files:**
- Create: `scripts/build-data/moveEffects.ts`
- Test: `scripts/build-data/moveEffects.test.ts`

**Interfaces:**
- Produces:
  - `interface RawMove` (sous-ensemble structurel d'une attaque `@pkmn/dex`)
  - `describeMove(m: RawMove): string[]`
  - `moveTags(flags: Record<string, unknown>): string[]`

- [ ] **Step 1: Écrire le test en échec `scripts/build-data/moveEffects.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { Dex } from '@pkmn/dex';
import { describeMove, moveTags, type RawMove } from './moveEffects';

const gen = Dex.forGen(9);
const fx = (name: string) => describeMove(gen.moves.get(name) as unknown as RawMove);

describe('describeMove', () => {
  it('effets secondaires avec chance', () => {
    expect(fx('Fire Fang')).toEqual(['10 % de chance de brûler la cible', "10 % de chance d'apeurer la cible"]);
  });
  it('variations de stats du lanceur', () => {
    expect(fx('Close Combat')).toEqual(['Baisse la Défense et la Défense Spéciale du lanceur de 1 cran']);
    expect(fx('Swords Dance')).toEqual(["Augmente l'Attaque du lanceur de 2 crans"]);
    expect(fx('Power-Up Punch')).toEqual(["Augmente l'Attaque du lanceur de 1 cran"]);
  });
  it('variations de stats de la cible', () => {
    expect(fx('Crunch')).toEqual(['20 % de chance de baisser la Défense de la cible de 1 cran']);
  });
  it('priorité, changement, contrecoup, drain, soin, multi-coups', () => {
    expect(fx('Quick Attack')).toEqual(['Priorité +1']);
    expect(fx('U-turn')).toEqual(["Le lanceur est remplacé après l'attaque"]);
    expect(fx('Brave Bird')).toEqual(['Le lanceur subit 33 % des dégâts infligés en contrecoup']);
    expect(fx('Drain Punch')).toEqual(['Récupère 50 % des dégâts infligés']);
    expect(fx('Recover')).toEqual(['Restaure 50 % des PV max du lanceur']);
    expect(fx('Bullet Seed')).toEqual(['Frappe 2 à 5 fois']);
  });
  it('statut principal', () => {
    expect(fx('Toxic')).toEqual(['Empoisonne gravement la cible']);
    expect(fx('Will-O-Wisp')).toEqual(['Brûle la cible']);
  });
  it('attaque sans effet', () => {
    expect(fx('Earthquake')).toEqual([]);
  });
});

it('moveTags', () => {
  expect(moveTags(gen.moves.get('Fire Fang').flags)).toEqual(['Contact', 'Morsure']);
  expect(moveTags(gen.moves.get('Boomburst').flags)).toEqual(['Son']);
});
```

- [ ] **Step 2: Lancer pour vérifier l'échec**

Run: `npx vitest run scripts/build-data/moveEffects.test.ts`
Expected : FAIL, module introuvable.

- [ ] **Step 3: Implémenter `scripts/build-data/moveEffects.ts`**

```ts
type Boosts = Partial<Record<string, number>>;
interface Secondary { chance?: number; status?: string; volatileStatus?: string; boosts?: Boosts; self?: { boosts?: Boosts } | null; }

export interface RawMove {
  category: 'Physical' | 'Special' | 'Status';
  priority: number;
  target: string;
  flags: Record<string, unknown>;
  secondary?: Secondary | null;
  secondaries?: Secondary[] | null;
  drain?: [number, number];
  recoil?: [number, number];
  heal?: [number, number];
  selfSwitch?: boolean | string;
  multihit?: number | [number, number];
  critRatio?: number;
  ohko?: boolean | string;
  boosts?: Boosts | null;
  self?: { boosts?: Boosts } | null;
  status?: string;
  volatileStatus?: string;
}

/** [infinitif, présent] */
const STATUS_FR: Record<string, [string, string]> = {
  brn: ['brûler', 'Brûle'], par: ['paralyser', 'Paralyse'], psn: ['empoisonner', 'Empoisonne'],
  tox: ['empoisonner gravement', 'Empoisonne gravement'], slp: ['endormir', 'Endort'], frz: ['geler', 'Gèle'],
  flinch: ['apeurer', 'Apeure'], confusion: ['rendre confuse', 'Rend confuse'],
};
const BOOST_FR: Record<string, string> = {
  atk: "l'Attaque", def: 'la Défense', spa: "l'Attaque Spéciale", spd: 'la Défense Spéciale',
  spe: 'la Vitesse', accuracy: 'la Précision', evasion: "l'Esquive",
};
const SELF_TARGETS = new Set(['self', 'adjacentAllyOrSelf', 'allySide', 'allies', 'allyTeam']);
const TAGS: [string, string][] = [
  ['contact', 'Contact'], ['bite', 'Morsure'], ['punch', 'Poing'], ['sound', 'Son'], ['slicing', 'Tranchant'],
  ['bullet', 'Projectile'], ['pulse', 'Aura'], ['wind', 'Vent'], ['powder', 'Poudre'], ['dance', 'Danse'],
];

const pct = ([n, d]: [number, number]) => `${Math.round((n / d) * 100)} %`;
const de = (verb: string) => (/^[aeiouéèh]/i.test(verb) ? `d'${verb}` : `de ${verb}`);

function boostPhrases(boosts: Boosts, who: string, infinitive: boolean): string[] {
  const byDelta = new Map<number, string[]>();
  for (const [stat, n] of Object.entries(boosts)) {
    if (!n || !BOOST_FR[stat]) continue;
    byDelta.set(n, [...(byDelta.get(n) ?? []), BOOST_FR[stat]]);
  }
  return [...byDelta].map(([n, stats]) => {
    const verb = n > 0 ? (infinitive ? 'augmenter' : 'Augmente') : (infinitive ? 'baisser' : 'Baisse');
    const k = Math.abs(n);
    return `${verb} ${stats.join(' et ')} ${who} de ${k} cran${k > 1 ? 's' : ''}`;
  });
}

function secondaryPhrases(s: Secondary): string[] {
  const chance = s.chance ?? 100;
  const wrap = (inf: string, conj: string) => (chance < 100 ? `${chance} % de chance ${de(inf)}` : conj);
  const out: string[] = [];
  for (const key of [s.status, s.volatileStatus]) {
    if (key && STATUS_FR[key]) out.push(wrap(`${STATUS_FR[key][0]} la cible`, `${STATUS_FR[key][1]} la cible`));
  }
  if (s.boosts) {
    const inf = boostPhrases(s.boosts, 'de la cible', true);
    const conj = boostPhrases(s.boosts, 'de la cible', false);
    inf.forEach((p, i) => out.push(wrap(p, conj[i])));
  }
  if (s.self?.boosts) {
    const inf = boostPhrases(s.self.boosts, 'du lanceur', true);
    const conj = boostPhrases(s.self.boosts, 'du lanceur', false);
    inf.forEach((p, i) => out.push(wrap(p, conj[i])));
  }
  return out;
}

export function describeMove(m: RawMove): string[] {
  const out: string[] = [];
  if (m.priority) out.push(`Priorité ${m.priority > 0 ? '+' : ''}${m.priority}`);
  if (m.category === 'Status') {
    for (const key of [m.status, m.volatileStatus]) {
      if (key && STATUS_FR[key]) out.push(`${STATUS_FR[key][1]} la cible`);
    }
  }
  if (m.boosts) out.push(...boostPhrases(m.boosts, SELF_TARGETS.has(m.target) ? 'du lanceur' : 'de la cible', false));
  if (m.self?.boosts) out.push(...boostPhrases(m.self.boosts, 'du lanceur', false));
  const secondaries = m.secondaries ?? (m.secondary ? [m.secondary] : []);
  for (const s of secondaries) out.push(...secondaryPhrases(s));
  if (m.drain) out.push(`Récupère ${pct(m.drain)} des dégâts infligés`);
  if (m.recoil) out.push(`Le lanceur subit ${pct(m.recoil)} des dégâts infligés en contrecoup`);
  if (m.heal) out.push(`Restaure ${pct(m.heal)} des PV max du lanceur`);
  if (m.selfSwitch) out.push("Le lanceur est remplacé après l'attaque");
  if (Array.isArray(m.multihit)) out.push(`Frappe ${m.multihit[0]} à ${m.multihit[1]} fois`);
  else if (m.multihit) out.push(`Frappe ${m.multihit} fois`);
  if (m.critRatio && m.critRatio >= 2) out.push('Taux de critique élevé');
  if (m.ohko) out.push('K.O. en un coup si elle touche');
  if (m.flags.recharge) out.push('Le lanceur doit se reposer au tour suivant');
  if (m.flags.charge) out.push("Se charge pendant un tour avant d'attaquer");
  return out;
}

export function moveTags(flags: Record<string, unknown>): string[] {
  return TAGS.filter(([flag]) => flags[flag]).map(([, label]) => label);
}
```

- [ ] **Step 4: Vérifier**

Run: `npx vitest run scripts/build-data/moveEffects.test.ts`
Expected : PASS. Si une phrase attendue diffère à cause des données réelles de Showdown (par exemple une chance d'effet différente), corrige **le test** en vérifiant d'abord la valeur avec `node -e "console.log(require('@pkmn/dex').Dex.forGen(9).moves.get('Crunch').secondary)"`, puis documente l'écart dans le message de commit.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(data): effets d'attaque générés en français"
```

---

### Task 9: Build des données, partie assemblage, écriture et validation

**Files:**
- Create: `scripts/build-data/assemble.ts`, `scripts/build-data/index.ts`
- Test: `scripts/build-data/assemble.test.ts`, `scripts/build-data/generated.test.ts`

**Interfaces:**
- Consumes: `French`, `buildFrench`, `CSV_FILES`, `parseCsv`, `describeMove`, `moveTags`, `RawMove`, `toId`, `TYPES`, types de `src/lib/types.ts`
- Produces:
  - `type ModdedDex = ReturnType<typeof Dex.forGen>`
  - `type RawRandbats` (format de `gen9randombattle.json`)
  - `ROLE_FR: Record<string, string>`
  - `interface Report { missing: string[]; errors: string[] }`
  - `assemble(dex: ModdedDex, fr: French, rawRb: RawRandbats, spriteUrl: (name: string) => string): Promise<{ data: GameData; learnsets: Learnsets; report: Report }>`
  - Fichiers `public/data/{pokemon,moves,abilities,items,randbats,learnsets}.json`

- [ ] **Step 1: Écrire le test en échec `scripts/build-data/assemble.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { Dex } from '@pkmn/dex';
import { assemble, type RawRandbats } from './assemble';
import type { French } from './french';

const fakeFr = (overrides: Partial<French> = {}): French => ({
  speciesName: (n) => ({ 443: 'Griknot', 444: 'Carmache', 445: 'Carchacrok' } as Record<number, string>)[n] ?? `FR${n}`,
  genus: () => 'Pokémon Test',
  formName: (id) => `FR-${id}`,
  moveName: (id) => `fr-${id}`,
  moveDesc: () => 'desc',
  abilityName: (id) => `fr-${id}`,
  abilityDesc: () => 'desc',
  itemName: (id) => `fr-${id}`,
  itemDesc: () => 'desc',
  ...overrides,
});

const rb: RawRandbats = {
  Garchomp: {
    level: 74, abilities: ['Rough Skin'], items: ['Loaded Dice'],
    roles: {
      'Setup Sweeper': { abilities: ['Rough Skin'], items: ['Loaded Dice'], teraTypes: ['Fire', 'Steel'], moves: ['Earthquake', 'Fire Fang', 'Scale Shot', 'Swords Dance'] },
      'Fast Support': { teraTypes: ['Steel'], moves: ['Earthquake', 'Outrage', 'Stealth Rock'], evs: { atk: 0 } },
    },
  },
};

const dex = Dex.forGen(9);
const sprite = (name: string) => `sprite:${name}`;

describe('assemble', () => {
  it('produit des données FR cohérentes', async () => {
    const { data, learnsets, report } = await assemble(dex, fakeFr(), rb, sprite);
    expect(report.errors).toEqual([]);
    const g = data.pokemon.garchomp;
    expect(g).toMatchObject({
      name: 'Carchacrok', nameEn: 'Garchomp', types: ['Dragon', 'Ground'], hiddenAbility: 'roughskin',
      abilities: ['sandveil'], prevo: 'gabite', evoLabel: 'N.48', inRandbats: true, gen: 4, sprite: 'sprite:Garchomp',
    });
    expect(g.formes[0]).toBe('garchomp');
    expect(data.pokemon.gabite.evos).toEqual(['garchomp']);
    expect(data.randbats.garchomp.level).toBe(74);
    expect(data.randbats.garchomp.roles.map((r) => r.name)).toEqual(['Nettoyeur à boost', 'Support rapide']);
    expect(data.randbats.garchomp.roles[1]).toMatchObject({ abilities: ['roughskin'], items: ['loadeddice'], evs: { atk: 0 } });
    expect(data.moves.firefang).toMatchObject({ name: 'fr-firefang', type: 'Fire', category: 'Physical', power: 65, accuracy: 95, tags: ['Contact', 'Morsure'] });
    expect(data.moves.swordsdance.accuracy).toBeNull();
    expect(learnsets.garchomp).toContain('earthquake');
    const gible = data.pokemon.gible;
    expect(gible.inRandbats).toBe(false);
    expect(gible.estimatedMoves.length).toBeGreaterThan(0);
    for (const id of gible.estimatedMoves) {
      const mv = data.moves[id];
      expect(['Dragon', 'Ground']).toContain(mv.type);
      expect(mv.category).not.toBe('Status');
    }
  });

  it('échoue si un élément Random Battle manque de traduction', async () => {
    const fr = fakeFr({ moveName: (id) => (id === 'outrage' ? undefined : `fr-${id}`) });
    const { report } = await assemble(dex, fr, rb, sprite);
    expect(report.errors.some((e) => e.includes('outrage'))).toBe(true);
  });

  it('échoue sur un rôle inconnu', async () => {
    const bad: RawRandbats = { Garchomp: { ...rb.Garchomp, roles: { 'Rôle Mystère': { moves: ['Earthquake'], teraTypes: [] } } } };
    const { report } = await assemble(dex, fakeFr(), bad, sprite);
    expect(report.errors.some((e) => e.includes('Rôle Mystère'))).toBe(true);
  });
});
```

- [ ] **Step 2: Lancer pour vérifier l'échec**

Run: `npx vitest run scripts/build-data/assemble.test.ts`
Expected : FAIL, module introuvable.

- [ ] **Step 3: Implémenter `scripts/build-data/assemble.ts`**

```ts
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

export async function assemble(
  dex: ModdedDex, fr: French, rawRb: RawRandbats, spriteUrl: (name: string) => string,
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
    abilities[ab.id] = { id: ab.id, name: name(fr.abilityName(ab.id), `ability:${ab.id}`, ab.name), nameEn: ab.name, description: fr.abilityDesc(ab.id) ?? '' };
  }

  // Objets
  const items: Record<string, ItemEntry> = {};
  for (const it of dex.items.all()) {
    if (!allowed(it)) continue;
    items[it.id] = { id: it.id, name: name(fr.itemName(it.id), `item:${it.id}`, it.name), nameEn: it.name, description: fr.itemDesc(it.id) ?? '' };
  }

  // Espèces
  const species = [...dex.species.all()].filter(allowed);
  const included = new Set(species.map((s) => s.id));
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
    const frName = s.forme ? fr.formName(s.id) : fr.speciesName(s.num);
    const base = dex.species.get(s.baseSpecies);
    const formes = [base.id, ...(base.otherFormes ?? []).map(toId)].filter((id) => included.has(id));
    pokemon[s.id] = {
      id: s.id,
      num: s.num,
      name: name(frName, `pokemon:${s.id}`, s.name),
      nameEn: s.name,
      types: s.types as TypeId[],
      baseStats: { ...s.baseStats },
      abilities: [s.abilities[0], s.abilities[1]].filter((a): a is string => !!a).map(toId),
      hiddenAbility: s.abilities.H ? toId(s.abilities.H) : null,
      heightm: s.heightm,
      weightkg: s.weightkg,
      genus: fr.genus(s.num) ?? '',
      gen: genOf(s.num),
      prevo: s.prevo && included.has(toId(s.prevo)) ? toId(s.prevo) : null,
      evos: (s.evos ?? []).map(toId).filter((id) => included.has(id)),
      evoLabel: evoLabel(s),
      formes: formes.length ? formes : [s.id],
      sprite: spriteUrl(s.name),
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
```


- [ ] **Step 4: Vérifier `assemble`**

Run: `npx vitest run scripts/build-data/assemble.test.ts`
Expected : PASS (peut prendre plusieurs secondes, car les learnsets sont parcourus pour toutes les espèces). En cas d'erreur de type sur `Species`/`Dex` (`import type { Dex, Species } from '@pkmn/dex'`), vérifie les noms exportés avec `node -e "console.log(Object.keys(require('@pkmn/dex')))"` et ajuste l'import.

- [ ] **Step 5: Implémenter `scripts/build-data/index.ts`**

```ts
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Dex } from '@pkmn/dex';
import { Sprites } from '@pkmn/img';
import { assemble, type RawRandbats } from './assemble';
import { parseCsv } from './csv';
import { buildFrench, CSV_FILES, type CsvTables } from './french';

const CACHE = '.cache/pokeapi';
const OUT = 'public/data';
const POKEAPI = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv';
const RANDBATS = 'https://pkmn.github.io/randbats/data/gen9randombattle.json';

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res.text();
}

async function cachedCsv(name: string): Promise<string> {
  const path = join(CACHE, `${name}.csv`);
  if (existsSync(path) && !process.env.REFRESH) return readFile(path, 'utf8');
  const text = await fetchText(`${POKEAPI}/${name}.csv`);
  await mkdir(CACHE, { recursive: true });
  await writeFile(path, text);
  return text;
}

async function main() {
  console.log('Téléchargement des CSV PokéAPI…');
  const tables: CsvTables = {};
  for (const name of CSV_FILES) tables[name] = parseCsv(await cachedCsv(name));
  console.log('Téléchargement des sets Random Battle…');
  const rawRb = JSON.parse(await fetchText(RANDBATS)) as RawRandbats;

  console.log('Assemblage…');
  const { data, learnsets, report } = await assemble(
    Dex.forGen(9), buildFrench(tables), rawRb, (name) => Sprites.getPokemon(name, { gen: 'gen5' }).url,
  );

  console.log(`Pokémon ${Object.keys(data.pokemon).length} · attaques ${Object.keys(data.moves).length} · talents ${Object.keys(data.abilities).length} · objets ${Object.keys(data.items).length} · Random Battle ${Object.keys(data.randbats).length}`);
  if (report.missing.length) {
    console.warn(`\n${report.missing.length} traduction(s) FR manquante(s), nom anglais conservé :`);
    for (const m of report.missing) console.warn(`  - ${m}`);
  }
  if (report.errors.length) {
    console.error(`\n${report.errors.length} erreur(s) bloquante(s) :`);
    for (const e of report.errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  await mkdir(OUT, { recursive: true });
  const files: Record<string, unknown> = { ...data, learnsets };
  for (const [name, value] of Object.entries(files)) {
    await writeFile(join(OUT, `${name}.json`), JSON.stringify(value));
  }
  console.log(`\nDonnées écrites dans ${OUT}/`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
```

- [ ] **Step 6: Écrire `scripts/build-data/generated.test.ts`**

Ce test vérifie les vrais fichiers générés. Il est ignoré si `npm run data` n'a pas été lancé.

```ts
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { GameData } from '../../src/lib/types';

const DIR = 'public/data';
const has = existsSync(join(DIR, 'pokemon.json'));
const read = <T,>(name: string): T => JSON.parse(readFileSync(join(DIR, `${name}.json`), 'utf8')) as T;

describe.skipIf(!has)('données générées', () => {
  const data: GameData = {
    pokemon: read('pokemon'), moves: read('moves'), abilities: read('abilities'), items: read('items'), randbats: read('randbats'),
  };

  it('contient les traductions attendues', () => {
    expect(data.pokemon.garchomp.name).toBe('Carchacrok');
    expect(data.moves.earthquake.name).toBe('Séisme');
    expect(data.abilities.levitate.name).toBe('Lévitation');
    expect(data.items.choicescarf.name).toBe('Mouchoir Choix');
  });

  it('chaque set Random Battle référence des éléments existants', () => {
    expect(Object.keys(data.randbats).length).toBeGreaterThan(400);
    for (const [id, entry] of Object.entries(data.randbats)) {
      expect(data.pokemon[id], id).toBeDefined();
      for (const role of entry.roles) {
        for (const m of role.moves) expect(data.moves[m], `${id} ${m}`).toBeDefined();
        for (const a of role.abilities) expect(data.abilities[a], `${id} ${a}`).toBeDefined();
        for (const i of role.items) expect(data.items[i], `${id} ${i}`).toBeDefined();
      }
    }
  });
});
```

- [ ] **Step 7: Générer les vraies données et vérifier**

Run: `npm run data`
Expected : un compteur du type `Pokémon ~1350 · attaques ~850 · … · Random Battle ~509`, la liste des traductions manquantes (hors Random Battle, non bloquante) et `Données écrites dans public/data/`. **Aucune erreur bloquante.** Si une erreur bloquante apparaît, par exemple une forme ou un rôle nouveau, ajoute l'entrée dans `FORM_OVERRIDES` ou `ROLE_FR` en cherchant l'identifiant PokéAPI dans `.cache/pokeapi/pokemon_forms.csv`, puis relance.

Run: `npm test`
Expected : tout passe, y compris `generated.test.ts`.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat(data): assemblage des données FR, validation et écriture dans public/data"
```

---

### Task 10: Chargement, état, infobulles et coquille de l'application

**Files:**
- Create: `src/data/loadData.ts`, `src/hooks/useMatchupState.ts`, `src/components/TypeBadge.tsx`, `src/components/Tooltip.tsx`
- Modify: `src/App.tsx` (remplacement complet)
- Test: `src/data/loadData.test.ts`, `src/components/Tooltip.test.tsx`

**Interfaces:**
- Consumes: `GameData`, `Learnsets`, `MatchupState`, `MatchupAction`, `matchupReducer`, `loadState`, `saveState`, `TYPE_INFO`, `CATEGORY_FR`, `TYPE_ABILITY_TEXT`, `fixture`
- Produces:
  - `loadGameData(base?: string, fetchFn?: typeof fetch): Promise<GameData>`, `loadLearnsets(base?: string, fetchFn?: typeof fetch): Promise<Learnsets>`
  - `useMatchupState(data: GameData, storage?: Storage): readonly [MatchupState, Dispatch<MatchupAction>]`
  - `<TypeBadge type suffix? onClick? active? />`
  - `type InfoRef = { kind: 'move' | 'ability' | 'item'; id: string }`, `<TooltipProvider data>`, `useTooltip(): { pin(ref: InfoRef): void; unpin(): void }`, `<Info kind id pinOnClick? className?>children</Info>`, `<InfoCard kind id />`
  - `App` : écran de chargement, écran d'erreur « Données indisponibles » + « Réessayer », puis `<MatchupScreen data />` (Task 12). En attendant la Task 12, `App` affiche le nombre de Pokémon chargés.

- [ ] **Step 1: Écrire les tests en échec**

`src/data/loadData.test.ts` :
```ts
import { expect, it } from 'vitest';
import { loadGameData } from './loadData';

const okFetch = (async (url: string) => {
  const name = String(url).split('/').pop()!.replace('.json', '');
  return new Response(JSON.stringify({ [name]: true }), { status: 200 });
}) as unknown as typeof fetch;

it('charge les 5 fichiers depuis base/data', async () => {
  const data = await loadGameData('/PokeHelper/', okFetch);
  expect(data.pokemon).toEqual({ pokemon: true });
  expect(data.randbats).toEqual({ randbats: true });
});

it('échoue avec un message clair', async () => {
  const badFetch = (async () => new Response('', { status: 404 })) as unknown as typeof fetch;
  await expect(loadGameData('/', badFetch)).rejects.toThrow('pokemon.json : HTTP 404');
});
```

`src/components/Tooltip.test.tsx` :
```tsx
// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Info, TooltipProvider } from './Tooltip';
import { fixture } from '../test/fixture';

afterEach(cleanup);

const setup = () => render(
  <TooltipProvider data={fixture}>
    <Info kind="move" id="firefang">Crocs Feu</Info>
    <Info kind="ability" id="levitate">Lévitation</Info>
  </TooltipProvider>,
);

it('affiche la fiche de l’attaque au survol', () => {
  setup();
  fireEvent.mouseEnter(screen.getByText('Crocs Feu'));
  expect(screen.getByText('95 %')).toBeTruthy();
  expect(screen.getByText('Morsure')).toBeTruthy();
  expect(screen.getByText(/10 % de chance de brûler la cible/)).toBeTruthy();
  fireEvent.mouseLeave(screen.getByText('Crocs Feu'));
  expect(screen.queryByText('95 %')).toBeNull();
});

it('épingle au clic et ferme avec Échap', () => {
  setup();
  fireEvent.click(screen.getByText('Lévitation'));
  expect(screen.getByText('Modifie le calcul des types')).toBeTruthy();
  expect(screen.getByText(/Archéodong/)).toBeTruthy();
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(screen.queryByText('Modifie le calcul des types')).toBeNull();
});
```

- [ ] **Step 2: Lancer pour vérifier l'échec**

Run: `npx vitest run src/data src/components`
Expected : FAIL, modules introuvables.

- [ ] **Step 3: Implémenter `src/data/loadData.ts`**

```ts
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
```

- [ ] **Step 4: Implémenter `src/hooks/useMatchupState.ts`**

```ts
import { useEffect, useReducer, type Dispatch } from 'react';
import { loadState, matchupReducer, saveState, type MatchupAction, type MatchupState } from '../lib/matchupState';
import type { GameData } from '../lib/types';

export function useMatchupState(data: GameData, storage: Storage = window.localStorage): readonly [MatchupState, Dispatch<MatchupAction>] {
  const [state, dispatch] = useReducer(matchupReducer, undefined, () => loadState(storage, data));
  useEffect(() => saveState(storage, state), [state, storage]);
  return [state, dispatch] as const;
}
```

- [ ] **Step 5: Implémenter `src/components/TypeBadge.tsx`**

```tsx
import { TYPE_INFO } from '../lib/typeInfo';
import type { TeraType } from '../lib/types';

interface Props { type: TeraType; suffix?: string; onClick?: () => void; active?: boolean; }

export function TypeBadge({ type, suffix, onClick, active }: Props) {
  const info = TYPE_INFO[type];
  const cls = `type-badge${active === false ? ' dim' : ''}`;
  const label = suffix ? `${info.name} ${suffix}` : info.name;
  if (onClick) {
    return <button type="button" className={cls} style={{ background: info.color }} onClick={onClick} aria-pressed={active}>{label}</button>;
  }
  return <span className={cls} style={{ background: info.color }}>{label}</span>;
}
```

- [ ] **Step 6: Implémenter `src/components/Tooltip.tsx`**

```tsx
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { TYPE_ABILITY_TEXT } from '../lib/abilityEffects';
import { CATEGORY_FR } from '../lib/typeInfo';
import type { GameData } from '../lib/types';
import { TypeBadge } from './TypeBadge';

export type InfoRef = { kind: 'move' | 'ability' | 'item'; id: string };

interface Ctx { data: GameData; pinned: InfoRef | null; setPinned: (r: InfoRef | null) => void; }
const TooltipContext = createContext<Ctx | null>(null);

function useCtx(): Ctx {
  const ctx = useContext(TooltipContext);
  if (!ctx) throw new Error('TooltipProvider manquant');
  return ctx;
}

export function TooltipProvider({ data, children }: { data: GameData; children: ReactNode }) {
  const [pinned, setPinned] = useState<InfoRef | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPinned(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <TooltipContext.Provider value={{ data, pinned, setPinned }}>
      {children}
      {pinned && (
        <div className="pinned-tip" role="dialog" aria-label="Infobulle épinglée">
          <button type="button" className="close" aria-label="Fermer" onClick={() => setPinned(null)}>✕</button>
          <InfoCard kind={pinned.kind} id={pinned.id} />
        </div>
      )}
    </TooltipContext.Provider>
  );
}

export function useTooltip() {
  const { setPinned } = useCtx();
  return { pin: (ref: InfoRef) => setPinned(ref), unpin: () => setPinned(null) };
}

interface InfoProps { kind: InfoRef['kind']; id: string; children: ReactNode; pinOnClick?: boolean; className?: string; }

export function Info({ kind, id, children, pinOnClick = true, className }: InfoProps) {
  const { pinned, setPinned } = useCtx();
  const [hover, setHover] = useState(false);
  const isPinned = pinned?.kind === kind && pinned.id === id;
  return (
    <span
      className={`info ${className ?? ''}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={pinOnClick ? (e) => { e.stopPropagation(); setPinned(isPinned ? null : { kind, id }); } : undefined}
    >
      {children}
      {hover && !isPinned && <span className="tip"><InfoCard kind={kind} id={id} /></span>}
    </span>
  );
}

export function InfoCard({ kind, id }: InfoRef) {
  const { data } = useCtx();
  if (kind === 'move') {
    const mv = data.moves[id];
    if (!mv) return null;
    return (
      <span className="info-card" style={{ display: 'block' }}>
        <span className="info-title"><b>{mv.name}</b><TypeBadge type={mv.type} /><span className={`cat cat-${mv.category}`}>{CATEGORY_FR[mv.category]}</span></span>
        <span className="kv">
          <div><small>Puissance</small>{mv.power || '—'}</div>
          <div><small>Précision</small>{mv.accuracy === null ? '—' : `${mv.accuracy} %`}</div>
          <div><small>PP</small>{mv.pp}</div>
          <div><small>Priorité</small>{mv.priority > 0 ? `+${mv.priority}` : mv.priority}</div>
        </span>
        {mv.tags.length > 0 && <span style={{ display: 'block' }}>{mv.tags.map((t) => <span key={t} className="tag">{t}</span>)}</span>}
        {mv.effects.length > 0 && <span className="fx" style={{ display: 'block' }}><b>Effets :</b> {mv.effects.join(' · ')}</span>}
        {mv.description && <span className="fx muted" style={{ display: 'block' }}>« {mv.description} »</span>}
      </span>
    );
  }
  if (kind === 'ability') {
    const ab = data.abilities[id];
    if (!ab) return null;
    const precise = TYPE_ABILITY_TEXT[id];
    const holders = Object.entries(data.randbats)
      .filter(([, rb]) => rb.roles.some((r) => r.abilities.includes(id)))
      .map(([pid]) => data.pokemon[pid]?.name)
      .filter(Boolean)
      .slice(0, 8);
    return (
      <span className="info-card" style={{ display: 'block' }}>
        <span className="info-title"><b>{ab.name}</b></span>
        {precise && <span style={{ display: 'block', marginTop: 4 }}><span className="tag">Modifie le calcul des types</span> {precise}</span>}
        {ab.description && <span className="fx muted" style={{ display: 'block' }}>« {ab.description} »</span>}
        {holders.length > 0 && <span className="fx muted" style={{ display: 'block' }}>En Random Battle : {holders.join(', ')}</span>}
      </span>
    );
  }
  const it = data.items[id];
  if (!it) return null;
  return (
    <span className="info-card" style={{ display: 'block' }}>
      <span className="info-title"><b>{it.name}</b></span>
      {it.description && <span className="fx muted" style={{ display: 'block' }}>{it.description}</span>}
    </span>
  );
}
```

- [ ] **Step 7: Remplacer `src/App.tsx`**

```tsx
import { useEffect, useState } from 'react';
import { loadGameData } from './data/loadData';
import type { GameData } from './lib/types';
import { TooltipProvider } from './components/Tooltip';

export default function App() {
  const [data, setData] = useState<GameData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setError(null);
    loadGameData().then(setData).catch((e: Error) => setError(e.message));
  }, [attempt]);

  if (error) {
    return (
      <div className="fullscreen">
        <h1>Données indisponibles</h1>
        <p className="muted">{error}</p>
        <button type="button" className="btn" onClick={() => setAttempt((a) => a + 1)}>Réessayer</button>
      </div>
    );
  }
  if (!data) return <div className="fullscreen muted">Chargement des données…</div>;
  return (
    <TooltipProvider data={data}>
      <div className="fullscreen">{Object.keys(data.pokemon).length} Pokémon chargés</div>
    </TooltipProvider>
  );
}
```

- [ ] **Step 8: Vérifier**

Run: `npm test`
Expected : PASS.

Run: `npm run build`
Expected : build sans erreur TypeScript.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat(ui): chargement des données, état persistant et infobulles"
```

---

### Task 11: Recherche rapide (Ctrl+K)

**Files:**
- Create: `src/components/SearchPalette.tsx`
- Test: `src/components/SearchPalette.test.tsx`

**Interfaces:**
- Consumes: `search`, `SearchEntry`, `SearchResult`, `buildIndex`, `useTooltip`, `TooltipProvider`, `SideKey`, `fixture`
- Produces: `<SearchPalette index onAssign={(id: string, side: SideKey) => void} onOpenPokemon={(id: string) => void} />`

- [ ] **Step 1: Écrire le test en échec `src/components/SearchPalette.test.tsx`**

```tsx
// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SearchPalette } from './SearchPalette';
import { TooltipProvider } from './Tooltip';
import { buildIndex } from '../lib/search';
import { fixture } from '../test/fixture';

afterEach(cleanup);

function setup() {
  const onAssign = vi.fn();
  const onOpenPokemon = vi.fn();
  render(
    <TooltipProvider data={fixture}>
      <SearchPalette index={buildIndex(fixture)} onAssign={onAssign} onOpenPokemon={onOpenPokemon} />
    </TooltipProvider>,
  );
  const input = screen.getByRole('combobox') as HTMLInputElement;
  return { input, onAssign, onOpenPokemon };
}

it('Entrée place en adversaire, Maj+Entrée en moi', () => {
  const { input, onAssign } = setup();
  fireEvent.change(input, { target: { value: 'carc' } });
  expect(screen.getByText('Carchacrok')).toBeTruthy();
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(onAssign).toHaveBeenLastCalledWith('garchomp', 'them');
  expect(input.value).toBe('');
  fireEvent.change(input, { target: { value: 'corv' } });
  fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
  expect(onAssign).toHaveBeenLastCalledWith('corviknight', 'me');
});

it('Ctrl+Entrée ouvre la fiche et les flèches naviguent', () => {
  const { input, onOpenPokemon } = setup();
  fireEvent.change(input, { target: { value: 'ca' } });
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  fireEvent.keyDown(input, { key: 'Enter', ctrlKey: true });
  expect(onOpenPokemon).toHaveBeenCalledTimes(1);
  expect(onOpenPokemon.mock.calls[0][0]).not.toBe('garchomp');
});

it('Ctrl+K donne le focus', () => {
  const { input } = setup();
  fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
  expect(document.activeElement).toBe(input);
});

it('un résultat attaque épingle son infobulle', () => {
  const { input } = setup();
  fireEvent.change(input, { target: { value: 'crocs' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(screen.getByRole('dialog', { name: 'Infobulle épinglée' })).toBeTruthy();
});

it('affiche « Aucun résultat »', () => {
  const { input } = setup();
  fireEvent.change(input, { target: { value: 'zzzz' } });
  expect(screen.getByText('Aucun résultat')).toBeTruthy();
});
```

- [ ] **Step 2: Lancer pour vérifier l'échec**

Run: `npx vitest run src/components/SearchPalette.test.tsx`
Expected : FAIL, module introuvable.

- [ ] **Step 3: Implémenter `src/components/SearchPalette.tsx`**

```tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import type { SideKey } from '../lib/matchupState';
import { search, type SearchEntry, type SearchResult } from '../lib/search';
import { useTooltip } from './Tooltip';

interface Props {
  index: SearchEntry[];
  onAssign: (id: string, side: SideKey) => void;
  onOpenPokemon: (id: string) => void;
}

const KIND_LABEL = { pokemon: 'Pokémon', move: 'Attaque', ability: 'Talent' } as const;

export function SearchPalette({ index, onAssign, onOpenPokemon }: Props) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { pin } = useTooltip();
  const results = useMemo(() => search(index, query, 10), [index, query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function choose(r: SearchResult, mods: { shiftKey: boolean; ctrlKey: boolean; metaKey: boolean }) {
    if (r.kind === 'pokemon') {
      if (mods.ctrlKey || mods.metaKey) onOpenPokemon(r.id);
      else onAssign(r.id, mods.shiftKey ? 'me' : 'them');
    } else {
      pin({ kind: r.kind, id: r.id });
    }
    setQuery('');
    setSelected(0);
    setOpen(false);
    inputRef.current?.blur();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelected((s) => Math.min(s + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelected((s) => Math.max(s - 1, 0)); }
    else if (e.key === 'Enter' && results[selected]) { e.preventDefault(); choose(results[selected], e); }
    else if (e.key === 'Escape') { setQuery(''); setOpen(false); inputRef.current?.blur(); }
  }

  return (
    <div className="search">
      <input
        ref={inputRef}
        role="combobox"
        aria-expanded={open && !!query}
        aria-controls="search-results"
        placeholder="Rechercher un Pokémon, une attaque, un talent…   Entrée = adversaire · Maj+Entrée = moi · Ctrl+Entrée = fiche"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setSelected(0); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {open && query.trim() && (
        <ul className="results" id="search-results" role="listbox">
          {results.length === 0 && <li className="muted">Aucun résultat</li>}
          {results.map((r, i) => (
            <li
              key={`${r.kind}:${r.id}`}
              role="option"
              aria-selected={i === selected}
              className={i === selected ? 'sel' : ''}
              onMouseEnter={() => setSelected(i)}
              onMouseDown={(e) => { e.preventDefault(); choose(r, e); }}
            >
              <span>{r.label}</span>
              <span className="kind">{KIND_LABEL[r.kind]}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Vérifier**

Run: `npx vitest run src/components/SearchPalette.test.tsx`
Expected : PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(ui): recherche rapide au clavier (Ctrl+K)"
```

---

### Task 12: Écran Matchup

**Files:**
- Create: `src/components/PokemonCard.tsx`, `src/components/SpeedBanner.tsx`, `src/components/MoveList.tsx`, `src/components/DefenseSummary.tsx`, `src/components/MatchupScreen.tsx`
- Modify: `src/App.tsx` (afficher `MatchupScreen`)
- Test: `src/components/MoveList.test.tsx`, `src/components/MatchupScreen.test.tsx`

**Interfaces:**
- Consumes: `computeMatchup`, `SideView`, `AttackView`, `MatchupAction`, `SideKey`, `Side`, `SpeedComparison`, `DefenseSummary` (type), `formatMult`, `TypeBadge`, `Info`, `SearchPalette`, `buildIndex`, `useMatchupState`, `TYPES`, `TERA_TYPES`, `TYPE_INFO`, `STAT_KEYS`, `STAT_LABELS`, `CATEGORY_FR`
- Produces:
  - `<PokemonCard label sideKey side view data dispatch onOpen />`
  - `<SpeedBanner speed meName themName />`
  - `<MoveList title attack data pinnable? pinned? onTogglePin? onShowAll? emptyText />`
  - `<DefenseSummaryCard title summary warnNames />`
  - `<MatchupScreen data storage? onOpenPokemon? />`. Le panneau fiche est branché à la Task 13 ; ici `MatchupScreen` gère un `panelId` et n'affiche rien pour l'instant.

- [ ] **Step 1: Écrire les tests en échec**

`src/components/MoveList.test.tsx` :
```tsx
// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MoveList } from './MoveList';
import { TooltipProvider } from './Tooltip';
import { fixture } from '../test/fixture';

afterEach(cleanup);

const attack = {
  damaging: [{ moveId: 'firefang', multiplier: 2 }, { moveId: 'earthquake', multiplier: 0 }],
  status: ['swordsdance'],
  hiddenCount: 0,
};

it('colore selon le multiplicateur et liste le statut', () => {
  render(<TooltipProvider data={fixture}><MoveList title="Ses attaques" attack={attack} data={fixture} emptyText="—" /></TooltipProvider>);
  const fang = screen.getByText('Crocs Feu').closest('li')!;
  expect(fang.className).toContain('m-high');
  expect(fang.textContent).toContain('×2');
  expect(screen.getByText('Séisme').closest('li')!.className).toContain('m0');
  expect(screen.getByText('Danse-Lames')).toBeTruthy();
});

it('épingle au clic quand pinnable', () => {
  const onTogglePin = vi.fn();
  render(<TooltipProvider data={fixture}><MoveList title="Tes attaques" attack={attack} data={fixture} pinnable pinned={[]} onTogglePin={onTogglePin} emptyText="—" /></TooltipProvider>);
  fireEvent.click(screen.getByText('Crocs Feu').closest('li')!);
  expect(onTogglePin).toHaveBeenCalledWith('firefang');
});

it('affiche le lien « tout afficher » quand des attaques sont masquées', () => {
  const onShowAll = vi.fn();
  render(<TooltipProvider data={fixture}><MoveList title="Tes attaques" attack={{ ...attack, hiddenCount: 3 }} data={fixture} pinnable pinned={['firefang']} onShowAll={onShowAll} emptyText="—" /></TooltipProvider>);
  fireEvent.click(screen.getByText('Tout afficher (3 masquées)'));
  expect(onShowAll).toHaveBeenCalled();
});

it('affiche le texte vide sans données', () => {
  render(<TooltipProvider data={fixture}><MoveList title="X" attack={null} data={fixture} emptyText="Choisis les deux Pokémon" /></TooltipProvider>);
  expect(screen.getByText('Choisis les deux Pokémon')).toBeTruthy();
});
```

`src/components/MatchupScreen.test.tsx` :
```tsx
// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MatchupScreen } from './MatchupScreen';
import { TooltipProvider } from './Tooltip';
import { fixture } from '../test/fixture';

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

function pick(query: string, shift = false) {
  const input = screen.getByRole('combobox');
  fireEvent.change(input, { target: { value: query } });
  fireEvent.keyDown(input, { key: 'Enter', shiftKey: shift });
}

it('Corvaillus (moi) contre Carchacrok (adversaire)', () => {
  render(<TooltipProvider data={fixture}><MatchupScreen data={fixture} /></TooltipProvider>);
  pick('corv', true);
  pick('garch');
  const me = screen.getByRole('region', { name: 'Moi' });
  const them = screen.getByRole('region', { name: 'Adversaire' });
  expect(within(me).getByText('Corvaillus')).toBeTruthy();
  expect(within(them).getByText('Carchacrok')).toBeTruthy();
  expect(screen.getByText(/Carchacrok est plus rapide \(194 contre 161\)/)).toBeTruthy();
  const theirMoves = screen.getByRole('region', { name: 'Ses attaques possibles → sur toi' });
  expect(within(theirMoves).getByText('Crocs Feu').closest('li')!.textContent).toContain('×2');
  const theirDefense = screen.getByRole('region', { name: 'Sa défense' });
  expect(within(theirDefense).getByText('Glace ×4')).toBeTruthy();
});

it('le Téra adverse recalcule sa défense', () => {
  render(<TooltipProvider data={fixture}><MatchupScreen data={fixture} /></TooltipProvider>);
  pick('garch');
  const them = screen.getByRole('region', { name: 'Adversaire' });
  fireEvent.change(within(them).getByLabelText('Téra'), { target: { value: 'Steel' } });
  const theirDefense = screen.getByRole('region', { name: 'Sa défense' });
  expect(within(theirDefense).queryByText('Glace ×4')).toBeNull();
  expect(within(theirDefense).getByText('Feu ×2')).toBeTruthy();
});

it('mode types manuels', () => {
  render(<TooltipProvider data={fixture}><MatchupScreen data={fixture} /></TooltipProvider>);
  const them = screen.getByRole('region', { name: 'Adversaire' });
  fireEvent.click(within(them).getByText('Types manuels'));
  fireEvent.click(within(them).getByRole('button', { name: 'Eau' }));
  fireEvent.click(within(them).getByRole('button', { name: 'Vol' }));
  const theirDefense = screen.getByRole('region', { name: 'Sa défense' });
  expect(within(theirDefense).getByText('Électrik ×4')).toBeTruthy();
});
```

- [ ] **Step 2: Lancer pour vérifier l'échec**

Run: `npx vitest run src/components/MoveList.test.tsx src/components/MatchupScreen.test.tsx`
Expected : FAIL, modules introuvables.

- [ ] **Step 3: Implémenter `src/components/MoveList.tsx`**

```tsx
import type { AttackView } from '../lib/matchup';
import { formatMult } from '../lib/format';
import { CATEGORY_FR } from '../lib/typeInfo';
import type { GameData } from '../lib/types';
import { Info } from './Tooltip';

interface Props {
  title: string;
  attack: AttackView | null;
  data: GameData;
  pinnable?: boolean;
  pinned?: string[];
  onTogglePin?: (moveId: string) => void;
  onShowAll?: () => void;
  emptyText: string;
}

function multClass(m: number): string {
  if (m === 0) return 'm0';
  if (m >= 4) return 'm-x4';
  if (m > 1) return 'm-high';
  if (m < 1) return 'm-low';
  return 'm1';
}

export function MoveList({ title, attack, data, pinnable = false, pinned = [], onTogglePin, onShowAll, emptyText }: Props) {
  return (
    <section className="card" aria-label={title}>
      <span className="lbl">{title}</span>
      {!attack ? <div className="note">{emptyText}</div> : (
        <>
          <ul className="moves">
            {attack.damaging.map(({ moveId, multiplier }) => {
              const mv = data.moves[moveId];
              const isPinned = pinned.includes(moveId);
              return (
                <li
                  key={moveId}
                  className={`move-line ${multClass(multiplier)}${pinnable ? ' pinnable' : ''}${isPinned ? ' pinned' : ''}`}
                  onClick={pinnable ? () => onTogglePin?.(moveId) : undefined}
                  title={pinnable ? (isPinned ? 'Retirer de mes attaques' : 'Marquer comme une de mes attaques') : undefined}
                >
                  <span><Info kind="move" id={moveId} pinOnClick={!pinnable}>{mv.name}</Info>{isPinned ? ' 📌' : ''}</span>
                  <span className={`cat cat-${mv.category}`}>{CATEGORY_FR[mv.category]}</span>
                  <span className="muted">{mv.power || '—'}</span>
                  <span className="mult">{formatMult(multiplier)}</span>
                </li>
              );
            })}
          </ul>
          {attack.status.length > 0 && (
            <div className="note">
              Statut :{' '}
              {attack.status.map((id, i) => (
                <span key={id}>
                  {i > 0 && ', '}
                  <span
                    className={pinnable ? 'pinnable' : undefined}
                    onClick={pinnable ? () => onTogglePin?.(id) : undefined}
                  >
                    <Info kind="move" id={id} pinOnClick={!pinnable}>{data.moves[id].name}</Info>{pinned.includes(id) ? ' 📌' : ''}
                  </span>
                </span>
              ))}
            </div>
          )}
          {attack.hiddenCount > 0 && (
            <button type="button" className="link note" onClick={onShowAll}>Tout afficher ({attack.hiddenCount} masquées)</button>
          )}
          {pinnable && pinned.length === 0 && (
            <div className="note">Clique sur tes vraies attaques (4 max) pour masquer les autres.</div>
          )}
        </>
      )}
    </section>
  );
}
```

- [ ] **Step 4: Implémenter `src/components/DefenseSummary.tsx` et `src/components/SpeedBanner.tsx`**

`src/components/DefenseSummary.tsx` :
```tsx
import type { DefenseSummary } from '../lib/defense';
import { formatMult } from '../lib/format';
import { TypeBadge } from './TypeBadge';

interface Props { title: string; summary: DefenseSummary | null; warnNames: string[]; }

export function DefenseSummaryCard({ title, summary, warnNames }: Props) {
  return (
    <section className="card" aria-label={title}>
      <span className="lbl">{title}</span>
      {!summary ? <div className="note">—</div> : (
        <>
          <div className="def-row"><span>Faible</span>{summary.weak.length ? summary.weak.map((w) => <TypeBadge key={w.type} type={w.type} suffix={formatMult(w.mult)} />) : <span className="muted">aucune</span>}</div>
          <div className="def-row"><span>Résiste</span>{summary.resist.length ? summary.resist.map((r) => <TypeBadge key={r.type} type={r.type} suffix={formatMult(r.mult)} />) : <span className="muted">aucune</span>}</div>
          <div className="def-row"><span>Immunisé</span>{summary.immune.length ? summary.immune.map((t) => <TypeBadge key={t} type={t} />) : <span className="muted">aucune</span>}</div>
          {warnNames.length > 0 && <div className="note warn">⚠ Talent possible qui change ce calcul : {warnNames.join(', ')}. Clique dessus sur la carte pour l'appliquer.</div>}
        </>
      )}
    </section>
  );
}
```

`src/components/SpeedBanner.tsx` :
```tsx
import type { SpeedComparison } from '../lib/speed';

export function SpeedBanner({ speed, meName, themName }: { speed: SpeedComparison; meName: string; themName: string }) {
  const text = speed.result === 'faster'
    ? `⚡ ${meName} est plus rapide (${speed.mine} contre ${speed.theirs})`
    : speed.result === 'slower'
      ? `⚡ ${themName} est plus rapide (${speed.theirs} contre ${speed.mine})`
      : `⚖ Égalité de vitesse (${speed.mine}) : 50/50`;
  return (
    <div className="speed" role="status">
      {text}
      {speed.notes.length > 0 && <small>{speed.notes.join(' · ')}</small>}
    </div>
  );
}
```

- [ ] **Step 5: Implémenter `src/components/PokemonCard.tsx`**

```tsx
import type { Dispatch } from 'react';
import type { SideView } from '../lib/matchup';
import type { MatchupAction, Side, SideKey } from '../lib/matchupState';
import { STAT_KEYS, STAT_LABELS, TERA_TYPES, TYPE_INFO, TYPES } from '../lib/typeInfo';
import type { GameData, TeraType, TypeId } from '../lib/types';
import { Info } from './Tooltip';
import { TypeBadge } from './TypeBadge';

interface Props {
  label: string;
  sideKey: SideKey;
  side: Side;
  view: SideView;
  data: GameData;
  dispatch: Dispatch<MatchupAction>;
  onOpen: (pokemonId: string) => void;
}

export function PokemonCard({ label, sideKey, side, view, data, dispatch, onOpen }: Props) {
  const manual = side.manualTypes !== null;

  function toggleManualType(t: TypeId) {
    const cur = side.manualTypes ?? [];
    const next = cur.includes(t) ? cur.filter((x) => x !== t) : cur.length >= 2 ? [cur[0], t] : [...cur, t];
    dispatch({ type: 'setManualTypes', side: sideKey, types: next });
  }

  return (
    <section className="card" aria-label={label}>
      <div className="card-head">
        <span className="lbl">{label}</span>
        <button type="button" className="link" onClick={() => dispatch({ type: 'setManualTypes', side: sideKey, types: manual ? null : [] })}>
          {manual ? 'Revenir au Pokémon' : 'Types manuels'}
        </button>
      </div>

      {manual && (
        <div>
          {TYPES.map((t) => (
            <TypeBadge key={t} type={t} active={side.manualTypes!.includes(t)} onClick={() => toggleManualType(t)} />
          ))}
          <div className="note">Choisis 1 ou 2 types.</div>
        </div>
      )}

      {!manual && !view.pokemon && <div className="note">Cherche un Pokémon avec <span className="kbd">Ctrl K</span>.</div>}

      {!manual && view.pokemon && view.set && view.stats && (
        <>
          <div className="pk">
            <img className="sprite" src={view.pokemon.sprite} alt="" loading="lazy" onError={(e) => { (e.currentTarget as HTMLImageElement).style.visibility = 'hidden'; }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <button type="button" className="pk-name" onClick={() => onOpen(view.pokemon!.id)}>{view.pokemon.name}</button>
              <span className="pk-level">N.{view.set.level}{view.set.estimated ? ' · hors Random Battle' : ''}</span>
              <div>{view.pokemon.types.map((t) => <TypeBadge key={t} type={t} />)}</div>
            </div>
            <label className="tera">
              <select
                aria-label="Téra"
                value={side.tera ?? ''}
                onChange={(e) => dispatch({ type: 'setTera', side: sideKey, tera: (e.target.value || null) as TeraType | null })}
              >
                <option value="">Téra : aucun</option>
                {TERA_TYPES.map((t) => (
                  <option key={t} value={t}>{view.set!.teraTypes.includes(t) ? '★ ' : ''}{TYPE_INFO[t].name}</option>
                ))}
              </select>
            </label>
          </div>

          <span className="lbl">{view.possibleAbilities.length > 1 ? 'Talents possibles' : 'Talent'}</span>
          {view.possibleAbilities.map((a) => (
            <button
              key={a}
              type="button"
              className={`chip${view.activeAbility === a ? ' active' : ''}`}
              onClick={() => dispatch({ type: 'toggleAbility', side: sideKey, abilityId: a })}
            >
              <Info kind="ability" id={a} pinOnClick={false}>{data.abilities[a]?.name ?? a}</Info>
              {view.warnAbilities.includes(a) && <span className="warn"> ⚠</span>}
            </button>
          ))}

          {view.set.items.length > 0 && (
            <>
              <span className="lbl">Objets possibles</span>
              {view.set.items.map((i) => <span key={i} className="chip"><Info kind="item" id={i}>{data.items[i]?.name ?? i}</Info></span>)}
            </>
          )}

          <span className="lbl">Stats au N.{view.set.level}</span>
          <div className="statline">
            {STAT_KEYS.map((k, i) => (
              <span key={k}>{i > 0 && ' · '}{STAT_LABELS[k]} <b>{view.stats![k]}</b></span>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
```

- [ ] **Step 6: Implémenter `src/components/MatchupScreen.tsx`**

```tsx
import { useMemo, useState } from 'react';
import { useMatchupState } from '../hooks/useMatchupState';
import { computeMatchup } from '../lib/matchup';
import { buildIndex } from '../lib/search';
import type { GameData } from '../lib/types';
import { DefenseSummaryCard } from './DefenseSummary';
import { MoveList } from './MoveList';
import { PokemonCard } from './PokemonCard';
import { SearchPalette } from './SearchPalette';
import { SpeedBanner } from './SpeedBanner';

interface Props { data: GameData; storage?: Storage; }

export function MatchupScreen({ data, storage }: Props) {
  const [state, dispatch] = useMatchupState(data, storage);
  const index = useMemo(() => buildIndex(data), [data]);
  const view = useMemo(() => computeMatchup(data, state), [data, state]);
  const [panelId, setPanelId] = useState<string | null>(null);
  const meName = view.me.pokemon?.name ?? 'Toi';
  const themName = view.them.pokemon?.name ?? "L'adversaire";
  const abilityNames = (ids: string[]) => ids.map((a) => data.abilities[a]?.name ?? a);
  void panelId; // branché à la Task 13

  return (
    <div className="app">
      <header className="topbar">
        <span className="logo">PokeHelper</span>
        <SearchPalette index={index} onAssign={(id, side) => dispatch({ type: 'assign', side, pokemonId: id })} onOpenPokemon={setPanelId} />
        <button type="button" className="btn" title="Échanger les deux côtés" onClick={() => dispatch({ type: 'swap' })}>⇄</button>
      </header>

      <div className="grid2">
        <PokemonCard label="Moi" sideKey="me" side={state.me} view={view.me} data={data} dispatch={dispatch} onOpen={setPanelId} />
        <PokemonCard label="Adversaire" sideKey="them" side={state.them} view={view.them} data={data} dispatch={dispatch} onOpen={setPanelId} />
      </div>

      {view.speed && <SpeedBanner speed={view.speed} meName={meName} themName={themName} />}

      <div className="grid2">
        <MoveList
          title={`Tes attaques → sur ${view.them.pokemon ? themName : 'lui'}`}
          attack={view.myAttacks}
          data={data}
          pinnable
          pinned={state.me.pinned}
          onTogglePin={(moveId) => dispatch({ type: 'togglePin', moveId })}
          onShowAll={() => dispatch({ type: 'clearPins' })}
          emptyText="Choisis ton Pokémon et celui de l'adversaire."
        />
        <MoveList
          title="Ses attaques possibles → sur toi"
          attack={view.theirAttacks}
          data={data}
          emptyText="Choisis le Pokémon adverse et le tien."
        />
      </div>

      <div className="grid2">
        <DefenseSummaryCard title="Ta défense" summary={view.me.defense} warnNames={abilityNames(view.me.warnAbilities)} />
        <DefenseSummaryCard title="Sa défense" summary={view.them.defense} warnNames={abilityNames(view.them.warnAbilities)} />
      </div>
    </div>
  );
}
```

Note : le titre de la liste de gauche change selon l'adversaire (« Tes attaques → sur Carchacrok »). Les tests ne ciblent que la liste de droite par son nom fixe.

- [ ] **Step 7: Brancher `MatchupScreen` dans `src/App.tsx`**

Dans `src/App.tsx`, remplace :
```tsx
      <div className="fullscreen">{Object.keys(data.pokemon).length} Pokémon chargés</div>
```
par :
```tsx
      <MatchupScreen data={data} />
```
et ajoute l'import :
```tsx
import { MatchupScreen } from './components/MatchupScreen';
```

- [ ] **Step 8: Vérifier**

Run: `npm test`
Expected : PASS.

Run: `npm run build`
Expected : aucune erreur TypeScript.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat(ui): écran Matchup (cartes, vitesse, attaques, défenses, Téra, types manuels)"
```

---

### Task 13: Fiche Pokémon (panneau latéral)

**Files:**
- Create: `src/components/PokemonPanel.tsx`
- Modify: `src/components/MatchupScreen.tsx` (afficher le panneau)
- Test: `src/components/PokemonPanel.test.tsx`

**Interfaces:**
- Consumes: `evolutionStages`, `getSetInfo`, `defenseSummary`, `loadLearnsets`, `DefenseSummaryCard`, `TypeBadge`, `Info`, `STAT_KEYS`, `STAT_LABELS`, `TYPES`, `TYPE_INFO`, `CATEGORY_FR`, `SideKey`
- Produces: `<PokemonPanel data pokemonId onClose onNavigate={(id) => void} onAssign={(id, side: SideKey) => void} learnsetsLoader? />`

- [ ] **Step 1: Écrire le test en échec `src/components/PokemonPanel.test.tsx`**

```tsx
// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PokemonPanel } from './PokemonPanel';
import { TooltipProvider } from './Tooltip';
import { fixture } from '../test/fixture';

afterEach(cleanup);

function setup() {
  const props = {
    onClose: vi.fn(), onNavigate: vi.fn(), onAssign: vi.fn(),
    learnsetsLoader: vi.fn(async () => ({ garchomp: ['earthquake', 'firefang', 'swordsdance'] })),
  };
  render(<TooltipProvider data={fixture}><PokemonPanel data={fixture} pokemonId="garchomp" {...props} /></TooltipProvider>);
  return props;
}

it('résumé : en-tête, stats, talents et évolutions', () => {
  const p = setup();
  expect(screen.getByRole('heading', { name: 'Carchacrok' })).toBeTruthy();
  expect(screen.getByText(/Pokémon Supersonic/)).toBeTruthy();
  expect(screen.getByText('Total 600')).toBeTruthy();
  expect(screen.getByText('caché')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Griknot' }));
  expect(p.onNavigate).toHaveBeenCalledWith('gible');
  expect(screen.getByText('N.48')).toBeTruthy();
});

it('onglet Random Battle', () => {
  setup();
  fireEvent.click(screen.getByRole('button', { name: 'Random Battle' }));
  expect(screen.getByText('Nettoyeur à boost')).toBeTruthy();
  expect(screen.getByText('Support rapide')).toBeTruthy();
});

it('onglet Attaques charge le learnset et filtre par type', async () => {
  const p = setup();
  fireEvent.click(screen.getByRole('button', { name: 'Attaques' }));
  expect(await screen.findByText('Crocs Feu')).toBeTruthy();
  expect(p.learnsetsLoader).toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Filtrer par type'), { target: { value: 'Ground' } });
  expect(screen.queryByText('Crocs Feu')).toBeNull();
  expect(screen.getByText('Séisme')).toBeTruthy();
});

it('assigne et ferme', () => {
  const p = setup();
  fireEvent.click(screen.getByRole('button', { name: '→ Adversaire' }));
  expect(p.onAssign).toHaveBeenCalledWith('garchomp', 'them');
  fireEvent.click(screen.getByRole('button', { name: 'Fermer la fiche' }));
  expect(p.onClose).toHaveBeenCalled();
});
```

- [ ] **Step 2: Lancer pour vérifier l'échec**

Run: `npx vitest run src/components/PokemonPanel.test.tsx`
Expected : FAIL, module introuvable.

- [ ] **Step 3: Implémenter `src/components/PokemonPanel.tsx`**

```tsx
import { Fragment, useEffect, useMemo, useState } from 'react';
import { loadLearnsets } from '../data/loadData';
import { defenseSummary } from '../lib/defense';
import { evolutionStages } from '../lib/evolution';
import type { SideKey } from '../lib/matchupState';
import { getSetInfo } from '../lib/sets';
import { CATEGORY_FR, STAT_KEYS, STAT_LABELS, TYPE_INFO, TYPES } from '../lib/typeInfo';
import type { GameData, Learnsets, MoveCategory } from '../lib/types';
import { DefenseSummaryCard } from './DefenseSummary';
import { Info } from './Tooltip';
import { TypeBadge } from './TypeBadge';

interface Props {
  data: GameData;
  pokemonId: string;
  onClose: () => void;
  onNavigate: (id: string) => void;
  onAssign: (id: string, side: SideKey) => void;
  learnsetsLoader?: () => Promise<Learnsets>;
}

type Tab = 'resume' | 'rb' | 'attaques';

function statColor(v: number): string {
  if (v < 60) return '#e57373';
  if (v < 90) return '#e3b25a';
  if (v < 120) return '#c9d36b';
  return '#7ee2a0';
}

export function PokemonPanel({ data, pokemonId, onClose, onNavigate, onAssign, learnsetsLoader = loadLearnsets }: Props) {
  const p = data.pokemon[pokemonId];
  const [tab, setTab] = useState<Tab>('resume');
  const [learnset, setLearnset] = useState<string[] | null>(null);
  const [learnError, setLearnError] = useState(false);
  const [typeFilter, setTypeFilter] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [byPower, setByPower] = useState(false);

  useEffect(() => {
    if (tab !== 'attaques') return;
    setLearnError(false);
    learnsetsLoader().then((ls) => setLearnset(ls[pokemonId] ?? [])).catch(() => setLearnError(true));
  }, [tab, pokemonId, learnsetsLoader]);

  const moves = useMemo(() => {
    let list = (learnset ?? []).map((id) => data.moves[id]).filter(Boolean);
    if (typeFilter) list = list.filter((m) => m.type === typeFilter);
    if (catFilter) list = list.filter((m) => m.category === catFilter);
    if (byPower) list = [...list].sort((a, b) => b.power - a.power);
    return list;
  }, [learnset, data.moves, typeFilter, catFilter, byPower]);

  if (!p) return null;
  const set = getSetInfo(data, pokemonId);
  const total = STAT_KEYS.reduce((s, k) => s + p.baseStats[k], 0);
  const stages = evolutionStages(data, pokemonId);

  return (
    <aside className="panel" aria-label={`Fiche de ${p.name}`}>
      <button type="button" className="close" aria-label="Fermer la fiche" onClick={onClose}>✕</button>
      <div className="panel-head">
        <img className="sprite" src={p.sprite} alt="" onError={(e) => { (e.currentTarget as HTMLImageElement).style.visibility = 'hidden'; }} />
        <div>
          <div className="muted">N° {p.num} · {p.genus} · Gén. {p.gen}</div>
          <h2 style={{ margin: '2px 0' }}>{p.name}</h2>
          <div>{p.types.map((t) => <TypeBadge key={t} type={t} />)}</div>
          <div className="muted" style={{ fontSize: 12 }}>{String(p.heightm).replace('.', ',')} m · {String(p.weightkg).replace('.', ',')} kg</div>
          <div style={{ marginTop: 4 }}>
            <button type="button" className="btn" onClick={() => onAssign(p.id, 'me')}>→ Moi</button>{' '}
            <button type="button" className="btn" onClick={() => onAssign(p.id, 'them')}>→ Adversaire</button>
          </div>
        </div>
      </div>

      {p.formes.length > 1 && (
        <div style={{ marginTop: 8 }}>
          {p.formes.map((f) => (
            <button key={f} type="button" className={`chip${f === p.id ? ' active' : ''}`} onClick={() => onNavigate(f)}>
              {data.pokemon[f]?.name ?? f}
            </button>
          ))}
        </div>
      )}

      <div className="tabs" role="tablist">
        <button type="button" className={tab === 'resume' ? 'on' : ''} onClick={() => setTab('resume')}>Résumé</button>
        <button type="button" className={tab === 'rb' ? 'on' : ''} onClick={() => setTab('rb')}>Random Battle</button>
        <button type="button" className={tab === 'attaques' ? 'on' : ''} onClick={() => setTab('attaques')}>Attaques</button>
      </div>

      {tab === 'resume' && (
        <>
          <span className="lbl">Stats de base · <span>Total {total}</span></span>
          {STAT_KEYS.map((k) => (
            <div key={k} className="stat-row">
              <span>{STAT_LABELS[k]}</span><b>{p.baseStats[k]}</b>
              <div className="stat-bar" style={{ width: `${Math.min(100, (p.baseStats[k] / 200) * 100)}%`, background: statColor(p.baseStats[k]) }} />
            </div>
          ))}

          <span className="lbl">Talents</span>
          {[...p.abilities, ...(p.hiddenAbility ? [p.hiddenAbility] : [])].map((a) => (
            <div key={a} className="ability-box">
              <b><Info kind="ability" id={a}>{data.abilities[a]?.name ?? a}</Info></b>
              {a === p.hiddenAbility && <span className="chip" style={{ marginLeft: 6 }}>caché</span>}
              <div className="muted">{data.abilities[a]?.description}</div>
            </div>
          ))}

          <div style={{ marginTop: 8 }}>
            <DefenseSummaryCard title="Faiblesses / résistances" summary={defenseSummary(p.types)} warnNames={[]} />
          </div>

          {stages.length > 1 && (
            <>
              <span className="lbl">Évolutions</span>
              <div className="evo">
                {stages.map((stage, i) => (
                  <Fragment key={i}>
                    {i > 0 && <span className="muted">→ <span>{stage.map((s) => s.evoLabel).filter(Boolean).join(' / ')}</span> →</span>}
                    {stage.map((s) => (
                      <button key={s.id} type="button" className={`chip${s.id === p.id ? ' active' : ''}`} onClick={() => onNavigate(s.id)}>{s.name}</button>
                    ))}
                  </Fragment>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {tab === 'rb' && (
        set.inRandbats ? set.roles.map((r) => (
          <div key={r.name} className="role">
            <b>{r.name}</b> · N.{set.level}
            <div><span className="muted">Attaques : </span>{r.moves.map((m, i) => <span key={m}>{i > 0 && ', '}<Info kind="move" id={m}>{data.moves[m]?.name ?? m}</Info></span>)}</div>
            <div><span className="muted">Talents : </span>{r.abilities.map((a, i) => <span key={a}>{i > 0 && ', '}<Info kind="ability" id={a}>{data.abilities[a]?.name ?? a}</Info></span>)}</div>
            {r.items.length > 0 && <div><span className="muted">Objets : </span>{r.items.map((it, i) => <span key={it}>{i > 0 && ', '}<Info kind="item" id={it}>{data.items[it]?.name ?? it}</Info></span>)}</div>}
            {r.teraTypes.length > 0 && <div><span className="muted">Téra : </span>{r.teraTypes.map((t) => <TypeBadge key={t} type={t} />)}</div>}
          </div>
        )) : <div className="note">Ce Pokémon n'apparaît pas en Random Battle gén. 9.</div>
      )}

      {tab === 'attaques' && (
        <>
          <div className="filters">
            <select aria-label="Filtrer par type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="">Tous les types</option>
              {TYPES.map((t) => <option key={t} value={t}>{TYPE_INFO[t].name}</option>)}
            </select>
            <select aria-label="Filtrer par catégorie" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
              <option value="">Toutes catégories</option>
              {(Object.keys(CATEGORY_FR) as MoveCategory[]).map((c) => <option key={c} value={c}>{CATEGORY_FR[c]}</option>)}
            </select>
            <button type="button" className="btn" aria-pressed={byPower} onClick={() => setByPower((b) => !b)}>Trier par puissance</button>
          </div>
          {learnError && <div className="note">Impossible de charger les attaques. Réessaie plus tard.</div>}
          {!learnError && learnset === null && <div className="note">Chargement…</div>}
          <ul className="moves">
            {moves.map((m) => (
              <li key={m.id} className="move-line">
                <span><Info kind="move" id={m.id}>{m.name}</Info></span>
                <span><TypeBadge type={m.type} /></span>
                <span className="muted">{m.power || '—'}</span>
                <span className={`cat cat-${m.category}`}>{CATEGORY_FR[m.category]}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </aside>
  );
}
```

- [ ] **Step 4: Brancher le panneau dans `MatchupScreen`**

Dans `src/components/MatchupScreen.tsx` :
1. Supprime la ligne `void panelId; // branché à la Task 13`.
2. Ajoute l'import `import { PokemonPanel } from './PokemonPanel';` et `useEffect` à l'import React (`import { useEffect, useMemo, useState } from 'react';`).
3. Juste après la déclaration de `panelId`, ajoute la fermeture par Échap :
```tsx
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPanelId(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
```
4. Avant la dernière balise `</div>` du composant, ajoute :
```tsx
      {panelId && (
        <PokemonPanel
          data={data}
          pokemonId={panelId}
          onClose={() => setPanelId(null)}
          onNavigate={setPanelId}
          onAssign={(id, side) => dispatch({ type: 'assign', side, pokemonId: id })}
        />
      )}
```

- [ ] **Step 5: Vérifier**

Run: `npm test`
Expected : PASS.

Run: `npm run build`
Expected : aucune erreur.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(ui): fiche Pokémon en panneau latéral (résumé, Random Battle, attaques)"
```

---

### Task 14: Déploiement, vérification réelle et mise en ligne

**Files:**
- Create: `.github/workflows/deploy.yml`, `README.md`

**Interfaces:**
- Consumes: scripts npm `data`, `test`, `build`

- [ ] **Step 1: Créer `.github/workflows/deploy.yml`**

```yaml
name: Déploiement

on:
  push:
    branches: [main]
  schedule:
    - cron: '0 6 * * 1' # chaque lundi : sets Random Battle à jour
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run data
      - run: npm test
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 2: Créer `README.md`**

````markdown
# PokeHelper

Aide aux combats **Pokémon Showdown, Random Battle gén. 9**, entièrement en français.

En ligne : https://ekhalios.github.io/PokeHelper/

## Utilisation
- `Ctrl+K` : rechercher (FR ou EN). `Entrée` = adversaire, `Maj+Entrée` = moi, `Ctrl+Entrée` = fiche.
- Survoler une attaque, un talent ou un objet affiche ses effets ; un clic l'épingle.
- Sur ta liste d'attaques, clique sur tes 4 vraies attaques pour masquer les autres.

## Développement
```bash
npm install
npm run data   # télécharge et génère public/data/*.json
npm run dev
npm test
```

Les données viennent de Showdown (`@pkmn/dex`), des sets Random Battle (`pkmn/randbats`) et des traductions PokéAPI. Le site se reconstruit chaque lundi via GitHub Actions.
````

- [ ] **Step 3: Vérification complète en local**

Run: `npm run data && npm test && npm run build`
Expected : aucune erreur, tous les tests passent, `dist/` est créé.

- [ ] **Step 4: Vérifier le site réel dans le navigateur**

Configure `.claude/launch.json` avec un serveur `npm run dev` (port 5173), ouvre `http://localhost:5173/PokeHelper/` dans le navigateur intégré, puis vérifie :
1. `Ctrl+K`, taper `corv`, `Maj+Entrée` : Corvaillus apparaît à gauche avec son sprite.
2. Taper `garch`, `Entrée` : Carchacrok apparaît à droite. Le bandeau vitesse s'affiche et « Crocs Feu » est en vert ×2 dans « Ses attaques possibles → sur toi ».
3. Survoler « Crocs Feu » : l'infobulle affiche puissance, précision et effets en français.
4. Choisir Téra Acier à droite : « Sa défense » change.
5. Cliquer sur le nom « Carchacrok » : la fiche s'ouvre, les onglets Random Battle et Attaques fonctionnent, `Échap` ferme.
6. Recharger la page : le matchup est conservé.
7. Aucun texte anglais visible, et aucune erreur dans la console.

Corrige tout écart avant de continuer, en commitant chaque correction séparément.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "ci: build, tests et déploiement GitHub Pages hebdomadaire"
```

- [ ] **Step 6: Mise en ligne (autorisée par l'utilisateur)**

```bash
git push origin refonte-web:main
```

La branche part de `origin/main`, donc le push est un fast-forward. Ensuite, **l'utilisateur** doit, dans GitHub → `Ekhalios/PokeHelper` → Settings → Pages → Build and deployment → Source, choisir **GitHub Actions**, puis relancer le workflow « Déploiement » (onglet Actions → Run workflow) si le premier run a échoué à l'étape deploy. Vérifie ensuite que https://ekhalios.github.io/PokeHelper/ affiche le nouveau site.

---

## Self-review (fait à la rédaction)

- **Couverture du spec** :
  - §2 architecture et déploiement : Tasks 1 et 14
  - §3 données, validation et effets FR : Tasks 7, 8 et 9
  - §4 logique : Tasks 2 à 6
  - §5.1 Matchup : Task 12
  - §5.2 fiche : Task 13
  - §5.3 infobulles : Task 10
  - §5.4 persistance : Tasks 6 et 10
  - §5.5 erreurs : Task 10 (App), Task 11 (« Aucun résultat »), Tasks 12 et 13 (sprite masqué)
  - §6 tests : dans chaque tâche
- **Écarts assumés par rapport au spec** : `talents.json` remplacé par PokéAPI et `abilityEffects.ts` (spec mis à jour) ; `windrider` retiré (il ne dépend pas du type) ; données dans `public/data/` (spec mis à jour) ; le bouton ⇄ est dans la barre du haut.
- **Cohérence des noms** : `hitMultiplier`, `defenseSummary`, `defensiveTypes`, `getSetInfo`, `computeMatchup`, `matchupReducer`, `loadState`/`saveState`, `buildIndex`/`search`, `evolutionStages`, `loadGameData`/`loadLearnsets`, `DefenseSummaryCard` sont identiques dans toutes les tâches.
