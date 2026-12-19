(function () {
  'use strict';

  if (window.__ALWAYS_ACTIVE_TAB_PATCHED__) {
    return;
  }
  window.__ALWAYS_ACTIVE_TAB_PATCHED__ = true;

  // 1. Подмена Page Visibility API (вкладка всегда видима)
  const defineProp = (obj, prop, getter) => {
    try {
      Object.defineProperty(obj, prop, {
        get: getter,
        configurable: true
      });
    } catch (_) {}
  };

  defineProp(Document.prototype, 'hidden', () => false);
  defineProp(Document.prototype, 'webkitHidden', () => false);
  defineProp(Document.prototype, 'mozHidden', () => false);
  defineProp(Document.prototype, 'msHidden', () => false);

  defineProp(Document.prototype, 'visibilityState', () => 'visible');
  defineProp(Document.prototype, 'webkitVisibilityState', () => 'visible');
  defineProp(Document.prototype, 'mozVisibilityState', () => 'visible');
  defineProp(Document.prototype, 'msVisibilityState', () => 'visible');

  // Дублируем на самом объекте document на случай прямого обращения
  defineProp(document, 'hidden', () => false);
  defineProp(document, 'webkitHidden', () => false);
  defineProp(document, 'visibilityState', () => 'visible');
  defineProp(document, 'webkitVisibilityState', () => 'visible');

  // 2. Подмена проверки фокуса окна
  try {
    Document.prototype.hasFocus = function () {
      return true;
    };
  } catch (_) {}

  // 3. Блокировка событий потери видимости и фокуса в фазе перехвата (capture)
  const alwaysBlockEvents = [
    'visibilitychange',
    'webkitvisibilitychange',
    'mozvisibilitychange',
    'msvisibilitychange',
    'pagehide',
    'freeze'
  ];

  const windowOnlyBlockEvents = [
    'blur',
    'focusout',
    'mouseleave'
  ];

  const stopEvent = (e) => {
    e.stopImmediatePropagation();
  };

  const stopWindowEvent = (e) => {
    if (e.target === window || e.target === document || e.target === document.documentElement) {
      e.stopImmediatePropagation();
    }
  };

  for (const evt of alwaysBlockEvents) {
    window.addEventListener(evt, stopEvent, true);
    document.addEventListener(evt, stopEvent, true);
  }

  for (const evt of windowOnlyBlockEvents) {
    window.addEventListener(evt, stopWindowEvent, true);
    document.addEventListener(evt, stopWindowEvent, true);
  }

  // 4. Глушим прямые обработчики window.onblur / document.onvisibilitychange
  const nullifyHandler = (obj, prop) => {
    try {
      Object.defineProperty(obj, prop, {
        get: () => null,
        set: () => {},
        configurable: true
      });
    } catch (_) {}
  };

  nullifyHandler(window, 'onblur');
  nullifyHandler(window, 'onpagehide');
  nullifyHandler(document, 'onvisibilitychange');
  nullifyHandler(document, 'onwebkitvisibilitychange');

  // 5. Периодическая имитация легкой активности мыши (защита от idle-таймеров LMS)
  let toggle = false;
  setInterval(() => {
    try {
      toggle = !toggle;
      const x = toggle ? 120 : 121;
      const y = toggle ? 120 : 121;
      const moveEvt = new MouseEvent('mousemove', {
        bubbles: true,
        cancelable: false,
        clientX: x,
        clientY: y
      });
      document.dispatchEvent(moveEvt);
    } catch (_) {}
  }, 25000);

  // 6. Защита от заморозки таймеров Chromium (IntensiveWakeUpThrottling) без флагов запуска:
  //    - удерживаем Web Lock (Chromium не включает жесткий троттлинг таймеров для страниц с активным Lock)
  //    - запускаем еле слышный (неслышимый ухом, но не нулевой) AudioContext после первого клика
  try {
    if (navigator.locks && typeof navigator.locks.request === 'function') {
      navigator.locks.request('always_active_keepalive_lock', () => new Promise(() => {}));
    }
  } catch (_) {}

  let audioKeepAliveStarted = false;
  const startAudioKeepAlive = () => {
    if (audioKeepAliveStarted) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 10; // инфразвук 10 Гц (не слышно)
      gain.gain.value = 0.0001; // не ноль, чтобы Chromium считал вкладку активной по аудио
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      audioKeepAliveStarted = true;
    } catch (_) {}
  };

  window.addEventListener('pointerdown', startAudioKeepAlive, { capture: true, passive: true });
  window.addEventListener('keydown', startAudioKeepAlive, { capture: true, passive: true });

  // 7. Управление скоростью воспроизведения (работает для .mp4, HLS/blob, iframe и Shadow DOM)
  let targetPlaybackRate = null;

  const collectMedia = (root, acc = []) => {
    if (!root) return acc;
    if (root.querySelectorAll) {
      root.querySelectorAll('video, audio').forEach((m) => acc.push(m));
      root.querySelectorAll('*').forEach((el) => {
        if (el.shadowRoot) collectMedia(el.shadowRoot, acc);
      });
    }
    return acc;
  };

  const applyRateToEl = (el, rate) => {
    if (!el || typeof rate !== 'number') return;
    try {
      if ('preservesPitch' in el) el.preservesPitch = true;
      if ('webkitPreservesPitch' in el) el.webkitPreservesPitch = true;
      if (Math.abs(el.playbackRate - rate) > 0.01) {
        el.playbackRate = rate;
      }
    } catch (_) {}
  };

  window.__ALWAYS_ACTIVE_SET_SPEED__ = (rate) => {
    targetPlaybackRate = rate;
    const media = collectMedia(document);
    for (const el of media) {
      applyRateToEl(el, rate);
    }
    return media.length;
  };

  const enforceSpeed = (e) => {
    if (targetPlaybackRate === null) return;
    const el = e.target;
    if (el && (el.tagName === 'VIDEO' || el.tagName === 'AUDIO')) {
      applyRateToEl(el, targetPlaybackRate);
    }
  };

  document.addEventListener('play', enforceSpeed, true);
  document.addEventListener('loadedmetadata', enforceSpeed, true);
  document.addEventListener('ratechange', enforceSpeed, true);
})();
