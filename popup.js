const DEFAULT_SETTINGS = {
  enabled: true,
  mode: 'all',
  playbackRate: 1,
  domains: [
    'ispring.ru',
    'ispringlearn.ru',
    'ispring.com',
    'ispringcloud.com'
  ]
};

const enabledToggle = document.getElementById('enabledToggle');
const statusBadge = document.getElementById('statusBadge');
const modeRadios = document.querySelectorAll('input[name="mode"]');
const domainsBox = document.getElementById('domainsBox');
const domainsInput = document.getElementById('domainsInput');
const addCurrentBtn = document.getElementById('addCurrentBtn');
const saveDomainsBtn = document.getElementById('saveDomainsBtn');
const savedMsg = document.getElementById('savedMsg');
const downloadVideoBtn = document.getElementById('downloadVideoBtn');
const downloadMsg = document.getElementById('downloadMsg');
const speedGrid = document.getElementById('speedGrid');
const speedVal = document.getElementById('speedVal');
const speedMsg = document.getElementById('speedMsg');

function renderStatus(enabled) {
  statusBadge.textContent = enabled ? 'Активно' : 'Отключено';
  statusBadge.classList.toggle('off', !enabled);
}

function renderMode(mode) {
  domainsBox.classList.toggle('visible', mode === 'list');
}

function showSaved(text) {
  savedMsg.textContent = text;
  setTimeout(() => {
    savedMsg.textContent = '';
  }, 2000);
}

function renderSpeed(rate) {
  speedVal.textContent = `${rate}x`;
  for (const btn of speedGrid.querySelectorAll('.speed-btn')) {
    btn.classList.toggle('active', parseFloat(btn.dataset.speed) === rate);
  }
}

async function applySpeedToActiveTab(rate) {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) return;

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      world: 'MAIN',
      args: [rate],
      func: (r) => {
        if (typeof window.__ALWAYS_ACTIVE_SET_SPEED__ === 'function') {
          return window.__ALWAYS_ACTIVE_SET_SPEED__(r);
        }
        // Резервный вариант, если вкладка еще не обновлялась после апдейта расширения
        const collect = (root, acc = []) => {
          if (!root || !root.querySelectorAll) return acc;
          root.querySelectorAll('video, audio').forEach((m) => acc.push(m));
          root.querySelectorAll('*').forEach((el) => {
            if (el.shadowRoot) collect(el.shadowRoot, acc);
          });
          return acc;
        };
        const media = collect(document);
        for (const el of media) {
          try {
            if ('preservesPitch' in el) el.preservesPitch = true;
            if ('webkitPreservesPitch' in el) el.webkitPreservesPitch = true;
            el.playbackRate = r;
          } catch (_) {}
        }
        return media.length;
      }
    });

    const count = results.reduce((sum, r) => sum + ((r && r.result) || 0), 0);
    speedMsg.classList.remove('err');
    speedMsg.textContent = count > 0
      ? `Применено ${rate}x (плееров: ${count})`
      : `Сохранено ${rate}x (откройте плеер)`;
    setTimeout(() => { speedMsg.textContent = ''; }, 2500);
  } catch (err) {
    speedMsg.classList.add('err');
    speedMsg.textContent = `Ошибка: ${err.message || err}`;
  }
}

speedGrid.addEventListener('click', async (e) => {
  const btn = e.target.closest('.speed-btn');
  if (!btn) return;
  const rate = parseFloat(btn.dataset.speed);
  if (!rate) return;
  renderSpeed(rate);
  await chrome.storage.local.set({ playbackRate: rate });
  await applySpeedToActiveTab(rate);
});

async function init() {
  const settings = await chrome.storage.local.get(DEFAULT_SETTINGS);
  enabledToggle.checked = settings.enabled;
  renderStatus(settings.enabled);
  renderSpeed(settings.playbackRate || 1);

  for (const radio of modeRadios) {
    radio.checked = radio.value === settings.mode;
  }
  renderMode(settings.mode);

  domainsInput.value = (settings.domains || []).join('\n');
}

