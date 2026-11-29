const homeLocales = new Map([['/en/my-coach', 'en'], ['/ru/my-coach', 'ru'], ['/es/my-coach', 'es']])
const privateOrRouterHeaders = [
  'authorization', 'proxy-authorization', 'rsc', 'next-action', 'next-url',
  'next-router-state-tree', 'next-router-prefetch', 'next-router-segment-prefetch',
  'x-nextjs-data', 'x-middleware-prefetch', 'x-hh-render-public-home', 'range',
  'x-prerender-revalidate', 'x-prerender-revalidate-if-generated',
]

export function publicHomeDocumentLocale({ pathname, method, search, headers }) {
  const locale = homeLocales.get(pathname)
  if (!locale || search || (method !== 'GET' && method !== 'HEAD')) return null
  if (privateOrRouterHeaders.some(name => headers.has(name))) return null
  if (['purpose', 'sec-purpose'].some(name => /prefetch|prerender/i.test(headers.get(name) || ''))) return null
  if (/no-cache|no-store/i.test(headers.get('cache-control') || '') ||
      /no-cache/i.test(headers.get('pragma') || '')) return null

  const accept = (headers.get('accept') || '').trim().toLowerCase()
  if (accept && accept !== '*/*' && !/(?:^|,)\s*text\/html\b/.test(accept)) return null
  if (accept.includes('text/x-component')) return null
  const destination = headers.get('sec-fetch-dest')
  if (destination && destination !== 'document') return null
  const mode = headers.get('sec-fetch-mode')
  if (mode && mode !== 'navigate') return null

  // Locale is fixed by the canonical URL. Every other cookie, including any
  // newly introduced session name, keeps the existing request-specific path.
  const cookie = headers.get('cookie') || ''
  if (cookie && !cookie.split(';').every(part =>
    /^holistic_house_(?:public_locale|ui_locale)=(?:en|ru|es)$/.test(part.trim()))) return null
  return locale
}

// Explicit preferences override the wildcard. Implicit identity remains the
// fallback unless the client forbids it; equal weights prefer smaller bytes.
export function publicHomeEncoding(header) {
  const weights = new Map()
  for (const entry of (header || '').toLowerCase().split(',')) {
    const [rawCoding, ...parameters] = entry.split(';')
    const coding = rawCoding.trim()
    if (!['br', 'gzip', 'identity', '*'].includes(coding)) continue
    const quality = /^q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.exec(parameters.join(';').trim())
    const weight = parameters.length ? Number(quality?.[1] || 0) : 1
    weights.set(coding, Math.min(weights.get(coding) ?? 1, weight))
  }
  let selected = null
  let highest = 0
  for (const coding of ['br', 'gzip', 'identity']) {
    const weight = weights.get(coding) ?? (coding === 'identity' ? 0 : weights.get('*') ?? 0)
    if (weight > highest) { highest = weight; selected = coding }
  }
  if (selected) return selected
  return (weights.get('identity') ?? weights.get('*')) === 0 ? null : 'identity'
}
