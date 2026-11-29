import { publicHomeDocumentLocale } from '../../../lib/public-home-document-request.mjs'

// Route responses preserve relative Location headers. The Next middleware
// adapter normalizes loopback hosts in redirects, breaking same-origin RSC.
export const dynamic = 'force-dynamic'

export async function GET(request, { params }) {
  const { locale } = await params
  if (!['en', 'ru', 'es'].includes(locale) || request.headers.get('x-hh-home-entry-locale') !== locale) {
    return new Response(null, { status: 404, headers: { 'Cache-Control': 'private, no-store' } })
  }
  const url = new URL(request.url)
  const cacheable = publicHomeDocumentLocale({
    pathname: `/${locale}/my-coach`, search: url.search, method: request.method, headers: request.headers,
  })
  const query = url.searchParams
  query.delete('lang')
  const suffix = query.toString()
  const location = '/' + locale + '/my-coach' + (suffix ? '?' + suffix : '')
  return new Response(null, {
    status: 308,
    headers: {
      Location: location,
      'Cache-Control': 'private, no-store',
      ...(cacheable ? { 'Vercel-CDN-Cache-Control': 'public, max-age=3600' } : {}),
    },
  })
}

export const HEAD = GET
