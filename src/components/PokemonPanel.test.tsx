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
