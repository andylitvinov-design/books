// Run before the app router hydrates. A browser Back/Forward action can arrive
// while the new document is still parsing; React effects are too late then.
// Keep the exact history destination until the full CSP boundary takes over.
export const CSP_PREHYDRATION_SOURCE = `(()=>{
  const s={ destination: null, dispose: null };
  // WebKit can traverse Back/Forward before parser-time scripts execute.
  // NavigationTiming.name is the URL whose HTML this document actually
  // received. If history already changed the address, *never* hydrate the
  // previous document's tree/CSP against a new URL. Do a normal replacement.
  let race=null;
  try {
    const name=window.performance?.getEntriesByType?.('navigation')?.[0]?.name;
    if (name) {
      const req=new URL(name, window.location.href);
      const now=new URL(window.location.href);
      if (req.origin===now.origin &&
          (req.pathname!==now.pathname||req.search!==now.search))
        race=now.href;
    }
  } catch {
    // NavigationTiming may be unavailable in older browsers.
  }
  if (race) {
    s.destination=race;
    window.__cspPreHydration=s;
    window.__hhOptionalReadsDeparting=true;
    // Stop HTML and still-loading client chunks BEFORE replacing the URL.
    // This avoids React hydration #418 under WebKit rapid-history traversal.
    window.stop?.();
    window.location.replace(race);
    return;
  }
  // A new document can traverse to a same-policy history entry whose Next
  // router tree belongs to an earlier document. Do not replay that foreign tree:
  // a following hard navigation can cancel its still-loading route chunks.
  // Observe native entry keys without changing Next's history state or methods.
  const keys=new Set();
  const remember=()=>{
    const key=window.navigation?.currentEntry?.key;
    if (key) keys.add(key);
  };
  remember();
  window.navigation?.addEventListener('currententrychange', e=>{
    if (e.navigationType==='push'||e.navigationType==='replace') remember();
  });
  window.__hhOwnsHistoryEntry=()=>{
    const key=window.navigation?.currentEntry?.key;
    // Older engines retain the existing CSP-class history behavior.
    return !key||keys.has(key);
  };
  // Hydration may mount optional readers after a hard history navigation has
  // already started. Keep a document-lifetime signal before React loads.
  window.__hhOptionalReadsDeparting=false;
  const leave=()=>{ window.__hhOptionalReadsDeparting=true; };
  let from=null;
  let foreign=null;
  let native=null;
  window.navigation?.addEventListener('navigate', e=>{
    const key=window.navigation?.currentEntry?.key;
    const to=e.destination;
    if (e.navigationType==='traverse') {
      // A newer native document traversal supersedes an older parser-time
      // replacement even before WebKit updates the current history entry.
      native=to?.sameDocument===false&&key &&
        typeof to.url==='string'&&to.url!==window.location.href
        ? { key, source: window.location.href }:null;
      if (native&&s.destination===native.source)
        s.destination=null;
      // A chain of native traversals can cross more than one foreign entry
      // before this document is replaced. Keep the last locally owned URL;
      // using the intermediate foreign address would admit stale hydration.
      if (!key||keys.has(key)||!from) from=window.location.href;
      // A second Back may announce its destination before changing the
      // current entry key. Keep the old-entry replay guard during that gap.
      if (!foreign||foreign.key!==key ||
          foreign.url!==window.location.href) foreign=null;
    }
    if (native?.key===key &&
        native?.source===window.location.href &&
        e.navigationType==='replace'&&to?.sameDocument===false &&
        to.url===native.source&&e.cancelable &&
        e.userInitiated!==true&&!e.sourceElement) {
      e.preventDefault();
      return;
    }
    if (to?.sameDocument===false) {
      leave();
      if (e.navigationType!=='traverse') {
        foreign=e.navigationType==='replace'&&key&&from &&
          !keys.has(key)&&to.url===window.location.href&&from!==to.url
          ? { key, url: to.url, staleUrl: from }:null;
      }
      return;
    }
    // During rapid Back/Forward, the outgoing Next router can replay its
    // canonical URL after the CSP guard starts replacing a foreign entry.
    // Preserve that entry's real URL so Forward lands at the original page.
    if (foreign&&foreign.key===key &&
        foreign.url===window.location.href &&
        e.navigationType==='replace'&&to?.sameDocument===true &&
        to.url===foreign.staleUrl&&e.cancelable&&!e.sourceElement) {
      e.preventDefault();
    } else if (e.navigationType==='push') {
      from=null;
      foreign=null;
    }
  });
  const reset=()=>{ from=null; foreign=null; native=null; };
  window.addEventListener('pagehide', reset, true);
  // WebKit may hydrate while the outgoing document awaits the next response,
  // before pagehide. Block optional reads at the earlier departure signal.
  window.addEventListener('beforeunload', leave, true);
  window.addEventListener('pagehide', leave, true);
  const resume=e=>{
    // A late pageshow from an outgoing document is not a successful restore.
    // Only its own history entry can reopen the optional-read gate.
    if (e?.type==='pageshow'&&!window.__hhOwnsHistoryEntry()) return;
    window.__hhOptionalReadsDeparting=false;
  };
  window.addEventListener('pageshow', resume, true);
  // Staying after an unrelated unload prompt need not dispatch pageshow. Only
  // genuine interaction with the visible document can reopen the read gate.
  const active=e=>{
    if (e.isTrusted===true&&document.visibilityState!=='hidden') {
      // WebKit can label a delayed history.replaceState as user initiated.
      // A fresh pointer or key event belongs to the user and ends recovery.
      reset();
      resume();
    }
  };
  window.addEventListener('pointerdown', active, true);
  window.addEventListener('keydown', active, true);
  const base=window.location.href.split('#')[0];
  let had=window.location.href.includes('#');
  const onPop=e=>{
    const href=window.location.href;
    if (href.split('#')[0]===base) {
      const has=href.includes('#');
      const hash=has||had;
      had=has;
      // Replacing a native fragment can synchronously dispatch popstate again.
      // The current document already owns its path and query in this case.
      if (hash) return;
    }
    e.stopImmediatePropagation();
    if (s.destination===href) return;
    leave();
    s.destination=href;
    // Stop only a still-parsing document. After DOMContentLoaded the webpack
    // runtime can already await chunks: manually aborting those requests emits
    // ChunkLoadError before the replacement document arrives.
    if (document.readyState==='loading') window.stop?.();
    window.location.replace(s.destination);
  };
  s.dispose=()=>window.removeEventListener('popstate', onPop, true);
  window.__cspPreHydration=s;
  window.addEventListener('popstate', onPop, true);
})();`;

// Preserve every executable character and line boundary. Only trusted static
// full-line comments and leading indentation are removed; the parser-time
// guard stays inline, nonce-bound, and identical in behavior.
export const CSP_PREHYDRATION_SCRIPT = CSP_PREHYDRATION_SOURCE.split('\n')
  .map(line => { const code = line.trimStart(); return code.startsWith('//') ? '' : code; })
  .join('\n');
