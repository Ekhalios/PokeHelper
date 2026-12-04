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
};

const mine = {
  damaging: [
    { moveId: 'earthquake', multiplier: 2 }, { moveId: 'firefang', multiplier: 2 },
    { moveId: 'outrage', multiplier: 0.5 }, { moveId: 'stoneedge', multiplier: 0.5 },
  ],
  status: ['swordsdance'],
};

function renderMine(pinned: string[], onTogglePin = vi.fn(), onClearPins = vi.fn()) {
  const utils = render(
    <TooltipProvider data={fixture}>
      <MoveList title="Tes attaques" attack={mine} data={fixture} pinnable pinned={pinned} onTogglePin={onTogglePin} onClearPins={onClearPins} emptyText="—" />
    </TooltipProvider>,
  );
  return { ...utils, onTogglePin, onClearPins };
}

const names = () => screen.getAllByRole('listitem').map((li) => li.querySelector('.info')?.textContent);

it('colore selon le multiplicateur et liste le statut', () => {
  render(<TooltipProvider data={fixture}><MoveList title="Ses attaques" attack={attack} data={fixture} emptyText="—" /></TooltipProvider>);
  const fang = screen.getByText('Crocs Feu').closest('li')!;
  expect(fang.className).toContain('m-high');
  expect(fang.textContent).toContain('×2');
  expect(screen.getByText('Séisme').closest('li')!.className).toContain('m0');
  expect(screen.getByText('Danse-Lames')).toBeTruthy();
});

it('garde toutes les attaques visibles tant que le set n’est pas complet', () => {
  const { onTogglePin } = renderMine(['earthquake']);
  expect(names()).toEqual(['Séisme', 'Crocs Feu', 'Colère', 'Lame de Roc', 'Danse-Lames']);
  expect(screen.getByText('Sélectionne tes 4 attaques : 1/4')).toBeTruthy();
  fireEvent.click(screen.getByText('Colère').closest('li')!);
  expect(onTogglePin).toHaveBeenCalledWith('outrage');
});

it('réduit la liste aux 4 attaques choisies, puis permet de modifier', () => {
  const pinned = ['earthquake', 'firefang', 'outrage', 'swordsdance'];
  const { onTogglePin, onClearPins } = renderMine(pinned);
  expect(names()).toEqual(['Séisme', 'Crocs Feu', 'Colère', 'Danse-Lames']);
  expect(screen.getByText('Ton set de 4 attaques.')).toBeTruthy();
  fireEvent.click(screen.getByText('Modifier mes attaques'));
  expect(names()).toHaveLength(5);
  fireEvent.click(screen.getByText('Lame de Roc').closest('li')!);
  expect(onTogglePin).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Colère').closest('li')!);
  expect(onTogglePin).toHaveBeenCalledWith('outrage');
  fireEvent.click(screen.getByText('Effacer mon set'));
  expect(onClearPins).toHaveBeenCalled();
});

it('affiche le texte vide sans données', () => {
  render(<TooltipProvider data={fixture}><MoveList title="X" attack={null} data={fixture} emptyText="Choisis les deux Pokémon" /></TooltipProvider>);
  expect(screen.getByText('Choisis les deux Pokémon')).toBeTruthy();
});
