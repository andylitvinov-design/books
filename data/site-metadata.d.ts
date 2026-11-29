export function metadataBaseFor(siteUrl?: string): URL;
export const canonicalSiteUrl: string;
export function canonicalPublicOrigin(siteUrl?: string): URL;
export function getHomepageSitemapEntries(baseUrl: string): {
  url: string;
  changeFrequency: "weekly";
  priority: number;
  alternates: { languages: Record<"en" | "ru" | "es" | "x-default", string> };
}[];
