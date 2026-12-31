"use client";

import { isExpressAnalysisDocument } from "@/lib/coaching/express-analysis-document.mjs";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { isNativePsiAlchemy } from "@/lib/native/client";
import { coachVideoPilotPath, configuredCoachVideoOrigin } from "@/lib/coaching/coach-video-sources.mjs";
import { carmenDiariesProfilePath } from "@/lib/coaching/carmen-diaries-media.mjs";

import { coachPracticeVideoPath } from "@/lib/coaching/coach-practice-videos.mjs";

declare global {
  interface Window {
    __hhOwnsHistoryEntry?: () => boolean;
    __cspPreHydration?: { destination: string | null; dispose: () => void };
  }
}

function privatePath(pathname: string) {
  const decoded = (() => { try { return decodeURIComponent(pathname) } catch { return pathname } })().replace(/\/+/g, '/')
  return /^\/(en|ru|es)\/client(?:\/|$)/.test(decoded)
    || /^\/(ru|en)\/report(?:\/|$)/.test(decoded)
    || /^\/(ru|en)\/prescriptions\//.test(decoded)
    || /^\/(ru|en|es)\/app(?:\/|$)/.test(decoded)
    || /^\/api\/app(?:\/|$)/.test(decoded)
    || decoded.startsWith('/api/client')
    || decoded.startsWith('/api/prescriptions/')
    || decoded.startsWith('/api/prescription-access')
    || decoded.startsWith('/api/admin/')
    || /^\/admin(?:\/|$)/.test(decoded)
    || decoded.startsWith('/document-preview/')
}

function cspClassForPath(pathname: string, search = "") {
  // Must match middleware.ts. Otherwise the uploader continuously replaces its
  // own URL after hydration, making iPhone scrolling and taps impossible.
  if (pathname === "/admin/youtube-upload") return "youtube-uploader";
  if (/^\/(en|ru|es)\/app\/practice\/?$/.test(pathname)) return "practitioner-youtube";
  if (pathname === "/admin/videos") return "video-manager";
  if (privatePath(pathname) || isExpressAnalysisDocument(pathname, new URLSearchParams(search))) return "private";
  if (/^\/(en|ru|es)\/academy\/reiki\/tantra-reiki(?:\/|$)/.test(pathname)) return "tantra-media";
  if (pathname.startsWith("/api/")) return "restricted";
  if (carmenDiariesProfilePath(pathname)) return "carmen-diaries-media";
  // Match middleware without private provider flags, including ES -> RU/EN.
  const coachSessionLocale = /^\/(en|ru|es)\/coaching\/sessions\/?$/.exec(pathname)?.[1];
  if (coachSessionLocale) return `coach-session-${coachSessionLocale}`;
  const usesCoachR2 = coachVideoPilotPath(pathname) && configuredCoachVideoOrigin();
  if (coachPracticeVideoPath(pathname)) return usesCoachR2 ? "coach-practice-r2" : "coach-practice-media";
  if (usesCoachR2) return "public-coach-r2";
  return "public-video";
}

/**
 * Next client navigation keeps the CSP of the document that was first loaded.
 * Reload when navigation crosses a CSP class, so a public iframe never
 * inherits a restrictive document policy and a private document never inherits
 * a public embed policy. Foreign-document history entries also need a fresh
 * router instead of replaying a tree from an earlier document.
 */
export function CspNavigationBoundary() {
  const pathname = usePathname();
  const documentClass = useRef<string | undefined>(undefined);
  const interruptedRouterNavigation = useRef(false);
  const pushedDocument = useRef<string | null>(null);

  useEffect(() => {
    documentClass.current ??= document.body.dataset.cspClass;
    const crossesPolicy = (url: URL) => url.origin === window.location.origin
      && documentClass.current && documentClass.current !== cspClassForPath(url.pathname, url.search);
    const onClick = (event: MouseEvent) => {
      // Native links keep their existing private-link and external-browser policy.
      if (isNativePsiAlchemy() || event.defaultPrevented || event.button !== 0
        || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!anchor || anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return;
      const url = new URL(anchor.href, window.location.href);
      if (!crossesPolicy(url)) return;
      // Capture before Next's link handler commits a page under the old policy.
      event.preventDefault();
      window.location.assign(url.href);
    };
    const ownsCurrentEntry = window.__hhOwnsHistoryEntry;
    const onPopState = (event?: Event) => {
      const url = new URL(window.location.href);
      const restoresInterruptedRouter = event?.type === "pageshow"
        && (event as PageTransitionEvent).persisted && interruptedRouterNavigation.current;
      // Next restores its history tree on persisted pageshow as well as popstate.
      const restoresForeignRouter = (event?.type === "popstate"
        || (event?.type === "pageshow" && (event as PageTransitionEvent).persisted))
        && ownsCurrentEntry?.() === false;
      if (!crossesPolicy(url) && !restoresInterruptedRouter && !restoresForeignRouter) return;
      // Reload foreign-document history trees even when the CSP class matches.
      // Prevent Next from replaying the stale canonical URL while this document
      // is being replaced. Capture runs before the router's history listeners.
      event?.stopImmediatePropagation();
      interruptedRouterNavigation.current = true;
      window.location.replace(url.href);
    };
    // pushState changes the URL before React commits a new pathname. On a
    // busy page the outgoing router can still be rendering the old document.
    // Act on the committed native entry, without wrapping history or waiting
    // for the route bundle. Leave traversal and BFCache to the handlers above.
    const navigation = (window as Window & { navigation?: EventTarget }).navigation;
    let active = true;
    const onEntryChange = (event: Event) => {
      pushedDocument.current = null;
      if ((event as Event & { navigationType?: string }).navigationType !== "push") return;
      const url = new URL(window.location.href);
      if (!crossesPolicy(url)) return;
      void Promise.resolve().then(() => {
        if (!active || window.location.href !== url.href || interruptedRouterNavigation.current) return;
        interruptedRouterNavigation.current = true;
        pushedDocument.current = url.href;
        window.location.replace(url.href);
      });
    };
    navigation?.addEventListener("currententrychange", onEntryChange);
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState, true);
    window.addEventListener("pageshow", onPopState, true);
    // Take over only after listeners exist. The parser-time guard preserves a
    // Back/Forward destination if Next hydration replays its old canonical URL.
    const earlyNavigation = window.__cspPreHydration;
    earlyNavigation?.dispose();
    delete window.__cspPreHydration;
    if (earlyNavigation?.destination) {
      interruptedRouterNavigation.current = true;
      window.location.replace(earlyNavigation.destination);
    } else {
      onPopState();
    }
    return () => {
      active = false;
      navigation?.removeEventListener("currententrychange", onEntryChange);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState, true);
      window.removeEventListener("pageshow", onPopState, true);
    };
  }, []);

  useEffect(() => {
    documentClass.current ??= document.body.dataset.cspClass;
    if (documentClass.current && documentClass.current !== cspClassForPath(window.location.pathname, window.location.search)) {
      if (pushedDocument.current === window.location.href) return;
      // Programmatic router/history navigation also needs a fresh document.
      // Replace preserves the history entry and pins the destination before
      // Next can replay an old canonical URL. On bfcache restore, discard the
      // interrupted router state even when the original document policy fits.
      interruptedRouterNavigation.current = true;
      window.location.replace(window.location.href);
    }
  }, [pathname]);

  return null;
}


