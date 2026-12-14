/* Native fragment anchors on Shamanica must not race history scroll restoration.
 * This gate never mutates URL, history, scroll, CSP or other page controls. */
export function createShamanicFragmentReadiness(getWindow = () => typeof window === 'undefined' ? null : window) {
  let restoredDocument = null;
  const restoring = w => w.performance?.getEntriesByType?.('navigation')?.[0]?.type === 'back_forward';
  const ready = () => {
    const w = getWindow();
    return !!w && (!restoring(w) || restoredDocument === w.document);
  };
  const subscribe = notify => {
    const w = getWindow();
    if (!w || ready()) return () => {};
    let frame = 0;
    let active = true;
    const afterRestore = () => {
      w.cancelAnimationFrame(frame);
      // Let the browser finish pageshow and native scroll restoration first.
      frame = w.requestAnimationFrame(() => {
        frame = w.requestAnimationFrame(() => {
          if (!active) return;
          restoredDocument = w.document;
          notify();
        });
      });
    };
    w.addEventListener('pageshow', afterRestore);
    // Hydration can finish after pageshow. The same post-paint fence then
    // releases the anchors without waiting for an event that already passed.
    if (w.document.readyState === 'complete') afterRestore();
    return () => {
      active = false;
      w.removeEventListener('pageshow', afterRestore);
      w.cancelAnimationFrame(frame);
    };
  };
  return {ready,subscribe};
}
