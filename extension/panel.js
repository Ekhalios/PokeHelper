/* Affiche le site PokeHelper et lui transmet l'état du combat de l'onglet actif. */
var SITE_ORIGIN = 'https://ekhalios.github.io';
var SITE_URL = SITE_ORIGIN + '/PokeHelper/?mode=extension';

var frame = document.getElementById('app');
var latest = null;
var tabId = null;
// Le site n'est joignable qu'une fois chargé dans le cadre : avant, le cadre contient une
// page vide de l'extension et Chrome refuse l'envoi. Le site se signale par un message « ready ».
var siteReady = false;

function send() {
  if (!siteReady || !frame.contentWindow) return;
  try {
    frame.contentWindow.postMessage({ source: 'pokehelper', payload: latest }, SITE_ORIGIN);
  } catch (e) {
    // Le cadre est en train de (re)charger : le site renverra « ready » une fois prêt.
    siteReady = false;
  }
}

function load(id) {
  tabId = id;
  chrome.runtime.sendMessage({ type: 'pokehelper:get', tabId: id }).then(function (payload) {
    latest = payload === undefined ? null : payload;
    send();
  }).catch(function () {});
}

function reply(msg) {
  if (!frame.contentWindow) return;
  try { frame.contentWindow.postMessage(msg, SITE_ORIGIN); } catch (e) { /* cadre en rechargement */ }
}

/* Switch demandé par un clic dans le site → onglet Showdown → résultat renvoyé au site. */
function requestSwitch(d) {
  var done = function (result) { reply({ source: 'pokehelper', type: 'action-result', action: 'switch', species: d.species, result: result }); };
  if (tabId === null || typeof d.index !== 'number') return done({ ok: false, reason: 'nobattle' });
  chrome.tabs.sendMessage(tabId, { type: 'pokehelper:switch', index: d.index, species: String(d.species || '') })
    .then(function (result) { done(result || { ok: false, reason: 'noresponse' }); })
    .catch(function () { done({ ok: false, reason: 'noresponse' }); });
}

window.addEventListener('message', function (e) {
  if (e.origin !== SITE_ORIGIN || e.source !== frame.contentWindow || !e.data || e.data.source !== 'pokehelper-site') return;
  if (e.data.type === 'ready') {
    siteReady = true;
    send();
  } else if (e.data.type === 'switch') {
    requestSwitch(e.data);
  }
});

chrome.runtime.onMessage.addListener(function (msg) {
  if (msg && msg.type === 'pokehelper:update' && msg.tabId === tabId) {
    latest = msg.payload;
    send();
  }
});

chrome.tabs.onActivated.addListener(function (info) { load(info.tabId); });

chrome.tabs.query({ active: true, currentWindow: true }).then(function (tabs) {
  if (tabs[0]) load(tabs[0].id);
});

frame.src = SITE_URL;
