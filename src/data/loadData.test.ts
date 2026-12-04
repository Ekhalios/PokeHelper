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
