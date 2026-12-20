const SCRIPT_ID = 'always-active-main';

const DEFAULT_SETTINGS = {
  enabled: true,
  mode: 'all', // 'all' | 'list'
  domains: [
    'ispring.ru',
    'ispringlearn.ru',
    'ispring.com',
    'ispringcloud.com'
  ]
};

async function getSettings() {
  const data = await chrome.storage.local.get(DEFAULT_SETTINGS);
  return {
    enabled: typeof data.enabled === 'boolean' ? data.enabled : DEFAULT_SETTINGS.enabled,
    mode: data.mode === 'list' ? 'list' : 'all',
    domains: Array.isArray(data.domains) ? data.domains : DEFAULT_SETTINGS.domains
  };
}

function buildMatches(settings) {
  if (settings.mode === 'all') {
    return ['<all_urls>'];
  }
  const matches = [];
  for (const raw of settings.domains) {
    const host = raw.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (!host) continue;
    matches.push(`*://${host}/*`);
    if (!host.startsWith('*.')) {
      matches.push(`*://*.${host}/*`);
    }
  }
  return matches;
}

async function syncContentScripts() {
  const settings = await getSettings();

  try {
    await chrome.scripting.unregisterContentScripts({ ids: [SCRIPT_ID] });
  } catch (_) {
    // Скрипт еще не был зарегистрирован — это нормально
  }

  await updateBadge(settings.enabled);

  if (!settings.enabled) {
    return;
  }

  const matches = buildMatches(settings);
  if (matches.length === 0) {
    return;
  }

  try {
    await chrome.scripting.registerContentScripts([
      {
        id: SCRIPT_ID,
        js: ['content-main.js'],
        matches,
        allFrames: true,
        runAt: 'document_start',
        world: 'MAIN',
        persistAcrossSessions: true
      }
    ]);
  } catch (err) {
    console.error('[Always Active Tab] Ошибка регистрации скрипта:', err);
  }
}

async function updateBadge(enabled) {
  try {
    await chrome.action.setBadgeText({ text: enabled ? 'ON' : 'OFF' });
    await chrome.action.setBadgeBackgroundColor({
      color: enabled ? '#16a34a' : '#64748b'
    });
  } catch (_) {}
}

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(null);
  if (typeof existing.enabled === 'undefined') {
    await chrome.storage.local.set(DEFAULT_SETTINGS);
  }
  await syncContentScripts();
});

chrome.runtime.onStartup.addListener(async () => {
  await syncContentScripts();
});

chrome.storage.onChanged.addListener(async (changes, areaName) => {
  if (areaName === 'local') {
    await syncContentScripts();
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'CAPTURE_TAB') {
    const winId = sender.tab ? sender.tab.windowId : undefined;
    chrome.tabs.captureVisibleTab(winId, { format: 'png' }, (dataUrl) => {
      if (chrome.runtime.lastError) {
        sendResponse({ error: chrome.runtime.lastError.message });
      } else {
        sendResponse({ dataUrl });
      }
    });
    return true;
  }
});
