// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import '../../extension/actions.js';

type Actions = { switchTo: (app: unknown, index: number, species: string) => { ok: boolean; reason?: string } };
const actions = (globalThis as unknown as { PokeHelperActions: Actions }).PokeHelperActions;

/** Faux combat de l'ancien client : équipe + zone de boutons comme Showdown la génère. */
function fakeApp(controlsHtml: string) {
  const controls = document.createElement('div');
  controls.innerHTML = controlsHtml;
  const myPokemon = [
    { name: 'Corviknight', speciesForme: 'Corviknight', details: 'Corviknight, L80' },
    { name: 'Rotom', speciesForme: 'Rotom-Wash', details: 'Rotom-Wash, L85' },
    { name: 'Weavile', speciesForme: 'Weavile', details: 'Weavile, L82' },
  ];
  return { controls, app: { curRoom: { battle: { myPokemon }, $controls: [controls] } } };
}

describe('switchTo', () => {
  it('appuie sur le vrai bouton de switch de Showdown', () => {
    const { controls, app } = fakeApp(
      '<button name="chooseDisabled" value="Corviknight,active"></button><button name="chooseSwitch" value="1"></button><button name="chooseSwitch" value="2"></button>',
    );
    const clicked = vi.fn();
    controls.querySelector('button[value="1"]')!.addEventListener('click', clicked);
    expect(actions.switchTo(app, 1, 'Rotom-Wash')).toEqual({ ok: true });
    expect(clicked).toHaveBeenCalledOnce();
  });

  it('refuse si l’équipe a changé d’ordre', () => {
    const { app } = fakeApp('<button name="chooseSwitch" value="1"></button>');
    expect(actions.switchTo(app, 1, 'Weavile')).toEqual({ ok: false, reason: 'changed' });
  });

  it('donne la raison de Showdown quand le bouton est grisé', () => {
    const { app } = fakeApp('<button name="chooseDisabled" value="Weavile,trapped"></button>');
    expect(actions.switchTo(app, 2, 'Weavile')).toEqual({ ok: false, reason: 'trapped' });
  });

  it('ne fait rien quand Showdown n’attend pas de choix', () => {
    const { app } = fakeApp('<p>Waiting for opponent...</p>');
    expect(actions.switchTo(app, 2, 'Weavile')).toEqual({ ok: false, reason: 'notnow' });
    expect(actions.switchTo({}, 2, 'Weavile')).toEqual({ ok: false, reason: 'nobattle' });
  });
});
