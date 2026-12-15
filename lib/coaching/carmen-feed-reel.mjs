const MEDIA_ROOT = '/images/holistic-house/my-coach-motion/carmen-na-vysote-'

const REELS = Object.freeze({
  ru: Object.freeze({
    locale: 'ru',
    title: 'На высоте',
    src: MEDIA_ROOT + 'ru-ba3c10c9-v1.mp4',
  }),
  en: Object.freeze({
    locale: 'en',
    title: 'Measure Up',
    src: MEDIA_ROOT + 'en-0e417a60-v1.mp4',
  }),
})

export function carmenFeedReel({ locale, coachId, portraitFeed, practiceMode, feedEmpty }) {
  if (!portraitFeed || practiceMode || feedEmpty || coachId !== 'carmen') return null
  return typeof locale === 'string' && Object.hasOwn(REELS, locale) ? REELS[locale] : null
}
