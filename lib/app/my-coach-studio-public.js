import 'server-only'
import {getAppConfig} from './config.js'
import {transaction} from './database.js'
import {getCoachPersona} from '../coaching/persona-registry-public.mjs'
import {COACH_MODULE_CONTENT_REGISTRY} from '../coaching/coach-module-admission.mjs'
import {projectCoachStudioCard} from '../coaching/coach-studio-public-card.mjs'
import {COACH_MODULE_LOCALES} from '../coaching/coach-modules/passport-contract.mjs'
import {COACH_STUDIO_ID, COACH_STUDIO_SLUG} from '../coaching/coach-studio-draft.mjs'

export function coachStudioCardsApproved() {
  return process.env.HH_MY_COACH_STUDIO_CARDS_APPROVED === 'true'
}

function sourceOwnsCoach(slug) {
  return Boolean(getCoachPersona(slug) || COACH_MODULE_CONTENT_REGISTRY.ids.includes(slug))
}

export async function listCoachStudioCards(locale) {
  if (!coachStudioCardsApproved() || !COACH_MODULE_LOCALES.includes(locale)) return []
  return transaction(getAppConfig(), null, async db => {
    const {rows} = await db.query(`select slug, name, role, description, approach, suitable, opening, quote, alt, media_version
      from app_private.my_coach_studio_public_cards order by slug limit 100`)
    return rows.filter(row => !sourceOwnsCoach(row.slug)).map(row => projectCoachStudioCard(row, locale))
  }, {server: true})
}

export async function readCoachStudioPublicCard(slug, locale) {
  if (!coachStudioCardsApproved() || typeof slug !== 'string' || !COACH_STUDIO_SLUG.test(slug) ||
    !COACH_MODULE_LOCALES.includes(locale) || sourceOwnsCoach(slug)) return null
  return transaction(getAppConfig(), null, async db => {
    const {rows} = await db.query(`select slug, name, role, description, approach, suitable, opening, quote, alt, media_version
      from app_private.my_coach_studio_public_cards where slug=$1`, [slug])
    return rows.length === 1 ? projectCoachStudioCard(rows[0], locale) : null
  }, {server: true})
}

export async function readCoachStudioCardPhoto(slug, version, variant) {
  if (!coachStudioCardsApproved() || !COACH_STUDIO_SLUG.test(slug) || sourceOwnsCoach(slug) ||
    !COACH_STUDIO_ID.test(version) || !['card', 'portrait'].includes(variant)) return null

  return transaction(getAppConfig(), null, async db => {
    const result = await db.query(`select variants -> $3::text as image
      from app_private.my_coach_studio_public_cards where slug=$1 and media_version=$2`, [slug, version, variant])
    const image = result.rows[0]?.image
    return image ? {object_key: image.objectKey, bytes: image.bytes, mime: 'image/webp'} : null
  }, {server: true})
}
