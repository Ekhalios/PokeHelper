/* Relais page ↔ extension (les scripts de la page n'ont pas accès à chrome.*). */
window.addEventListener('message', function (e) {
  if (e.source !== window || !e.data || e.data.source !== 'pokehelper-reader') return;
  try {
    chrome.runtime.sendMessage({ type: 'pokehelper:snapshot', payload: e.data.payload }).catch(function () {});
  } catch (err) {
    // Extension rechargée : ce relais n'est plus valide, la page devra être rechargée.
  }
});

/* Action demandée depuis le panneau (clic de l'utilisateur) → page → réponse. */
var nextId = 1;
chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || msg.type !== 'pokehelper:switch') return false;
  var id = 'ph' + nextId++;
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    window.removeEventListener('message', onReply);
    sendResponse(result);
  }
  function onReply(e) {
    if (e.source === window && e.data && e.data.source === 'pokehelper-action' && e.data.id === id) finish(e.data.result);
  }
  window.addEventListener('message', onReply);
  window.postMessage({ source: 'pokehelper-bridge', type: 'switch', id: id, index: msg.index, species: msg.species }, window.location.origin);
  setTimeout(function () { finish({ ok: false, reason: 'noresponse' }); }, 1500);
  return true;
});
