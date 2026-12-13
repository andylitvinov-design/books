import { V16_RU_EDITIONS } from './v16-ru-edition-release.mjs'

// The existing translated editions may join V14 only through its signed-in lessons.
const definitionIds = {
  brcs: 'd1ca04ed-56f1-8ad1-aa0a-9bf23d481c47',
  'cbi-personal': 'bae35038-a0ad-874b-8c5a-137beeda1829',
  'cdc-healthy-days-symptoms': '73cfcc3d-3c94-8ef6-a2b3-63c99ae470f8',
  'gse-10': 'b6d07db1-5eb0-8008-b0f8-9996aa3e1e15',
  'cdc-hrqol-4': 'ff10d904-3861-8034-b981-4e9472fffdb0',
}
export const V14_REUSED_RU_EDITIONS = Object.freeze(Object.fromEntries(Object.entries(definitionIds).map(([key, id]) => {
  const edition = V16_RU_EDITIONS.find(candidate => candidate.key === key && candidate.pin.id === id)
  if (!edition || !['registered','review-candidate'].includes(edition.stage) || edition.pin.locale !== 'ru') {
    throw new Error('V14_RUSSIAN_EDITION_UNAVAILABLE: ' + key)
  }
  return [key, edition]
})))
export const V14_REUSED_RU_IDS = Object.freeze(Object.values(V14_REUSED_RU_EDITIONS).map(edition => edition.pin.id))
