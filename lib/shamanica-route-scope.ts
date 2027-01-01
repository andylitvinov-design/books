// Shared route classification only; no shelf, photograph or programme data.
export const shamanicServiceIds = ["guidance", "rituals", "remedies", "mysteries"] as const;
export type ShamanicServiceId = (typeof shamanicServiceIds)[number];

export function isShamanicServiceId(value: string): value is ShamanicServiceId {
  return shamanicServiceIds.some(id => id === value);
}

export function isShamanicPracticePage(pathname: string) {
  const match = /^\/(?:ru|en|es)\/shamanica(?:\/([^/]+))?\/?$/.exec(pathname);
  return !!match && (!match[1] || match[1] === "business" || isShamanicServiceId(match[1]));
}
