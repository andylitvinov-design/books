import type { PublicLocale } from './public-locales';
export function resolveHomeEntry(params?: Record<string,string|string[]|undefined>): {locale: PublicLocale;redirectTo: string};
export function fastAnonymousHomeEntry(input: {pathname: string; method: string; headers: Headers; searchParams: URLSearchParams}): string | null;
