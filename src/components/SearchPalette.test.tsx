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
  const input = screen.getByRole('combobox', { name: 'Recherche' }) as HTMLInputElement;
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
