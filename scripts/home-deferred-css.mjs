// Size and paint the published directory normally. On short mobile screens
// only native lazy images inside its offscreen portraits need tighter bounds.
function prepareCatalogPosters() {
  if (!globalThis.CSSStyleSheet?.prototype.replaceSync || !globalThis.IntersectionObserver ||
      !document.adoptedStyleSheets || !globalThis.CSS?.escape) return;
  const media = '(max-width: 540px) and (max-height: 950px)';
  if (!globalThis.matchMedia?.(media).matches || location.hash || scrollY) return;
  const selector = '[data-my-coach-card] [data-coach-motion-context="card"]';
  const sheet = new CSSStyleSheet();
  const shown = new Set();
  const events = ['beforeprint', 'focusin', 'pointerdown', 'keydown', 'pagehide'];
  let active = true, total = 0;
  const hide = text => sheet.replaceSync('@media screen and ' + media + '{' + text +
    ' > img[loading="lazy"]{display:none!important}}');
  const stopWhilePending = () => { if (!total && scrollY > 0) stop(); };
  const observer = new IntersectionObserver(entries => {
    if (!active) return;
    try {
      let changed = false;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        shown.add(entry.target.getAttribute('data-coach-motion-media'));
        observer.unobserve(entry.target);
        changed = true;
      }
      if (!changed) return;
      if (shown.size === total) { stop(); return; }
      hide(selector + [...shown].map(id => ':not([data-coach-motion-media="' + CSS.escape(id) + '"])').join(''));
    } catch { stop(); }
  }, {rootMargin: '450px 0px'});

  function stop() {
    if (!active) return;
    active = false;
    // Clear the rule even on a browser that refuses to replace its adopted list.
    try { sheet.replaceSync(''); } catch {}
    try { document.adoptedStyleSheets = document.adoptedStyleSheets.filter(item => item !== sheet); } catch {}
    observer.disconnect();
    removeEventListener('scroll', stopWhilePending, true);
    for (const type of events) removeEventListener(type, stop, true);
  }

  try {
    for (const type of events) addEventListener(type, stop, {capture: true});
    addEventListener('scroll', stopWhilePending, {capture: true, passive: true});
    hide(selector);
    // Install only after the observer and every native fallback are ready.
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  } catch { stop(); return; }
  return ready => {
    if (!active) return;
    try {
      if (!ready) { stop(); return; }
      const nodes = document.querySelectorAll(selector);
      total = nodes.length;
      if (!total) { stop(); return; }
      for (const node of nodes) observer.observe(node);
    } catch { stop(); }
  };
}

// Give the existing eager/high hero one short, bounded loading interval before
// the measured large Samir rail image and redundant offscreen fallbacks share it.
// All rail backgrounds and other rail tiles retain their native loading.
// This alters no image URL, dimensions, crop, React node or final stylesheet.
function prioritizeCatalogPortrait() {
  // This changes only static request order. Reduced motion keeps every native
  // animation/video restriction while its eager portrait gets the same priority.
  const sheet = new CSSStyleSheet();
  const events = ['beforeprint', 'focusin', 'pointerdown', 'keydown', 'touchstart', 'scroll', 'pagehide'];
  let active = true, portrait, timeout;
  function release() {
    if (!active) return;
    active = false;
    clearTimeout(timeout);
    portrait?.removeEventListener('load', release);
    portrait?.removeEventListener('error', release);
    removeEventListener('DOMContentLoaded', watch);
    for (const type of events) removeEventListener(type, release, true);
    // Clear first: even a browser refusing an adopted-list replacement must
    // restore its original visible artwork and native lazy-loading behavior.
    try { sheet.replaceSync(''); } catch {}
    try { document.adoptedStyleSheets = document.adoptedStyleSheets.filter(item => item !== sheet); } catch {}
  }
  function watch() {
    if (!active) return;
    try {
      portrait = document.querySelector('[data-my-coach-hero] [data-coach-motion-context="hero"] img');
      if (!portrait) { release(); return; }
      portrait.addEventListener('load', release, {once: true});
      portrait.addEventListener('error', release, {once: true});
      // Includes cached success and a failure predating the listeners.
      if (portrait.complete) release();
    } catch { release(); }
  }
  try {
    const scope = '[data-my-coach-catalog][lang]';
    sheet.replaceSync('@media screen and (max-width: 540px) and (max-height: 950px){' +
      scope + ' [data-my-coach-hero] > [data-persona][aria-hidden="true"],' +
      scope + ' [data-my-coach-card] > [data-persona][aria-hidden="true"]{background-image:none!important}' +
      scope + ' [data-my-coach-rail] [data-persona="genie"] > picture > img[loading="lazy"][src$="/genie-natural-opening-v2.webp"]{display:none!important}}');
    for (const type of events) addEventListener(type, release, {capture: true, passive: true});
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    timeout = setTimeout(release, 2500);
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', watch, {once: true});
    else watch();
  } catch { release(); }
}

// Serialized into the generated public document and authorized by its CSP hash.
export function restoreHomeStyles(preparePosters, prioritizePortrait) {
  let resumePosters;
  try { resumePosters = preparePosters?.(); } catch {}
  // Reuse the same supported, unscrolled mobile-only entry admission. All other
  // pages and browsers keep their native image behavior without a loading gate.
  if (resumePosters) { try { prioritizePortrait?.(); } catch {} }

  let started = false;
  function start() {
    if (started || document.readyState === 'loading') return;
    started = true;
    // Keep the original link/href/data-precedence nodes in place so React's
    // stylesheet resource lookup and the original cascade are preserved.
    const links = [...document.querySelectorAll('link[data-home-full-style]')];
    const originalMedia = links.map(link => link.getAttribute('data-home-original-media'));
    const pending = links.map(link => new Promise(resolve => {
      link.addEventListener('load', () => resolve(true), {once: true});
      link.addEventListener('error', () => resolve(false), {once: true});
      // Chromium can expose a sheet with no rules after a failed request.
      // Parsed rules also recognize a successful load before these listeners.
      try {
        if (link.sheet?.cssRules.length) resolve(true);
      } catch {
        // A pending sheet may be unreadable. Its events or the timeout take over.
      }
    }));
    const activate = () => links.forEach((link, i) => {
      if (originalMedia[i] === null) link.removeAttribute('media');
      else link.setAttribute('media', originalMedia[i]);
    });
    const activateFallback = () => {
      activate();
      // A stylesheet error can predate our listeners. Release native images
      // even when its promise never settles and critical CSS stays in place.
      try { resumePosters?.(false); } catch {}
    };
    const timeout = setTimeout(activateFallback, 2500);
    Promise.all(pending).then(results => {
      clearTimeout(timeout);
      activate();
      // The complete original rules now own the cascade. Retain the inline
      // fallback if any stylesheet failed, rather than blanking the hero.
      const complete = links.length > 0 && results.every(Boolean);
      if (complete) {
        document.querySelector('style[data-home-critical-css]')?.remove();
      }
      try { resumePosters?.(complete); } catch {}
    });
  }
  // The complete cascade is independent of image decoding and paint frames.
  // Once the DOM is present, observe its original sheets immediately; already
  // loaded sheets can take over before the hero's first paint. The critical
  // fallback still owns the page until every sheet succeeds.
  for (const type of ['pointerdown', 'keydown', 'touchstart', 'scroll']) {
    addEventListener(type, start, {once: true, passive: true, capture: true});
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start, {once: true});
  else start();
}
export const restoreStyles = '(' + restoreHomeStyles.toString() + ')(' + prepareCatalogPosters.toString() + ',' + prioritizeCatalogPortrait.toString() + ');';
