import { createHash } from "node:crypto";

/** @typedef {{ page: number, paragraphs: string[] }} ManualPage */
/** @typedef {{ language: string, originalPages: number, pages: ManualPage[] }} OriginalManual */
/** @typedef {{ sourceSHA256: string, translation: string }} PinnedParagraph */
/** @typedef {{ status: string, source: string, language: string, originalPages: number, totalParagraphs: number, translatedParagraphs: number, pages: { page: number, paragraphs: PinnedParagraph[] }[] }} PinnedManual */

/**
 * Return a complete Spanish edition only when every source page and paragraph
 * has the exact expected source digest and a nonempty admitted translation.
 * The existing Russian reader is the honest fallback when a source changes.
 * @param {OriginalManual | null | undefined} original
 * @param {PinnedManual | null | undefined} candidate
 * @returns {{ originalPages: number, pages: ManualPage[] } | null}
 */
export function selectSpanishYggdrasilManual(original, candidate) {
  if (candidate?.status !== "COMPLETE_SOURCE_ALIGNED_EDITORIAL"
      || candidate?.source !== "data/academy/yggdrasil-basic-manual-original.ru.json"
      || candidate?.language !== "es" || original?.language !== "ru"
      || original?.originalPages !== 38 || candidate?.originalPages !== 38
      || !Array.isArray(original.pages) || !Array.isArray(candidate.pages)
      || original.pages.length !== 38 || candidate.pages.length !== 38
      || candidate.totalParagraphs !== 362 || candidate.translatedParagraphs !== 362) return null;
  /** @type {ManualPage[]} */
  const pages = [];
  let paragraphs = 0;
  for (let i = 0; i < original.pages.length; i++) {
    const sourcePage = original.pages[i], translatedPage = candidate.pages[i];
    if (sourcePage?.page !== i + 1 || translatedPage?.page !== sourcePage.page
        || !Array.isArray(sourcePage.paragraphs) || !Array.isArray(translatedPage.paragraphs)
        || translatedPage.paragraphs.length !== sourcePage.paragraphs.length) return null;
    /** @type {string[]} */
    const text = [];
    for (let j = 0; j < sourcePage.paragraphs.length; j++) {
      const originalText = sourcePage.paragraphs[j], translated = translatedPage.paragraphs[j];
      if (typeof originalText !== "string" || typeof translated?.translation !== "string"
          || !translated.translation.trim() || translated.translation === originalText || /[А-Яа-яЁё]/u.test(translated.translation)
          || createHash("sha256").update(originalText, "utf8").digest("hex") !== translated.sourceSHA256) return null;
      text.push(translated.translation);
      paragraphs++;
    }
    pages.push({ page: sourcePage.page, paragraphs: text });
  }
  if (paragraphs !== 362) return null;
  return { originalPages: original.originalPages, pages };
}
