import {COACH_MODULE_LOCALES} from './coach-modules/passport-contract.mjs'

export function projectCoachStudioCard(row, locale) {
  if (!COACH_MODULE_LOCALES.includes(locale)) return null
  const src = '/api/public/my-coach/studio/' + row.slug + '/' + row.media_version + '/'
  return {
    id: row.slug,
    studio: true,
    name: row.name[locale],
    role: row.role[locale],
    description: row.description[locale],
    approach: row.approach[locale],
    suitable: row.suitable[locale],
    greeting: row.opening[locale],
    quote: row.quote[locale],
    alt: row.alt[locale],
    symbol: '✦',
    topic: null,
    related: [],
    portrait: src + 'portrait',
    directoryPortrait: src + 'card',
  }
}
