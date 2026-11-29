// Versioned with the migration so metadata and generated PDFs use one origin.
// This branch is Preview-only until hostname ownership and cutover are approved.
export const canonicalSiteUrl = 'https://holistichouse.vercel.app'
const fallbackSiteUrl = canonicalSiteUrl

export function canonicalPublicOrigin(value = canonicalSiteUrl) {
  try {
    const origin = new URL(value || fallbackSiteUrl)
    if (origin.protocol !== 'https:' || origin.pathname !== '/' || origin.search || origin.hash || origin.username || origin.password || origin.port) throw new Error('Invalid canonical origin')
    return origin
  } catch {
    return new URL(fallbackSiteUrl)
  }
}

export function metadataBaseFor(siteUrl = canonicalSiteUrl) {
  return canonicalPublicOrigin(siteUrl)
}

export function getHomepageSitemapEntries(baseUrl) {
  const locales = ['en', 'ru', 'es']
  const languages = Object.fromEntries(locales.map(locale => [locale, new URL('/' + locale + '/my-coach', baseUrl).href]))
  languages['x-default'] = languages.en
  return locales.map(locale => ({
    url: languages[locale], changeFrequency: 'weekly', priority: locale === 'es' ? 0.8 : 1,
    alternates: { languages },
  }))
}
