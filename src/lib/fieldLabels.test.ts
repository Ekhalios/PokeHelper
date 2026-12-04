import { expect, it } from 'vitest';
import { fieldChips } from './fieldLabels';

it('liste les conditions actives en français', () => {
  const none = { reflect: false, lightscreen: false, auroraveil: false };
  expect(fieldChips(undefined)).toEqual([]);
  expect(fieldChips({ weather: 'Snow', terrain: 'Electric', meScreens: { ...none, lightscreen: true }, themScreens: { ...none, reflect: true } })).toEqual([
    { label: 'Neige', kind: 'weather' },
    { label: 'Champ Électrifié', kind: 'terrain' },
    { label: 'Mur Lumière', kind: 'screen', side: 'me' },
    { label: 'Protection', kind: 'screen', side: 'them' },
  ]);
});
