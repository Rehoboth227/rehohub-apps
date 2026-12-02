/* Rehohub apps: what makes the website's screens behave like a phone app. Loaded at the top of every screen,
   right after app-config.js (window.RH_APP) and before the account client (assets/js/rh-auth.js).
   - Links to pages this app carries stay in the app. Links to another product (in a single-product app),
     to the website's other pages, or to other sites open in the phone's browser.
   - Flutterwave checkout opens in the phone's browser; when the person comes back, the screen refreshes so
     the payment shows (the server confirms it, as on the website).
   - Android back button goes back a screen, and closes the app from the start screen.
   Uses Capacitor's App and Browser plugins when present, and plain browser behaviour otherwise (for testing
   the screens in a normal browser). */
(() => {
  "use strict";
  const C = window.RH_APP;
  if (!C) return;
  const cap = window.Capacitor;
  const plugin = (n) => (cap && cap.Plugins && cap.Plugins[n]) || null;
  const ROOT = new URL("./", document.currentScript.src).href; // app-shell.js sits at the app's root

  let awayForPayment = false;
  function openExternal(url) {
    const Browser = plugin("Browser");
    if (Browser) Browser.open({ url, presentationStyle: "popover" }).catch(() => window.open(url, "_blank"));
    else window.open(url, "_blank", "noopener");
  }
  C.openExternal = (url) => {
    awayForPayment = true;
    openExternal(url);
  };

  // A path inside the app (relative to its root), or null for anything else.
  function inApp(href) {
    let u;
    try {
      u = new URL(href, location.href);
    } catch (e) {
      return null;
    }
    if (u.origin !== location.origin || !u.href.startsWith(ROOT)) return { external: u };
    return { rel: u.href.slice(ROOT.length).split(/[?#]/)[0], url: u };
  }
  const allowed = (rel) => rel === "" || C.allow.some((a) => (a.endsWith("/") ? rel.startsWith(a) : rel === a));

  document.addEventListener(
    "click",
    (e) => {
      const a = e.target.closest && e.target.closest("a[href]");
      if (!a || e.defaultPrevented) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#") || /^(mailto|tel|sms|javascript):/i.test(href)) return;
      const where = inApp(a.href);
      if (!where) return;
      if (where.external) {
        if (!/^https?:$/.test(where.external.protocol)) return;
        e.preventDefault();
        openExternal(where.external.href);
        return;
      }
      if (allowed(where.rel)) {
        if (a.target === "_blank" && !a.hasAttribute("download")) {
          e.preventDefault();
          location.href = where.url.href; // stay inside the app
        }
        return;
      }
      // Another product or a website page this app doesn't carry: open it on rehohub.com.
      e.preventDefault();
      openExternal(C.site + where.rel + where.url.search + where.url.hash);
    },
    true,
  );

  // Coming back from Flutterwave (or the phone's browser): refresh so the new state shows.
  const App = plugin("App");
  const Browser = plugin("Browser");
  const back = () => {
    if (awayForPayment) {
      awayForPayment = false;
      location.reload();
    }
  };
  if (Browser && Browser.addListener) Browser.addListener("browserFinished", back);
  if (App && App.addListener) {
    App.addListener("resume", back);
    App.addListener("backButton", ({ canGoBack }) => {
      const start = new URL(C.start, ROOT).href.split(/[?#]/)[0];
      if (location.href.split(/[?#]/)[0] === start && !location.hash.replace(/^#\/?/, "")) App.exitApp();
      else if (canGoBack || history.length > 1) history.back();
      else App.exitApp();
    });
  }
  document.documentElement.classList.add("in-app", "in-app--" + C.id.split(".").pop());
})();
