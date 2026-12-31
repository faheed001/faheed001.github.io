/* PostHog analytics — shared snippet, loaded in the <head> of every page.
   The project token is a public client-side key. Later code reaches the client via window.posthog. */
(function initAyaanPosthog(doc, win) {
  var CONSENT_KEY = 'cookie_consent';

  function getConsentChoice() {
    try {
      return win.localStorage.getItem(CONSENT_KEY);
    } catch (e) {
      return null;
    }
  }

  var hasConsent = getConsentChoice() === 'accepted';
  var initialConsentAccepted = hasConsent;
  var isPosthogLoaded = false;
  var pathname = (win.location && win.location.pathname) || '';
  var isAdminSurface = /^\/admin(\.html)?(\/|$)/i.test(pathname);

  !function(t,e){var o,n,p,r;e.__SV||(win.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e}}),Object.defineProperty(u.people,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+".people (stub)"}}),o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagResult isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(doc,win.posthog||[]);

  win.posthog.init('phc_weiFkuFaEt3fbUwbqdP3oLj5e6KPR6oq8P3sjMdzXRk4', {
    api_host: 'https://us.i.posthog.com',
    defaults: '2026-08-30',
    // GDPR / CCPA compliance: require explicit cookie consent before capturing or persisting identifiers
    opt_out_capturing_by_default: !hasConsent,
    opt_out_persistence_by_default: !hasConsent,
    respect_dnt: true,
    // Global error tracking: wraps window.onerror and unhandled promise rejections when opted in
    capture_exceptions: true,
    // Disable session recording on administrative portals and redact sensitive inputs/network bodies
    disable_session_recording: isAdminSurface,
    session_recording: {
      maskAllInputs: true,
      maskTextSelector: '.sensitive-mask, [data-private], input[type="password"], textarea[data-sensitive]',
      recordHeaders: false,
      recordBody: false,
    },
    loaded: function(ph) {
      isPosthogLoaded = true;
      if (getConsentChoice() === 'accepted') {
        if (typeof ph.has_opted_out_capturing === 'function' && ph.has_opted_out_capturing()) {
          ph.opt_in_capturing({ captureEventName: false });
        }
        if (!initialConsentAccepted && typeof ph.capture === 'function') {
          ph.capture('$pageview');
        }
      } else if (typeof ph.has_opted_out_capturing === 'function' && !ph.has_opted_out_capturing()) {
        ph.opt_out_capturing();
      }
    },
  });

  win.ayaanIdentifyPosthogUser = function ayaanIdentifyPosthogUser(user) {
    if (!win.posthog || typeof win.posthog.identify !== 'function' || !user || !user.id) {
      return false;
    }
    if (getConsentChoice() !== 'accepted') {
      return false;
    }
    var first = user.firstName || user.first_name || '';
    var last = user.lastName || user.last_name || '';
    var fullName = [first, last].filter(Boolean).join(' ').trim() || user.name || '';
    var traits = {};
    if (user.email) traits.email = user.email;
    if (fullName) traits.name = fullName;
    if (user.role) traits.role = user.role;
    win.posthog.identify(String(user.id), traits);
    return true;
  };

  win.ayaanResetPosthogUser = function ayaanResetPosthogUser() {
    if (win.posthog && typeof win.posthog.reset === 'function') {
      win.posthog.reset();
    }
  };

  win.ayaanSetPosthogConsent = function ayaanSetPosthogConsent(choice) {
    if (!win.posthog) return;
    if (choice === 'accepted') {
      if (!isPosthogLoaded) {
        if (typeof win.posthog.opt_in_capturing === 'function') {
          win.posthog.opt_in_capturing({ captureEventName: false });
        }
        return;
      }
      var wasOptedOut = typeof win.posthog.has_opted_out_capturing === 'function'
        ? win.posthog.has_opted_out_capturing()
        : false;
      if (typeof win.posthog.opt_in_capturing === 'function') {
        win.posthog.opt_in_capturing({ captureEventName: false });
      }
      if (wasOptedOut && typeof win.posthog.capture === 'function') {
        win.posthog.capture('$pageview');
      }
    } else {
      if (typeof win.posthog.opt_out_capturing === 'function') {
        win.posthog.opt_out_capturing();
      }
      if (typeof win.posthog.reset === 'function') {
        win.posthog.reset();
      }
    }
  };
})(document, window);
