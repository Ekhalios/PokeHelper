/* Relais page → extension (les scripts de la page n'ont pas accès à chrome.*). */
window.addEventListener('message', function (e) {
  if (e.source !== window || !e.data || e.data.source !== 'pokehelper-reader') return;
  try {
    chrome.runtime.sendMessage({ type: 'pokehelper:snapshot', payload: e.data.payload }).catch(function () {});
  } catch (err) {
    // Extension rechargée : ce relais n'est plus valide, la page devra être rechargée.
  }
});