enabledToggle.addEventListener('change', async () => {
  const enabled = enabledToggle.checked;
  renderStatus(enabled);
  await chrome.storage.local.set({ enabled });
});

for (const radio of modeRadios) {
  radio.addEventListener('change', async () => {
    if (!radio.checked) return;
    renderMode(radio.value);
    await chrome.storage.local.set({ mode: radio.value });
  });
}

saveDomainsBtn.addEventListener('click', async () => {
  const domains = domainsInput.value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  await chrome.storage.local.set({ domains });
  showSaved('Список сохранен');
});

addCurrentBtn.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url) return;
  try {
    const url = new URL(tab.url);
    if (!url.hostname) return;
    const current = domainsInput.value
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (!current.includes(url.hostname)) {
      current.push(url.hostname);
      domainsInput.value = current.join('\n');
      await chrome.storage.local.set({ domains: current });
      showSaved(`Добавлен: ${url.hostname}`);
    } else {
      showSaved('Домен уже в списке');
    }
  } catch (_) {
    showSaved('Не удалось определить домен');
  }
});

function showDownloadStatus(text, isError = false) {
  downloadMsg.textContent = text;
  downloadMsg.classList.toggle('err', isError);
}

function sanitizeFilename(name) {
  const cleaned = (name || '')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/, '')
    .slice(0, 100);
  return cleaned || `video_${Date.now()}`;
}

