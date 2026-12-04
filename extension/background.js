/* Ouvre le panneau au clic sur l'icône et garde le dernier instantané de chaque onglet. */
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(function () {});

var latest = new Map();

chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (msg && msg.type === 'pokehelper:snapshot' && sender.tab) {
    latest.set(sender.tab.id, msg.payload);
    chrome.runtime.sendMessage({ type: 'pokehelper:update', tabId: sender.tab.id, payload: msg.payload }).catch(function () {});
    return false;
  }
  if (msg && msg.type === 'pokehelper:get') {
    sendResponse(latest.has(msg.tabId) ? latest.get(msg.tabId) : null);
    return false;
  }
  return false;
});

chrome.tabs.onRemoved.addListener(function (tabId) { latest.delete(tabId); });
