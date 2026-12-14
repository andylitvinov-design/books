import registry from "@/data/public-card-artwork-urls.json";

// Public, reviewed marketing/course/book illustrations only.
// Private user or client media must never be introduced into this registry.
type ResponsiveCourseArtwork = { originalWidth: number; variants: { width: number; url: string }[] };
const images = registry.images as Record<string, { thumb: string; feature: string; responsive?: ResponsiveCourseArtwork }>;
const books = registry.books as Record<string, string>;

export function cardArtworkUrl(source: string, size: "thumb" | "feature" = "thumb"): string {
  return images[source]?.[size] ?? source;
}

// The course card is at most 170 CSS px tall; 300px covers the full
// landscape image before object-fit: cover, even in its narrow portrait slot.
// Preserve the original source as the highest-resolution candidate.
export function courseCardArtworkSrcSet(source: string): string | undefined {
  const responsive = images[source]?.responsive;
  if (!responsive) return undefined;
  return [...responsive.variants.map(({width,url}) => `${url} ${width}w`), `${source} ${responsive.originalWidth}w`].join(', ');
}

export function hasCardArtwork(source: string): boolean {
  return Object.prototype.hasOwnProperty.call(images, source);
}

export function bookCoverArtworkUrl(id: string, fallback: string): string {
  return books[id] ?? fallback;
}

export function hasBookCoverArtwork(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(books, id);
}