downloadVideoBtn.addEventListener('click', async () => {
  showDownloadStatus('Ищем видео на странице...');
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) {
      showDownloadStatus('Активная вкладка не найдена', true);
      return;
    }

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: () => {
        // Рекурсивный сбор <video> включая Shadow DOM
        const collectVideos = (root, acc = []) => {
          if (!root) return acc;
          const vids = root.querySelectorAll ? root.querySelectorAll('video') : [];
          for (const v of vids) acc.push(v);
          const all = root.querySelectorAll ? root.querySelectorAll('*') : [];
          for (const el of all) {
            if (el.shadowRoot) collectVideos(el.shadowRoot, acc);
          }
          return acc;
        };

        const found = [];
        const blobs = [];
        const videos = collectVideos(document);

        for (const v of videos) {
          const candidates = [
            v.currentSrc,
            v.src,
            v.getAttribute('src'),
            ...Array.from(v.querySelectorAll('source')).map((s) => s.src || s.getAttribute('src'))
          ].filter(Boolean);

          for (const raw of candidates) {
            const clean = raw.split('#')[0];
            if (/^blob:/i.test(clean)) {
              blobs.push(clean);
            } else {
              try {
                const abs = new URL(clean, location.href).href;
                if (/^https?:\/\//i.test(abs)) {
                  found.push({ url: abs, source: 'video-tag' });
                }
              } catch (_) {}
            }
          }
        }

        // Резервный поиск по загруженным сетевым ресурсам (.mp4 / .webm / .m4v / .m3u8)
        const hls = [];
        try {
          const entries = performance.getEntriesByType('resource') || [];
          for (const e of entries) {
            if (!e.name) continue;
            if (/\.(mp4|webm|m4v)(\?|#|$)/i.test(e.name)) {
              found.push({ url: e.name.split('#')[0], source: 'perf' });
            } else if (/\.m3u8(\?|#|$)/i.test(e.name)) {
              hls.push(e.name.split('#')[0]);
            }
          }
        } catch (_) {}

        const titleEl =
          document.querySelector('.content_item_title, .player-title, .modal-title, h1, h2');
        const title = (titleEl && titleEl.textContent.trim()) || document.title || '';
        return { found, hls, blobs, videoCount: videos.length, title };
      }
    });

    let videoUrl = null;
    let hlsUrl = null;
    let hlsFrameId = 0;
    let hasBlob = false;
    let totalVideos = 0;
    let pageTitle = tab.title || '';

    for (const res of results) {
      if (res && res.result) {
        totalVideos += res.result.videoCount || 0;
        if ((res.result.blobs || []).length > 0) hasBlob = true;
        if (!hlsUrl && (res.result.hls || []).length > 0) {
          // Берем последний (обычно это уже выбранный медиа-плейлист нужного качества)
          hlsUrl = res.result.hls[res.result.hls.length - 1];
          hlsFrameId = res.frameId || 0;
          if (res.result.title) pageTitle = res.result.title;
        }
        for (const item of res.result.found || []) {
          if (/^https?:\/\//i.test(item.url)) {
            videoUrl = item.url;
            if (res.result.title) pageTitle = res.result.title;
            break;
          }
        }
        if (videoUrl) break;
      }
    }

    if (videoUrl) {
      const extMatch = videoUrl.match(/\.(mp4|webm|m4v)(?=\?|#|$)/i);
      const ext = extMatch ? extMatch[1].toLowerCase() : 'mp4';
      const filename = `${sanitizeFilename(pageTitle)}.${ext}`;
      await chrome.downloads.download({
        url: videoUrl,
        filename,
        saveAs: false
      });
      showDownloadStatus(`Скачивание началось: ${filename}`);
      return;
    }

    if (hlsUrl) {
      const safeBase = sanitizeFilename(pageTitle);
      showDownloadStatus('Найден HLS-поток (.m3u8). Скачивание идет на странице — окно можно закрыть.');

      await chrome.scripting.executeScript({
        target: { tabId: tab.id, frameIds: [hlsFrameId] },
        args: [hlsUrl, safeBase],
        func: async (playlistUrl, baseName) => {
          // Всплывающий индикатор прогресса в углу страницы
          const boxId = '__always_active_hls_dl__';
          let box = document.getElementById(boxId);
          if (!box) {
            box = document.createElement('div');
            box.id = boxId;
            Object.assign(box.style, {
              position: 'fixed',
              right: '16px',
              bottom: '16px',
              zIndex: '2147483647',
              background: '#0f172a',
              color: '#f8fafc',
              border: '1px solid #334155',
              borderRadius: '10px',
              padding: '10px 14px',
              fontFamily: 'Segoe UI, sans-serif',
              fontSize: '13px',
              boxShadow: '0 8px 24px rgba(0,0,0,0.4)'
            });
            document.body.appendChild(box);
          }
          const setStatus = (msg) => { box.textContent = msg; };

          try {
            setStatus('HLS: загружаем плейлист...');
            const fetchText = async (u) => {
              const r = await fetch(u, { credentials: 'include' });
              if (!r.ok) throw new Error(`HTTP ${r.status}`);
              return r.text();
            };

            let currentUrl = playlistUrl;
            let text = await fetchText(currentUrl);

            // Если это Master Playlist — выбираем поток с максимальным битрейтом
            if (text.includes('#EXT-X-STREAM-INF')) {
              const lines = text.split(/\r?\n/);
              let bestBw = -1;
              let bestUrl = null;
              for (let i = 0; i < lines.length; i++) {
                if (lines[i].startsWith('#EXT-X-STREAM-INF')) {
                  const bwMatch = lines[i].match(/BANDWIDTH=(\d+)/i);
                  const bw = bwMatch ? parseInt(bwMatch[1], 10) : 0;
                  const nextLine = (lines[i + 1] || '').trim();
                  if (nextLine && !nextLine.startsWith('#') && bw >= bestBw) {
                    bestBw = bw;
                    bestUrl = new URL(nextLine, currentUrl).href;
                  }
                }
              }
              if (bestUrl) {
                currentUrl = bestUrl;
                text = await fetchText(currentUrl);
              }
            }

            const lines = text.split(/\r?\n/);
            let initUrl = null;
            let keyInfo = null;
            let mediaSeq = 0;
            const segments = [];

            for (const rawLine of lines) {
              const line = rawLine.trim();
              if (!line) continue;
              if (line.startsWith('#EXT-X-MEDIA-SEQUENCE:')) {
                mediaSeq = parseInt(line.split(':')[1], 10) || 0;
              } else if (line.startsWith('#EXT-X-MAP:')) {
                const m = line.match(/URI="([^"]+)"/i);
                if (m) initUrl = new URL(m[1], currentUrl).href;
              } else if (line.startsWith('#EXT-X-KEY:')) {
                const method = (line.match(/METHOD=([^,]+)/i) || [])[1];
                const uri = (line.match(/URI="([^"]+)"/i) || [])[1];
                const ivHex = (line.match(/IV=0x([0-9a-f]+)/i) || [])[1];
                if (method && method.toUpperCase() === 'AES-128' && uri) {
                  keyInfo = { uri: new URL(uri, currentUrl).href, ivHex };
                } else if (method && method.toUpperCase() !== 'NONE') {
                  throw new Error(`Шифрование ${method} не поддерживается`);
                }
              } else if (!line.startsWith('#')) {
                segments.push(new URL(line, currentUrl).href);
              }
            }

            if (segments.length === 0) {
              throw new Error('В плейлисте не найдено сегментов');
            }

            let cryptoKey = null;
            if (keyInfo) {
              const keyResp = await fetch(keyInfo.uri, { credentials: 'include' });
              const keyBuf = await keyResp.arrayBuffer();
              cryptoKey = await crypto.subtle.importKey('raw', keyBuf, { name: 'AES-CBC' }, false, ['decrypt']);
            }

            const hexToIv = (hex, seq) => {
              const iv = new Uint8Array(16);
              if (hex) {
                const padded = hex.padStart(32, '0');
                for (let i = 0; i < 16; i++) iv[i] = parseInt(padded.slice(i * 2, i * 2 + 2), 16);
              } else {
                const view = new DataView(iv.buffer);
                view.setUint32(12, seq, false);
              }
              return iv;
            };

            const parts = new Array(segments.length);
            let done = 0;
            let initBuf = null;

            if (initUrl) {
              const r = await fetch(initUrl, { credentials: 'include' });
              initBuf = await r.arrayBuffer();
            }

            // Скачиваем по 6 сегментов параллельно
            const concurrency = 6;
            let cursor = 0;
            const worker = async () => {
              while (cursor < segments.length) {
                const idx = cursor++;
                const r = await fetch(segments[idx], { credentials: 'include' });
                if (!r.ok) throw new Error(`Сегмент ${idx}: HTTP ${r.status}`);
                let buf = await r.arrayBuffer();
                if (cryptoKey) {
                  const iv = hexToIv(keyInfo.ivHex, mediaSeq + idx);
                  buf = await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, cryptoKey, buf);
                }
                parts[idx] = buf;
                done++;
                const pct = Math.round((done / segments.length) * 100);
                setStatus(`Скачивание видео: ${done}/${segments.length} (${pct}%)`);
              }
            };

            await Promise.all(Array.from({ length: Math.min(concurrency, segments.length) }, worker));

            const allChunks = initBuf ? [initBuf, ...parts] : parts;
            const isMp4 = Boolean(initBuf) || /\.m4s(\?|$)/i.test(segments[0]);
            const ext = isMp4 ? 'mp4' : 'ts';
            const blob = new Blob(allChunks, { type: isMp4 ? 'video/mp4' : 'video/mp2t' });
            const blobUrl = URL.createObjectURL(blob);

            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = `${baseName}.${ext}`;
            document.body.appendChild(a);
            a.click();
            a.remove();

            setStatus(`Готово! Сохранено: ${baseName}.${ext}`);
            setTimeout(() => {
              URL.revokeObjectURL(blobUrl);
              box.remove();
            }, 6000);
          } catch (e) {
            setStatus(`Ошибка HLS: ${e.message || e}`);
            setTimeout(() => box.remove(), 8000);
          }
        }
      });
      return;
    }

    if (hasBlob) {
      showDownloadStatus('Найден blob-поток, но .m3u8 не перехвачен. Перезагрузите страницу (F5), нажмите Play и повторите.', true);
    } else if (totalVideos > 0) {
      showDownloadStatus('Плеер найден, но видео еще не подгрузилось — нажмите Play и повторите.', true);
    } else {
      showDownloadStatus('Видео на странице не найдено. Откройте сам плеер с роликом и нажмите Play.', true);
    }
  } catch (err) {
    showDownloadStatus(`Ошибка: ${err.message || err}`, true);
  }
});

init();
