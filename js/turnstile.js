/**
 * The Ayaan Foundation - Cloudflare Turnstile Client Helper
 * Dynamically hydrates Turnstile challenges on public/auth forms only when
 * Turnstile is enabled on the backend (/api/v1/public/security-config).
 */
(function initAyaanTurnstile(doc, win) {
  var configPromise = null;
  var scriptPromise = null;
  var widgetMap = new WeakMap();

  function fetchSecurityConfig() {
    if (!configPromise) {
      configPromise = win
        .fetch('/api/v1/public/security-config', { credentials: 'include' })
        .then(function(res) {
          return res.ok ? res.json() : null;
        })
        .then(function(json) {
          return (json && json.data) || { turnstileEnabled: false, turnstileSiteKey: null };
        })
        .catch(function() {
          return { turnstileEnabled: false, turnstileSiteKey: null };
        });
    }
    return configPromise;
  }

  function loadTurnstileScript() {
    if (win.turnstile && typeof win.turnstile.render === 'function') {
      return Promise.resolve(win.turnstile);
    }
    if (!scriptPromise) {
      scriptPromise = new Promise(function(resolve, reject) {
        var script = doc.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.onload = function() {
          resolve(win.turnstile || null);
        };
        script.onerror = function() {
          reject(new Error('Failed to load Cloudflare Turnstile script'));
        };
        (doc.head || doc.documentElement).appendChild(script);
      });
    }
    return scriptPromise;
  }

  function getOrCreateSlot(formEl) {
    var existing = formEl.querySelector('.cf-turnstile-slot');
    if (existing) return existing;

    var slot = doc.createElement('div');
    slot.className = 'cf-turnstile-slot';
    slot.style.margin = '12px 0';
    slot.style.minHeight = '65px';
    slot.style.display = 'flex';
    slot.style.justifyContent = 'center';

    var submitBtn = formEl.querySelector('button[type="submit"]');
    if (submitBtn && submitBtn.parentNode === formEl) {
      formEl.insertBefore(slot, submitBtn);
    } else if (submitBtn && submitBtn.parentNode && submitBtn.parentNode.parentNode === formEl) {
      formEl.insertBefore(slot, submitBtn.parentNode);
    } else {
      formEl.appendChild(slot);
    }
    return slot;
  }

  async function mountTurnstile(formOrSelector, options) {
    var formEl = typeof formOrSelector === 'string'
      ? doc.querySelector(formOrSelector)
      : formOrSelector;
    if (!formEl) return null;

    var cfg = await fetchSecurityConfig();
    if (!cfg || !cfg.turnstileEnabled || !cfg.turnstileSiteKey) {
      return null;
    }

    var turnstile = await loadTurnstileScript().catch(function() { return null; });
    if (!turnstile || typeof turnstile.render !== 'function') {
      return null;
    }

    var prev = widgetMap.get(formEl);
    var slot = getOrCreateSlot(formEl);
    if (prev && prev.slot === slot && slot.children.length > 0) {
      return prev.widgetId;
    }

    var theme = doc.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    var action = (options && options.action) || formEl.getAttribute('data-turnstile-action') || undefined;
    var widgetId = turnstile.render(slot, {
      sitekey: cfg.turnstileSiteKey,
      theme: theme,
      action: action,
      callback: function(token) {
        var entry = widgetMap.get(formEl) || {};
        entry.token = token;
        entry.slot = slot;
        entry.widgetId = widgetId;
        widgetMap.set(formEl, entry);
      },
      'expired-callback': function() {
        var entry = widgetMap.get(formEl);
        if (entry) entry.token = '';
      },
      'error-callback': function() {
        var entry = widgetMap.get(formEl);
        if (entry) entry.token = '';
      },
    });

    widgetMap.set(formEl, { widgetId: widgetId, slot: slot, token: '' });
    return widgetId;
  }

  win.ayaanMountTurnstile = mountTurnstile;

  win.ayaanGetTurnstileToken = function ayaanGetTurnstileToken(formOrSelector) {
    var formEl = typeof formOrSelector === 'string'
      ? doc.querySelector(formOrSelector)
      : formOrSelector;
    if (!formEl) return '';

    var hiddenInput = formEl.querySelector('input[name="cf-turnstile-response"]');
    if (hiddenInput && hiddenInput.value) {
      return hiddenInput.value;
    }

    var entry = widgetMap.get(formEl);
    if (entry && entry.widgetId != null && win.turnstile && typeof win.turnstile.getResponse === 'function') {
      return win.turnstile.getResponse(entry.widgetId) || entry.token || '';
    }
    return (entry && entry.token) || '';
  };

  win.ayaanResetTurnstile = function ayaanResetTurnstile(formOrSelector) {
    var formEl = typeof formOrSelector === 'string'
      ? doc.querySelector(formOrSelector)
      : formOrSelector;
    if (!formEl) return;

    var entry = widgetMap.get(formEl);
    if (entry && entry.widgetId != null && win.turnstile && typeof win.turnstile.reset === 'function') {
      win.turnstile.reset(entry.widgetId);
      entry.token = '';
    }
  };

  function autoMountAll() {
    var forms = doc.querySelectorAll('form[data-turnstile-action]');
    if (!forms || !forms.length) return;
    forms.forEach(function(formEl) {
      void mountTurnstile(formEl, { action: formEl.getAttribute('data-turnstile-action') });
    });
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', autoMountAll);
  } else {
    autoMountAll();
  }
})(document, window);
