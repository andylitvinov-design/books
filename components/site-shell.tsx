"use client";

import type { ReactNode } from "react";
import type { PublicLocale } from "@/lib/public-locales";
import { PwaRegistration } from "@/components/pwa-registration";
import { MobileBottomNavigation } from "@/components/mobile-bottom-navigation";
import { UnifiedMobileDock } from "@/components/unified-mobile-dock";
import { DocumentPathProvider } from "@/components/document-pathname";
import { SitewideIHelp } from "@/components/sitewide-ihelp";
import { HomePersonalSpaceProvider } from "@/components/home-personal-space";
import { SitewideLeadCaptureDeferred } from "@/components/sitewide-lead-capture-deferred";
import { SitewideAntistressBanner } from "@/components/sitewide-review-ribbon";
import { AnalyticsConsent } from "@/components/analytics-consent";
import { PublicPageTraffic } from "@/components/public-page-traffic";
import { Ga4Analytics } from "@/components/ga4-analytics";
import { NativeLinkHandler } from "@/components/native-link-handler";
import { NativeExternalLinks } from "@/components/native-external-links";
import { CspNavigationBoundary } from "@/components/csp-navigation-boundary";

// One Flight boundary for the existing client-only providers and navigation.
// Preserve their exact order and SSR markup; server page children remain a slot.
// Without this boundary, every mount repeats the shared chunk list in the HTML.
export function SiteShell({ initialPathname, locale: lang, nonce, privateAnalysis, children }: {
  initialPathname: string;
  locale: PublicLocale;
  nonce?: string;
  privateAnalysis: boolean;
  children: ReactNode;
}) {
  return <DocumentPathProvider pathname={initialPathname}><PwaRegistration /><NativeLinkHandler /><NativeExternalLinks /><CspNavigationBoundary />{!privateAnalysis && <Ga4Analytics nonce={nonce} />}<SitewideAntistressBanner initialLocale={lang} /><HomePersonalSpaceProvider locale={lang}>{children}</HomePersonalSpaceProvider>{!privateAnalysis && <><SitewideLeadCaptureDeferred /><AnalyticsConsent /><PublicPageTraffic /></>}<MobileBottomNavigation initialLocale={lang} /><UnifiedMobileDock initialLocale={lang} /><SitewideIHelp /></DocumentPathProvider>;
}
