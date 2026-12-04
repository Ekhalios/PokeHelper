import { expect, it } from 'vitest';
import { acceptActionResult, acceptMessage, isExtensionMode, toFeedState } from './useExtensionFeed';

const parent = {};
const snapshot = { v: 1, roomId: 'r', turn: 2, format: '', me: null, them: null, field: { weather: '', terrain: '', screens: false } };
const msg = (over: Record<string, unknown> = {}) => ({
  source: parent, origin: 'chrome-extension://abcdef', data: { source: 'pokehelper', payload: snapshot }, ...over,
});

it('accepte un instantané venant du panneau de l’extension', () => {
  expect(acceptMessage(msg(), parent, false)).toEqual(snapshot);
  expect(acceptMessage(msg({ data: { source: 'pokehelper', payload: null } }), parent, false)).toBeNull();
});

it('rejette les autres sources, origines et formes', () => {
  expect(acceptMessage(msg({ source: {} }), parent, false)).toBeUndefined();
  expect(acceptMessage(msg({ origin: 'https://evil.example' }), parent, false)).toBeUndefined();
  expect(acceptMessage(msg({ data: { source: 'autre', payload: snapshot } }), parent, false)).toBeUndefined();
  expect(acceptMessage(msg({ data: { source: 'pokehelper', payload: { v: 2 } } }), parent, false)).toBeUndefined();
  expect(acceptMessage(msg({ origin: 'http://localhost:5173' }), parent, false)).toBeUndefined();
  expect(acceptMessage(msg({ origin: 'http://localhost:5173' }), parent, true)).toEqual(snapshot);
});

it('toFeedState et isExtensionMode', () => {
  expect(toFeedState(null)).toEqual({ status: 'waiting' });
  expect(toFeedState({ v: 1, error: 'unreadable' })).toEqual({ status: 'error' });
  expect(toFeedState(snapshot as never).status).toBe('battle');
  expect(isExtensionMode('?mode=extension')).toBe(true);
  expect(isExtensionMode('')).toBe(false);
});

it('acceptActionResult lit le résultat d’un switch, et seulement lui', () => {
  const data = { source: 'pokehelper', type: 'action-result', action: 'switch', species: 'Weavile', result: { ok: false, reason: 'trapped' } };
  expect(acceptActionResult(msg({ data }), parent, false)).toEqual({ species: 'Weavile', ok: false, reason: 'trapped' });
  expect(acceptActionResult(msg({ data, origin: 'https://evil.example' }), parent, false)).toBeUndefined();
  expect(acceptActionResult(msg(), parent, false)).toBeUndefined();
  // Un résultat d'action n'est jamais pris pour un instantané de combat.
  expect(acceptMessage(msg({ data }), parent, false)).toBeUndefined();
});
