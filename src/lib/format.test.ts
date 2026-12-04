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
