/* Boucle de lecture : envoie l'instantané quand il change (et toutes les 5 s). */
(function () {
  'use strict';
  var reader = globalThis.PokeHelperReader;
  if (!reader) return;
  var last = '';
  var lastSent = 0;
  setInterval(function () {
    var payload;
    try {
      payload = reader.readSnapshot(window.app);
    } catch (e) {
      payload = { v: 1, error: 'unreadable' };
    }
    var text = JSON.stringify(payload);
    var now = Date.now();
    if (text !== last || now - lastSent > 5000) {
      last = text;
      lastSent = now;
      window.postMessage({ source: 'pokehelper-reader', payload: payload }, window.location.origin);
    }
  }, 500);
})();
