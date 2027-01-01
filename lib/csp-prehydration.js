// Run before the app router hydrates. A browser Back/Forward action can arrive
// while the new document is still parsing; React effects are too late then.
// Keep the exact history destination until the full CSP boundary takes over.
export const CSP_PREHYDRATION_SOURCE = `(() => {
  const state = { destination: null, dispose: null };
  // WebKit can traverse Back/Forward before parser-time scripts execute.
  // NavigationTiming.name is the URL whose HTML this document actually
  // received. If history already changed the address, *never* hydrate the
  // previous document's tree/CSP against a new URL. Do a normal replacement.
  let racedHistoryDestination = null;
  try {
    const name = window.performance?.getEntriesByType?.('navigation')?.[0]?.name;
    if (name) {
      const requested = new URL(name, window.location.href);
      const actual = new URL(window.location.href);
      if (requested.origin === actual.origin &&
          (requested.pathname !== actual.pathname || requested.search !== actual.search))
        racedHistoryDestination = actual.href;
    }
  } catch { /* NavigationTiming may be unavailable in older browsers. */ }
  if (racedHistoryDestination) {
    state.destination = racedHistoryDestination;
    window.__cspPreHydration = state;
    window.__hhOptionalReadsDeparting = true;
    // Stop HTML and still-loading client chunks BEFORE replacing the URL.
    // This avoids React hydration #418 under WebKit rapid-history traversal.
    window.stop?.();
    window.location.replace(racedHistoryDestination);
    return;
  }
  // A new document can traverse to a same-policy history entry whose Next
  // router tree belongs to an earlier document. Do not replay that foreign tree:
  // a following hard navigation can cancel its still-loading route chunks.
  // Observe native entry keys without changing Next's history state or methods.
  const documentEntries = new Set();
  const rememberCurrentEntry = () => {
    const key = window.navigation?.currentEntry?.key;
    if (key) documentEntries.add(key);
  };
  rememberCurrentEntry();
  window.navigation?.addEventListener('currententrychange', event => {
    if (event.navigationType === 'push' || event.navigationType === 'replace') rememberCurrentEntry();
  });
  window.__hhOwnsHistoryEntry = () => {
    const key = window.navigation?.currentEntry?.key;
    // Older engines retain the existing CSP-class history behavior.
    return !key || documentEntries.has(key);
  };
  // Hydration may mount optional readers after a hard history navigation has
  // already started. Keep a document-lifetime signal before React loads.
  window.__hhOptionalReadsDeparting = false;
  const departing = () => { window.__hhOptionalReadsDeparting = true; };
  let traversedFrom = null;
  let replacingForeignEntry = null;
  let nativeDocumentTraversal = null;
  window.navigation?.addEventListener('navigate', event => {
    const key = window.navigation?.currentEntry?.key;
    const target = event.destination;
    if (event.navigationType === 'traverse') {
      // A newer native document traversal supersedes an older parser-time
      // replacement even before WebKit updates the current history entry.
      nativeDocumentTraversal = target?.sameDocument === false && key &&
        typeof target.url === 'string' && target.url !== window.location.href
        ? { key, source: window.location.href } : null;
      if (nativeDocumentTraversal && state.destination === nativeDocumentTraversal.source)
        state.destination = null;
      // A chain of native traversals can cross more than one foreign entry
      // before this document is replaced. Keep the last locally owned URL;
      // using the intermediate foreign address would admit stale hydration.
      if (!key || documentEntries.has(key) || !traversedFrom) traversedFrom = window.location.href;
      // A second Back may announce its destination before changing the
      // current entry key. Keep the old-entry replay guard during that gap.
      if (!replacingForeignEntry || replacingForeignEntry.key !== key ||
          replacingForeignEntry.url !== window.location.href) replacingForeignEntry = null;
    }
    if (nativeDocumentTraversal?.key === key &&
        nativeDocumentTraversal?.source === window.location.href &&
        event.navigationType === 'replace' && target?.sameDocument === false &&
        target.url === nativeDocumentTraversal.source && event.cancelable &&
        event.userInitiated !== true && !event.sourceElement) {
      event.preventDefault();
      return;
    }
    if (target?.sameDocument === false) {
      departing();
      if (event.navigationType !== 'traverse') {
        replacingForeignEntry = event.navigationType === 'replace' && key && traversedFrom &&
          !documentEntries.has(key) && target.url === window.location.href && traversedFrom !== target.url
          ? { key, url: target.url, staleUrl: traversedFrom } : null;
      }
      return;
    }
    // During rapid Back/Forward, the outgoing Next router can replay its
    // canonical URL after the CSP guard starts replacing a foreign entry.
    // Preserve that entry's real URL so Forward lands at the original page.
    if (replacingForeignEntry && replacingForeignEntry.key === key &&
        replacingForeignEntry.url === window.location.href &&
        event.navigationType === 'replace' && target?.sameDocument === true &&
        target.url === replacingForeignEntry.staleUrl && event.cancelable && !event.sourceElement) {
      event.preventDefault();
    } else if (event.navigationType === 'push') {
      traversedFrom = null;
      replacingForeignEntry = null;
    }
  });
  const forgetTraversal = () => { traversedFrom = null; replacingForeignEntry = null; nativeDocumentTraversal = null; };
  window.addEventListener('pagehide', forgetTraversal, true);
  // WebKit may hydrate while the outgoing document awaits the next response,
  // before pagehide. Block optional reads at the earlier departure signal.
  window.addEventListener('beforeunload', departing, true);
  window.addEventListener('pagehide', departing, true);
  const resume = event => {
    // A late pageshow from an outgoing document is not a successful restore.
    // Only its own history entry can reopen the optional-read gate.
    if (event?.type === 'pageshow' && !window.__hhOwnsHistoryEntry()) return;
    window.__hhOptionalReadsDeparting = false;
  };
  window.addEventListener('pageshow', resume, true);
  // Staying after an unrelated unload prompt need not dispatch pageshow. Only
  // genuine interaction with the visible document can reopen the read gate.
  const resumeInteraction = event => {
    if (event.isTrusted === true && document.visibilityState !== 'hidden') {
      // WebKit can label a delayed history.replaceState as user initiated.
      // A fresh pointer or key event belongs to the user and ends recovery.
      forgetTraversal();
      resume();
    }
  };
  window.addEventListener('pointerdown', resumeInteraction, true);
  window.addEventListener('keydown', resumeInteraction, true);
  const documentAddress = window.location.href.split('#')[0];
  let hadFragment = window.location.href.includes('#');
  const onPopState = event => {
    const href = window.location.href;
    if (href.split('#')[0] === documentAddress) {
      const hasFragment = href.includes('#');
      const fragmentNavigation = hasFragment || hadFragment;
      hadFragment = hasFragment;
      // Replacing a native fragment can synchronously dispatch popstate again.
      // The current document already owns its path and query in this case.
      if (fragmentNavigation) return;
    }
    event.stopImmediatePropagation();
    if (state.destination === href) return;
    departing();
    state.destination = href;
    // Stop only a still-parsing document. After DOMContentLoaded the webpack
    // runtime can already await chunks: manually aborting those requests emits
    // ChunkLoadError before the replacement document arrives.
    if (document.readyState === 'loading') window.stop?.();
    window.location.replace(state.destination);
  };
  state.dispose = () => window.removeEventListener('popstate', onPopState, true);
  window.__cspPreHydration = state;
  window.addEventListener('popstate', onPopState, true);
})();`;

// Preserve every executable character and line boundary. Only trusted static
// full-line comments and leading indentation are removed; the parser-time
// guard stays inline, nonce-bound, and identical in behavior.
export const CSP_PREHYDRATION_SCRIPT = CSP_PREHYDRATION_SOURCE.split('\n')
  .map(line => { const code = line.trimStart(); return code.startsWith('//') ? '' : code; })
  .join('\n');
