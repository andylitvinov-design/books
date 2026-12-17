import type { Metadata } from "next";
import { headers } from "next/headers";
import { metadataBaseFor } from "@/data/site-metadata";
import { SiteShell } from "@/components/site-shell";
import { CSP_PREHYDRATION_SCRIPT } from "@/lib/csp-prehydration";
import "./globals.css";
import "./holistic-light-tokens.css";
import "./holistic-house-home.css";
import "./site-videos.css";
import "./unified-mobile-dock.css";
import "./reader-shared.css";
import "./ia-v2.css";
import "./sitewide-capture.css";
import "./public-wide-layout.css";

export const metadata: Metadata = {
  metadataBase: metadataBaseFor(),
  title: "Holistic House",
  // The main site installs as Holistic House, not the separate PsiAlchemy library.
  manifest: "/holistic-house-app.webmanifest",
  applicationName: "Holistic House",
  appleWebApp: { capable: true, title: "Holistic House", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/holistic-house-teal.svg", apple: "/holistic-house-icon/180" },
  description: "Holistic House offers free self-checks, educational resources and optional personal sessions with Andrey Litvinov in Toronto and online.",
  verification: { other: { "google-site-verification": "RsXfHdZ-u_AgKVoRSNIv_PKPcGjoDoqBBK3HZLaOzjc" } },
  openGraph: { type: "website", siteName: "Holistic House", images: [{ url: "/images/holistic-house/portrait-static/andy-828-3dcbabded1e9.webp", alt: "Andrey Litvinov — Holistic House" }] },
  twitter: { card: "summary_large_image", images: ["/images/holistic-house/portrait-static/andy-828-3dcbabded1e9.webp"] },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Set by middleware from the URL, not from an untrusted incoming header.
  const initialPathname = (await headers()).get("x-hh-document-pathname") || "/";
  const pageLocale = (await headers()).get("x-public-page-locale");
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const cspClass = (await headers()).get("x-csp-class") ?? "restricted";
  const privateAnalysis = (await headers()).get("x-hh-express-analysis") === "1";
  const standaloneCommander = (await headers()).get("x-standalone-commander") === "1";
  const lang = pageLocale === "es" || pageLocale === "en" ? pageLocale : "ru";
  const publicOrigin = metadataBaseFor().toString().replace(/\/$/, "");
  // No invented business address, regulated practitioner credentials, or review ratings.
  const websiteSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite", "@id": publicOrigin + "/#website",
        name: "Holistic House", url: publicOrigin + "/",
        inLanguage: ["en", "ru", "es"],
      },
      {
        "@type": "Organization", "@id": publicOrigin + "/#organization",
        name: "Holistic House", url: publicOrigin + "/",
        logo: publicOrigin + "/holistic-house-app.svg",
        areaServed: { "@type": "City", name: "Toronto" },
      },
      {
        "@type": "Person", "@id": publicOrigin + "/#andrey-litvinov",
        name: "Andrey Litvinov", url: publicOrigin + "/en/about",
        worksFor: { "@id": publicOrigin + "/#organization" },
        knowsAbout: ["Systemic constellations", "Guided imagery", "Personal development"],
        areaServed: { "@type": "City", name: "Toronto" },
      },
    ],
  };
  return (
    <html lang={lang}>
      <head>
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: CSP_PREHYDRATION_SCRIPT }} />
        {/* Browsers hide the nonce content attribute before hydration while
            preserving script.nonce. Keep the CSP nonce and JSON-LD unchanged. */}
        <script nonce={nonce} suppressHydrationWarning type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }} />
      </head>
      <body className="font-sans" data-csp-class={cspClass}>{standaloneCommander ? children : <SiteShell initialPathname={initialPathname} locale={lang} nonce={nonce} privateAnalysis={privateAnalysis}>{children}</SiteShell>}</body>
    </html>
  );
}

