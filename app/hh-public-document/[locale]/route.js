import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { publicHomeDocumentLocale } from '../../../lib/public-home-document-request.mjs'

export const runtime = 'nodejs'
// Only the verified anonymous build snapshot is CDN-cacheable. The dynamic
// route still fails closed when the build artifact or request contract is invalid.
export const dynamic = 'force-dynamic'
export const revalidate = 0

export function generateStaticParams() { return [] }

const locales = new Set(['en', 'ru', 'es'])
const privateHeaders = { 'Cache-Control': 'private, no-store' }

function fullHome(locale) {
  return new Response('Continue to the full My Coach page.', { status: 307, headers: {
    ...privateHeaders, Location: `/${locale}/my-coach?full=1`,
  } })
}

export async function GET(request, { params }) {
  const { locale: key } = await params
  const full = key.endsWith('-full')
  const gzip = key.endsWith('-gzip')
  const suffix = full ? '-full' : gzip ? '-gzip' : ''
  const prefix = 'my-coach-'
  if (!key.startsWith(prefix)) return new Response(null, { status: 404, headers: privateHeaders })
  const locale = key.slice(prefix.length, suffix ? -suffix.length : undefined)
  if (full && locales.has(locale)) return fullHome(locale)
  if (!locales.has(locale)) return new Response(null, { status: 404, headers: privateHeaders })
  // Defense in depth after middleware selects a separate representation route.
  // Auth, session cookies, RSC, query variants and caller-supplied encodings
  // must not be admitted to the shared public document.
  const canonical = '/' + locale + '/my-coach'
  if (!request || request.headers.get('x-hh-public-home-encoding') !== (gzip ? 'gzip' : 'identity') ||
      publicHomeDocumentLocale({ pathname: canonical, method: request.method,
        search: new URL(request.url).search, headers: request.headers }) !== locale) {
    return fullHome(locale)
  }
  const expected = process.env.HH_COMPILED_PUBLIC_HOME_BUILD_ID
  if (expected) {
    try {
      const path = join(process.cwd(), '.home-documents', `my-coach-${locale}.json`)
      const snapshot = JSON.parse(await readFile(path, 'utf8'))
      if (snapshot.buildId === expected && typeof snapshot.html === 'string' &&
          snapshot.html.startsWith('<!DOCTYPE html>') && typeof snapshot.policy === 'string' &&
          snapshot.policy.includes("'strict-dynamic'") && snapshot.policy.includes("'sha256-")) {
        const portrait = typeof snapshot.portrait === 'string' &&
          /^\/images\/holistic-house\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9._-]+\.(?:webp|avif|png|jpg)$/.test(snapshot.portrait)
          ? snapshot.portrait : null
        const compressed = gzip && typeof snapshot.gzip === 'string' && snapshot.gzip.length > 0
        if (gzip && !compressed) return fullHome(locale)
        const body = compressed ? Buffer.from(snapshot.gzip, 'base64') : snapshot.html
        return new Response(body, { headers: {
          ...(compressed ? { 'Content-Encoding': 'gzip' } : {}),
          ...(portrait ? { Link: `<${portrait}>; rel=preload; as="image"; fetchpriority="high"` } : {}),
          'Content-Type': 'text/html; charset=utf-8',
          'Permissions-Policy': 'camera=(), microphone=(self), geolocation=()',
          'Content-Security-Policy': snapshot.policy,
          // Routing runs before the Vercel cache. The internal guest encoding
          // is set only by middleware and removed on every excluded request.
          // Cache only this build-bound public HTML at Vercel's edge; downstream
          // shared caches must not cache the canonical URL.
          'Cache-Control': 'public, max-age=0, must-revalidate',
          'CDN-Cache-Control': 'private, no-store',
          'Vercel-CDN-Cache-Control': 'public, max-age=3600',
          'Vary': 'Accept, Accept-Encoding, X-HH-Public-Home-Encoding, RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch, Next-Url',
        } })
      }
    } catch {
      // An unavailable or incomplete build artifact must never replace SSR.
    }
  }
  return fullHome(locale)
}
