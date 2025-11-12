// Simple gate + audio + typewriter
(function () {
  const app = document.getElementById('app');
  const gate = document.getElementById('gate');
  const enterBtn = document.getElementById('enterBtn');
  const audio = document.getElementById('bgAudio');
  const snowRoot = document.getElementById('snow');
  const viewsEl = document.getElementById('views');

  // Typewriter helper
  function typeText(el, text, speed = 45, initialDelay = 0) {
    if (!el) return;
    el.textContent = '';
    let i = 0;
    setTimeout(() => {
      const timer = setInterval(() => {
        el.textContent += text.charAt(i);
        i += 1;
        if (i >= text.length) clearInterval(timer);
      }, speed);
    }, initialDelay);
  }

  // Kick typing once visible
  function startTyping() {
    const titleEl = document.querySelector('.title.type');
    const subEl = document.querySelector('.subtitle.type');
    const titleText = (titleEl && titleEl.getAttribute('data-type-text')) || '';
    const subText = (subEl && subEl.getAttribute('data-type-text')) || '';
    typeText(titleEl, titleText, 38, 0);
    typeText(subEl, subText, 28, 800);
  }

  // Snow generator
  function spawnSnowflakes(count = 80) {
    if (!snowRoot) return;
    const symbols = ['✦','✶','✻','❄','✼','✺'];
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = 'snowflake';
      el.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      const size = 8 + Math.random() * 10; // px
      const left = Math.random() * 100; // vw
      const duration = 8 + Math.random() * 10; // s
      const delay = Math.random() * -20; // negative to stagger immediately
      const sway = 6 + Math.random() * 18; // px via animation timing (handled by keyframes)
      el.style.left = left + 'vw';
      el.style.fontSize = size + 'px';
      el.style.opacity = (0.5 + Math.random() * 0.5).toString();
      el.style.animationDuration = `${duration}s, ${4 + Math.random() * 4}s`;
      el.style.animationDelay = `${delay}s, ${delay}s`;
      snowRoot.appendChild(el);
    }
  }

  async function enter() {
    try {
      // Start audio only after user gesture
      await audio.play().catch(() => {});
    } catch (e) {
      // ignore autoplay errors
    }
    if (gate) {
      gate.classList.add('fade-out');
      setTimeout(() => {
        gate.classList.add('hidden');
        app.classList.remove('hidden');
        startTyping();
      }, 500);
    }
  }

  // Expose globally as a fallback (in case addEventListener fails to bind)
  window.__enter = enter;

  if (enterBtn && enterBtn.addEventListener) {
    enterBtn.addEventListener('click', enter);
  }
  // Also allow clicking anywhere on the gate overlay
  if (gate && gate.addEventListener) {
    gate.addEventListener('click', (e) => {
      // avoid double fire if the app is already shown
      if (gate.classList.contains('hidden')) return;
      enter();
    });
  }
  // Also allow pressing Enter/Space
  document.addEventListener('keydown', (e) => {
    if (!gate) return;
    if (gate.classList.contains('hidden')) return;
    if (e.code === 'Enter' || e.code === 'Space') {
      enter();
    }
  });

  // Last-resort fallback if DOM wasn’t ready for some reason
  window.addEventListener('load', () => {
    if (gate) {
      if (!gate.classList.contains('hidden') && enterBtn && !enterBtn.__bound) {
        enterBtn.__bound = true;
        enterBtn.addEventListener('click', enter);
      }
    } else {
      // No gate: show app immediately and start typing
      if (app) startTyping();
      // Try to play default audio; may be blocked by browser
      audio && audio.play && audio.play().catch(() => {});
    }

    // Start snow (reduced amount)
    spawnSnowflakes(40);

    // Handle audio file upload
    const fileInput = document.getElementById('audioFile');
    const trackName = document.getElementById('trackName');
    if (fileInput) {
      fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        try {
          const url = URL.createObjectURL(file);
          audio.src = url;
          if (gate && !gate.classList.contains('hidden')) {
            // will start after user enters
            trackName.textContent = `Выбрано: ${file.name}`;
          } else {
            audio.play().catch(() => {});
            trackName.textContent = `Играет: ${file.name}`;
          }
        } catch (_) { /* noop */ }
      });
    }

    // Bubble trail disabled per request (cursor remains crosshair via CSS)

    // Initialize global views counter
    initViewsCounter();

    // Volume control wiring
    const volRange = document.getElementById('volumeRange');
    try {
      if (audio && volRange) {
        const saved = localStorage.getItem('audio_volume');
        const initial = saved !== null ? Math.min(1, Math.max(0, parseFloat(saved))) : 0.6;
        audio.volume = isNaN(initial) ? 0.6 : initial;
        volRange.value = String(audio.volume);
        volRange.addEventListener('input', () => {
          const v = Math.min(1, Math.max(0, parseFloat(volRange.value)));
          audio.volume = isNaN(v) ? audio.volume : v;
          localStorage.setItem('audio_volume', String(audio.volume));
        });
      }
    } catch (_) {}

    // Footer year
    const y = document.getElementById('year');
    if (y) y.textContent = String(new Date().getFullYear());
  });
})();

// Views counter via CountAPI (global)
function initViewsCounter() {
  try {
    const viewsEl = document.getElementById('views');
    if (!viewsEl) return;
    const ns = 'bio_site_counter';
    const key = (location.host + location.pathname)
      .replace(/[^a-z0-9]/gi, '_')
      .toLowerCase();
    const url = `https://api.countapi.xyz/hit/${ns}/${key}`;
    fetch(url)
      .then(r => r.json())
      .then(data => {
        if (data && typeof data.value === 'number') {
          viewsEl.textContent = `👁 ${data.value}`;
        }
      })
      .catch(() => {
        const k = `views_${key}`;
        const v = (parseInt(localStorage.getItem(k) || '0', 10) + 1);
        localStorage.setItem(k, String(v));
        viewsEl.textContent = `👁 ${v}`;
      });
  } catch (_) { /* noop */ }
}

// Try to start audio on first interaction (for autoplay policies)
(function setupAudioAutoplayFallback() {
  const audio = document.getElementById('bgAudio');
  if (!audio) return;
  let started = false;
  function tryStart() {
    if (started) return;
    started = true;
    audio.play().catch(() => {
      started = false;
    });
  }
  window.addEventListener('load', () => setTimeout(tryStart, 0));
  ['click','touchstart','keydown'].forEach(evt =>
    document.addEventListener(evt, tryStart, { once: false })
  );
})();


