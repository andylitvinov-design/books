import type { PublicLocale } from "./public-locales";
export type AcademyGroup = "diagnostics" | "study" | "artifacts" | "myvideo";
export type AcademyChild = "tao-advice" | "free-reading" | "deep-analyses" | "free" | "master" | "pro" | "special" | "egyptian" | "taoist";
export type AcademySectionView = "free-reading" | "deep-analyses" | "egyptian" | "taoist" | "special" | "myvideo";
export type AcademySelection = { group: AcademyGroup; child?: AcademyChild };
export const academyGroups: readonly { id: AcademyGroup; label: string; children: readonly {id: AcademyChild; label: string}[] }[];
export function academyHref(locale: PublicLocale, tab: AcademyChild | "myvideo"): string;
export function resolveAcademySection(raw?: string | string[]): AcademySectionView | undefined;
export function academySelection(program?: string, section?: string): AcademySelection;
