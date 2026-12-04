// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MatchupScreen } from './MatchupScreen';
import { TooltipProvider } from './Tooltip';
import { fixture } from '../test/fixture';

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

function pick(query: string, shift = false) {
  const input = screen.getByRole('combobox', { name: 'Recherche' });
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
