/**
 * Unified Frontend CSRF & Supabase Auth Client Bridge
 * 1. Injects `x-csrf-token` from `csrf_token` cookie onto same-origin mutating fetch calls.
 * 2. Bridges Supabase Auth sessions (PKCE / OAuth callbacks / token refresh) to Express RBAC cookies.
 */
(function initAyaanAuthBridge() {
  function getCookie(name) {
    try {
      const target = `${name}=`;
      const parts = document.cookie ? document.cookie.split(';') : [];
      for (let i = 0; i < parts.length; i += 1) {
        const part = parts[i].trim();
        if (part.startsWith(target)) {
          return decodeURIComponent(part.slice(target.length));
        }
      }
    } catch (e) {}
    return '';
  }

  // Install transparent same-origin double-submit CSRF header attachment
  if (!window.__ayaanCsrfFetchPatched && typeof window.fetch === 'function') {
    const nativeFetch = window.fetch.bind(window);
    window.__ayaanCsrfFetchPatched = true;

    window.fetch = function csrfAwareFetch(input, init = {}) {
      try {
        const method = String(
          init?.method ||
          (typeof Request !== 'undefined' && input instanceof Request ? input.method : 'GET')
        ).toUpperCase();

        if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
          const urlStr = typeof input === 'string' ? input : input?.url || '';
          const parsedUrl = new URL(urlStr, window.location.origin);

          if (parsedUrl.origin === window.location.origin) {
            const csrfToken = getCookie('csrf_token');
            if (csrfToken) {
              const headers = new Headers(
                init?.headers ||
                (typeof Request !== 'undefined' && input instanceof Request ? input.headers : undefined)
              );
              if (!headers.has('x-csrf-token') && !headers.has('X-CSRF-Token')) {
                headers.set('x-csrf-token', csrfToken);
              }
              return nativeFetch(input, { ...init, headers });
            }
          }
        }
      } catch (e) {}

      return nativeFetch(input, init);
    };
  }

  let supabaseClientPromise = null;
  let lastSyncedTokenKey = '';
  let inFlightSyncPromise = null;
  let inFlightTokenKey = '';

  async function syncSupabaseSessionToBackend(session) {
    const accessToken = session?.access_token;
    if (!accessToken) return null;

    const tokenFingerprint = accessToken.slice(-24);
    try {
      if (lastSyncedTokenKey === tokenFingerprint || sessionStorage.getItem('aya_sb_synced') === tokenFingerprint) {
        return null;
      }
    } catch (e) {}

    if (inFlightSyncPromise && inFlightTokenKey === tokenFingerprint) {
      return inFlightSyncPromise;
    }

    inFlightTokenKey = tokenFingerprint;
    inFlightSyncPromise = (async () => {
      try {
        const res = await window.fetch('/api/v1/auth/supabase/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ accessToken }),
        });

        const payload = await res.json().catch(() => null);
        if (res.ok && payload?.data) {
          lastSyncedTokenKey = tokenFingerprint;
          try {
            sessionStorage.setItem('aya_sb_synced', tokenFingerprint);
          } catch (e) {}
          window.dispatchEvent(new CustomEvent('ayaan:auth-synced', { detail: payload.data }));
          return payload.data;
        }

        window.dispatchEvent(
          new CustomEvent('ayaan:auth-error', {
            detail: { message: payload?.message || 'Unable to complete sign-in session verification.' },
          })
        );
        return null;
      } catch (err) {
        window.dispatchEvent(
          new CustomEvent('ayaan:auth-error', {
            detail: { message: err?.message || 'Network error while verifying sign-in session.' },
          })
        );
        return null;
      } finally {
        if (inFlightTokenKey === tokenFingerprint) {
          inFlightSyncPromise = null;
          inFlightTokenKey = '';
        }
      }
    })();

    return inFlightSyncPromise;
  }

  function loadSupabaseSdkScript() {
    if (window.supabase && typeof window.supabase.createClient === 'function') {
      return Promise.resolve(window.supabase);
    }
    return new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-ayaan-supabase-sdk]');
      if (existing) {
        existing.addEventListener('load', () => resolve(window.supabase));
        existing.addEventListener('error', reject);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
      script.async = true;
      script.dataset.ayaanSupabaseSdk = 'true';
      script.onload = () => resolve(window.supabase);
      script.onerror = () => reject(new Error('Failed to load Supabase SDK'));
      document.head.appendChild(script);
    });
  }

  async function getClient() {
    const isStaticPreview = (typeof window !== 'undefined' &&
      (window.location.hostname.endsWith('.github.io') || window.location.protocol === 'file:')) &&
      !window.AYAAN_API_BASE;
    if (isStaticPreview) return null;

    if (!supabaseClientPromise) {
      supabaseClientPromise = (async () => {
        const res = await window.fetch('/api/v1/auth/supabase-config', { credentials: 'include' });
        if (!res.ok) return null;
        const json = await res.json();
        const cfg = json?.data;
        if (!cfg?.enabled || !cfg.url || !cfg.publishableKey) {
          return null;
        }

        const sdk = await loadSupabaseSdkScript();
        if (!sdk || typeof sdk.createClient !== 'function') return null;

        const client = sdk.createClient(cfg.url, cfg.publishableKey, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
          },
        });

        client.auth.onAuthStateChange((event, session) => {
          if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session?.access_token) {
            void syncSupabaseSessionToBackend(session);
          } else if (event === 'SIGNED_OUT') {
            lastSyncedTokenKey = '';
            try {
              sessionStorage.removeItem('aya_sb_synced');
            } catch (e) {}
          }
        });

        return client;
      })();
    }
    return supabaseClientPromise;
  }

  window.ayaanSupabaseAuth = {
    getClient,
    async signOut() {
      lastSyncedTokenKey = '';
      try {
        sessionStorage.removeItem('aya_sb_synced');
      } catch (e) {}
      try {
        const client = await getClient();
        if (client) {
          await client.auth.signOut();
        }
      } catch (e) {}
    },
    async signInWithOAuth(provider, redirectTo) {
      const client = await getClient();
      if (!client) return false;
      const options = {
        redirectTo: redirectTo || window.location.origin,
      };
      if (provider === 'google') {
        options.queryParams = { prompt: 'select_account' };
      }
      const { error } = await client.auth.signInWithOAuth({
        provider,
        options,
      });
      if (error) throw error;
      return true;
    },
  };

  // Auto-complete Supabase OAuth / Magic Link redirects on page load when present in URL
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const oauthErrorDesc = searchParams.get('error_description') || hashParams.get('error_description');
    const oauthError = searchParams.get('error') || hashParams.get('error');
    const hasSupabaseRedirect =
      window.location.hash.includes('access_token=') ||
      searchParams.has('code');

    const completeSupabaseRedirect = async () => {
      if (oauthErrorDesc || oauthError) {
        window.dispatchEvent(
          new CustomEvent('ayaan:auth-error', {
            detail: { message: oauthErrorDesc || oauthError || 'OAuth authentication failed.' },
          })
        );
        try {
          ['error', 'error_code', 'error_description'].forEach((k) => searchParams.delete(k));
          const cleanQuery = searchParams.toString();
          const cleanUrl = window.location.pathname + (cleanQuery ? `?${cleanQuery}` : '');
          window.history.replaceState({}, '', cleanUrl);
        } catch (e) {}
        return;
      }

      if (!hasSupabaseRedirect) return;
      const client = await getClient();
      if (!client) return;
      const { data, error } = await client.auth.getSession();
      if (error) {
        window.dispatchEvent(
          new CustomEvent('ayaan:auth-error', {
            detail: { message: error.message || 'OAuth callback verification failed.' },
          })
        );
      } else if (data?.session) {
        await syncSupabaseSessionToBackend(data.session);
      }
      try {
        if (searchParams.has('code')) {
          searchParams.delete('code');
          const cleanQuery = searchParams.toString();
          const cleanUrl = window.location.pathname + (cleanQuery ? `?${cleanQuery}` : '');
          window.history.replaceState({}, '', cleanUrl);
        } else if (window.location.hash.includes('access_token=')) {
          window.history.replaceState({}, '', window.location.pathname + window.location.search);
        }
      } catch (e) {}
    };

    if (oauthErrorDesc || oauthError || hasSupabaseRedirect) {
      if (document.readyState === 'loading') {
        window.addEventListener('DOMContentLoaded', () => { void completeSupabaseRedirect(); });
      } else {
        void completeSupabaseRedirect();
      }
    }
  } catch (e) {}
})();
