// A page can hydrate before the shared dialog. Track each mounted listener so
// an old route or an unmounting React root cannot enable the wrong trigger.
const mounted = new Set();
const subscribers = new Set();

function notify() {
  for (const subscriber of subscribers) subscriber();
}

export function registerInlineHelp(pathname) {
  const listener = {pathname: pathname.replace(/\/$/, "")};
  mounted.add(listener);
  notify();
  return () => {
    if (mounted.delete(listener)) notify();
  };
}

export function inlineHelpReady(pathname) {
  for (const listener of mounted) {
    if (listener.pathname === pathname) return true;
  }
  return false;
}

export function subscribeInlineHelp(subscriber) {
  subscribers.add(subscriber);
  return () => { subscribers.delete(subscriber); };
}
