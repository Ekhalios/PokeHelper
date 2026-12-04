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
