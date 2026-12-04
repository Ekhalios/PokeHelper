/*
 * PokeHelper — actions dans le combat Showdown (ancien client, window.app).
 * Uniquement à la demande explicite de l'utilisateur (clic dans le panneau) :
 * on appuie sur le VRAI bouton de Showdown, qui garde toutes ses règles
 * (Pokémon piégé, K.O., pas ton tour…).
 * Expose globalThis.PokeHelperActions.switchTo(app, index, species) → { ok, reason }.
 */
(function (root) {
  'use strict';

  function findRoom(app) {
    if (!app) return null;
    if (app.curRoom && app.curRoom.battle) return app.curRoom;
    return null;
  }

  function controlsOf(room) {
    var c = room.$controls;
    if (c && c[0]) return c[0];
    if (c && c.querySelector) return c;
    return null;
  }

  function sameSpecies(mon, species) {
    if (!mon) return false;
    var name = mon.speciesForme || String(mon.details || '').split(', ')[0];
    return !species || name === species;
  }

  /** Switche sur le Pokémon n° index de mon équipe (ordre de battle.myPokemon). */
  function switchTo(app, index, species) {
    var room = findRoom(app);
    if (!room) return { ok: false, reason: 'nobattle' };
    var team = room.battle && room.battle.myPokemon;
    if (!team || !team[index]) return { ok: false, reason: 'nobattle' };
    if (!sameSpecies(team[index], species)) return { ok: false, reason: 'changed' };
    var controls = controlsOf(room);
    if (!controls) return { ok: false, reason: 'notnow' };
    var button = controls.querySelector('button[name="chooseSwitch"][value="' + index + '"]');
    if (button) {
      button.click();
      return { ok: true };
    }
    // Bouton grisé : Showdown dit pourquoi dans sa valeur (« Nom,trapped », « Nom,fainted »…).
    var disabled = controls.querySelectorAll('button[name="chooseDisabled"]');
    var name = team[index].name;
    for (var i = 0; i < disabled.length; i++) {
      var parts = String(disabled[i].value || '').split(',');
      if (parts[0] === name && parts[1]) return { ok: false, reason: parts[1] };
    }
    return { ok: false, reason: 'notnow' };
  }

  root.PokeHelperActions = { switchTo: switchTo };

  // Demandes relayées par bridge.js (monde isolé) → réponse par le même canal.
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('message', function (e) {
      if (e.source !== window || !e.data || e.data.source !== 'pokehelper-bridge' || e.data.type !== 'switch') return;
      var result;
      try {
        result = switchTo(window.app, e.data.index, e.data.species);
      } catch (err) {
        result = { ok: false, reason: 'error' };
      }
      window.postMessage({ source: 'pokehelper-action', id: e.data.id, result: result }, window.location.origin);
    });
  }
})(globalThis);
