export declare function formatHeaderCredits(amount: number | null | undefined): string
export declare function headerCreditPercentage(amount: number | null | undefined, capacity: number): number | null
export declare function watchHeaderCreditVisibility(
  browser: Window,
  details: HTMLDetailsElement | null,
  compactOnMobile: boolean,
  refresh: () => void,
  hide: () => void,
): () => void
