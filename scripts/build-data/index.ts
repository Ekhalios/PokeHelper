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
    Dex.forGen(9), buildFrench(tables), rawRb, (name) => ({
      front: Sprites.getPokemon(name).url,
      back: Sprites.getPokemon(name, { side: 'p1' }).url,
      static: Sprites.getPokemon(name, { gen: 'gen5' }).url,
    }),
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
