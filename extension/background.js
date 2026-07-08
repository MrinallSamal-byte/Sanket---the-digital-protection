// Sanket service worker: context-menu checks, optional server (AI) calls,
// and the per-tab toolbar badge. Text is only sent to the network when the
// user explicitly asks for a check AND has configured a server URL.
importScripts('detection.js');

const DEFAULTS = { serverUrl: '', language: 'auto', autoScan: true };
const MAX_CHECK_CHARS = 10000; // mirrors the server's /api/analyze cap

function getSettings() {
  return new Promise((resolve) => chrome.storage.sync.get(DEFAULTS, resolve));
}

async function checkText(rawText) {
  const text = String(rawText || '').slice(0, MAX_CHECK_CHARS);
  const local = SanketDetect.localVerdict(text);
  const { serverUrl, language } = await getSettings();
  if (!serverUrl) return { ...local, source: 'offline' };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    const res = await fetch(serverUrl.replace(/\/+$/, '') + '/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, preferredLanguage: language === 'auto' ? undefined : language }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return { ...(await res.json()), source: 'server' };
  } catch (err) {
    console.warn('[sanket] server check failed, using offline verdict:', err);
    return { ...local, source: 'offline' };
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'sanket-check',
    title: 'Check with Sanket - is this a scam?',
    contexts: ['selection'],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== 'sanket-check' || !tab?.id) return;
  const text = (info.selectionText || '').trim();
  if (!text) return;
  // .catch: tabs without our content script (chrome://, web store) can't show UI
  await chrome.tabs.sendMessage(tab.id, { type: 'sanket-checking' }).catch(() => {});
  const result = await checkText(text);
  chrome.tabs.sendMessage(tab.id, { type: 'sanket-verdict', result }).catch(() => {});
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'sanket-page-signal' && sender.tab?.id != null) {
    const tabId = sender.tab.id;
    if (msg.level === 'none') {
      chrome.action.setBadgeText({ tabId, text: '' });
    } else {
      chrome.action.setBadgeText({ tabId, text: '!' });
      chrome.action.setBadgeBackgroundColor({ tabId, color: msg.level === 'high' ? '#C23B2A' : '#D89A22' });
    }
  } else if (msg.type === 'sanket-check-text') {
    checkText(msg.text).then(sendResponse);
    return true; // keep the message channel open for the async response
  }
});
