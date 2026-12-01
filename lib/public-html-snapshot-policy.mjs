// Public static document allowlist. Never put account or resume data here.
export const PUBLIC_DOCUMENTS = Object.freeze(['en','ru','es'].flatMap(locale => [
  {locale, page:'my-coach', path:'/'+locale+'/my-coach', marker:'data-my-coach-page'},
  {locale, page:'programs', path:'/'+locale+'/my-coach/programs', marker:'data-my-coach-program-comparison'},
  {locale, page:'services', path:'/'+locale+'/services', marker:'data-support-programs-only'},
]));
export const SNAPSHOT_PREFIX = '/internal-public-html/';
export const SNAPSHOT_SOURCE = 'x-hh-snapshot-source';
export const SNAPSHOT_REWRITE = 'x-hh-snapshot-rewrite';

export function publicDocumentForPath(pathname) {
  return PUBLIC_DOCUMENTS.find(item => item.path === pathname) || null;
}
export function snapshotFileName(item) {
  return item.locale + '-' + item.page + '.json';
}
export function snapshotCandidate({pathname,method,headers,search,enabled}) {
  if (!enabled || !['GET','HEAD'].includes(method) || search) return null;
  const item=publicDocumentForPath(pathname);
  if (!item || !headers || !/\btext\/html\b/i.test(headers.get('accept') || '')) return null;
  // Reject even irrelevant cookies; no authenticated or request-dependent HTML.
  for (const key of ['cookie','authorization','rsc','next-router-state-tree','next-router-prefetch',
    'next-router-segment-prefetch','next-url','x-nextjs-data','next-action','range',SNAPSHOT_SOURCE]) {
    if (headers.has(key)) return null;
  }
  if (/(?:^|,)\s*(?:no-cache|no-store|private|max-age=0)\b/i.test(headers.get('cache-control') || '')) return null;
  if (/no-cache/i.test(headers.get('pragma') || '')) return null;
  return item;
}
