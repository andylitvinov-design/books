import {K10_NSW_CATALOG} from '../../data/assessments/k10-nsw-four-weeks-v1.mjs'
import assert from 'node:assert/strict'

export const COURSE_COMPLETION_KEYS = Object.freeze([
  'brs', 'bscs-13', 'csi-4', 'ders-16', 'flourishing-scale',
  'psy-flex-6', 'pvq-21', 'swls', 'three-item-loneliness', 'vq-10',
])

export function assertCourseCompletionCatalog(catalog) {
  const active = catalog.filter(item => item.startable)
  const nsw = active.filter(item => item.key===K10_NSW_CATALOG[0].key)
  assert.deepEqual(nsw,K10_NSW_CATALOG)
  const old = active.filter(item => !COURSE_COMPLETION_KEYS.includes(item.key)&&!nsw.includes(item))
  const added = active.filter(item => COURSE_COMPLETION_KEYS.includes(item.key))
  assert.equal(old.length, 161)
  assert.deepEqual(added.map(item => item.key).sort(), COURSE_COMPLETION_KEYS)
  return active.length
}
