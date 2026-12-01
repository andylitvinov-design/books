import type { PublicLocale } from "@/lib/public-locales";

export type ReikiProgramId = "free" | "master" | "pro";
export type ReikiSectionId = "ai-advice" | "readings" | "rituals" | "artifacts";

export function reikiProgramHref(locale: PublicLocale, program: ReikiProgramId) {
  return "/" + locale + "/academy/principles-of-energywork" + (program === "free" ? "" : "?program=" + program);
}

export function reikiSectionHref(locale: PublicLocale, program: ReikiProgramId, section: ReikiSectionId) {
  return reikiProgramHref(locale, program) + (program === "free" ? "?" : "&") + "section=" + section;
}
