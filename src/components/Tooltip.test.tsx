// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Info, TooltipProvider } from './Tooltip';
import { fixture } from '../test/fixture';

afterEach(cleanup);

const setup = () => render(
  <TooltipProvider data={fixture}>
    <Info kind="move" id="firefang">Crocs Feu</Info>
    <Info kind="ability" id="levitate">Lévitation</Info>
  </TooltipProvider>,
);

it('affiche la fiche de l’attaque au survol', () => {
  setup();
  const trigger = screen.getByText('Crocs Feu');
  fireEvent.mouseEnter(trigger);
  expect(screen.getByText('95 %')).toBeTruthy();
  expect(screen.getByText('Morsure')).toBeTruthy();
  expect(screen.getByText(/10 % de chance de brûler la cible/)).toBeTruthy();
  fireEvent.mouseLeave(trigger);
  expect(screen.queryByText('95 %')).toBeNull();
});

it('épingle au clic et ferme avec Échap', () => {
  setup();
  fireEvent.click(screen.getByText('Lévitation'));
  expect(screen.getByText('Modifie le calcul des types')).toBeTruthy();
  expect(screen.getByText(/Archéodong/)).toBeTruthy();
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(screen.queryByText('Modifie le calcul des types')).toBeNull();
});

it('positionne l’infobulle dans la fenêtre', async () => {
  const { tipPosition } = await import('./Tooltip');
  const vp = { width: 1000, height: 800 };
  expect(tipPosition({ left: 100, top: 100, bottom: 120 }, vp)).toEqual({ left: 100, top: 128 });
  expect(tipPosition({ left: 900, top: 100, bottom: 120 }, vp)).toEqual({ left: 662, top: 128 });
  expect(tipPosition({ left: 100, top: 700, bottom: 720 }, vp)).toEqual({ left: 100, bottom: 108 });
});
