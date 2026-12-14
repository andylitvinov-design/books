// Client-side navigation for the private My Course testing phase.
// Course membership/order comes from the authenticated course API, never the
// account-wide battery or a URL containing private selections.
import { getDefinitionById } from '../assessments/definitions.js'
import { buildExplorerEntries } from '../assessments/test-explorer.js'
import { v14LocalizedEntries } from './personality-v14-localized-entry.mjs'

export function courseTestKeys(state, { testingOnly = false } = {}) {
  if (!state?.course || ![2, 3, 4].includes(state.course.stage) ||
      (testingOnly && state.course.stage !== 2)) return []
  return [...new Set((state.course.testKeys || []).filter(key => typeof key === 'string'))]
}

export function coursePendingKeys(state) {
  const chosen = courseTestKeys(state, { testingOnly: true })
  const status = new Map((state?.assessments?.selectedTests || []).map(item => [item.key, item]))
  // Missing server status is NOT proof that a test was completed.
  return chosen.filter(key => !status.get(key)?.completed)
}

export function isCourseTest(state, key) {
  return courseTestKeys(state, { testingOnly: true }).includes(key)
}

export function groupCourseTestRows(rows, state) {
  const keys = courseTestKeys(state)
  const byKey = new Map((rows || []).map(row => [row.key, row]))
  const chosen = new Set(keys)
  return {
    course: keys.map(key => byKey.get(key)).filter(Boolean),
    other: (rows || []).filter(row => !chosen.has(row.key)),
  }
}

export async function startOrResumeCourseTest({ courseState, key, locale = 'en', request }) {
  if (!isCourseTest(courseState, key)) throw new Error('COURSE_TEST_SELECTION_REQUIRED')
  if (typeof request !== 'function') throw new Error('COURSE_UNAVAILABLE')
  const snapshot = await request('bootstrap')
  const ids = [
    ...(snapshot.activeTestPlan?.definitionIds || []),
    ...(snapshot.latestTestPlan?.definitionIds || []),
  ]
  // Preserve an already-started exact form. A new attempt is not obliged
  // to inherit the wrong language from the account-wide historical plan.
  const matching = ids.flatMap(id=>{
    try {
      const candidate=getDefinitionById(id)
      return candidate.key===key?[candidate]:[]
    } catch { return [] } // Older catalog entries are still allowed to exist.
  })
  const planned = matching.find(candidate=>candidate.instrumentLocale===locale)
    ||matching[0]||null
  const activeFor = definition => definition && (snapshot.runs || []).find(run =>
    run.definitionId === definition.id && ['draft', 'in_progress'].includes(run.status))
  const activePlanned = activeFor(planned)
  if (activePlanned) return activePlanned

  // The account catalog uses real published registration evidence when
  // available. Keep the existing exact V14 localization gate for older
  // source versions, rather than treating a translated title as a form.
  const options = { locale, audience: 'account', localizedAssessmentIds: snapshot.localizedAssessmentIds }
  const entries = buildExplorerEntries(options)
  const localized = locale === 'ru'
    ? v14LocalizedEntries(buildExplorerEntries({...options,locale:'en'}),entries,locale,snapshot.localizedAssessmentIds)
    : entries
  const available = localized.find(item => item.key === key && item.selectable)?.definition || null
  // Select only a current, same-version, exact-language form; never replace
  // a historical instrument version or modify the independent saved plan.
  const preferred = ['ru','en'].includes(locale) && available?.instrumentLocale === locale &&
    (!planned || planned.version === available.version) ? available : null
  const definition = preferred || planned || available
  if (!definition) throw new Error('COURSE_TEST_UNAVAILABLE')
  const existing = activeFor(definition)
  if (existing) return existing
  return request('runs', {
    definitionKey: definition.key,
    definitionVersion: definition.version,
    instrumentLocale: definition.instrumentLocale,
    operationId: crypto.randomUUID(),
  })
}


/** Day-14 retest: refresh the authenticated cycle at click time. A query
 * parameter alone never grants access to another person's course battery.
 * New runs remain ordinary owner-scoped My Tests results, not a parallel DB.
 */
export async function startOrResumeCourseFinalRetest({ key, locale = 'en', accountId, courseId, cycleId, isCurrent, request }) {
  if (typeof request !== 'function' || typeof key !== 'string' || !accountId || !courseId || !cycleId ||
      typeof isCurrent !== 'function') throw new Error('COURSE_SELECTION_REQUIRED')
  const check = () => { if (!isCurrent()) throw new Error('COURSE_SELECTION_CHANGED') }
  const scopedRequest = async (path, body) => {
    check()
    const value = await request(path, body, undefined, { accountId })
    check()
    return value
  }
  const today = await scopedRequest('course/today?locale=' + encodeURIComponent(locale) + '&courseId=' + encodeURIComponent(courseId))
  check()
  if (today?.courseId !== courseId || today?.cycle?.id !== cycleId || today.readOnly) throw new Error('COURSE_SELECTION_CHANGED')
  const item = today?.finalRetest?.tests?.find(row => row.key === key)
  if (!today?.finalRetest?.ready || !item?.canRepeat) throw new Error('COURSE_RETEST_NOT_AVAILABLE')
  // Keep the original instrument language and scoring version for comparison.
  const entry = buildExplorerEntries({ locale:item.instrumentLocale || locale, audience: 'account' })
    .find(row => row.key === key && row.selectable && row.definitionVersion === item.definitionVersion &&
      row.definition?.instrumentLocale === item.instrumentLocale)
  if (!entry?.definition) throw new Error('COURSE_TEST_UNAVAILABLE')
  const definition = entry.definition
  const snapshot = await scopedRequest('bootstrap')
  check()
  if (snapshot?.account?.id !== accountId) throw new Error('ACCOUNT_CHANGED')
  const existing = (snapshot.runs || []).find(run => run.definitionId === definition.id &&
    ['draft', 'in_progress'].includes(run.status))
  if (existing) return existing
  check()
  const run = await scopedRequest('runs', {
    definitionKey: definition.key, definitionVersion: definition.version,
    instrumentLocale: definition.instrumentLocale, operationId: crypto.randomUUID(),
  })
  check()
  if (!run?.id) throw new Error('COURSE_TEST_UNAVAILABLE')
  return run
}


/** Optional post-week-seven check. This is an ordinary private My Tests run,
 * never a hidden partial Weekly Pulse and never launched from a lesson slide.
 * A fresh owner-scoped daily read must authorize the specific cycle/checkpoint.
 */
export async function startOrResumeCourseWeeklyCheckpoint({ locale = 'en', accountId, courseId, cycleId, isCurrent, request }) {
  if (typeof request !== 'function' || !accountId || !courseId || !cycleId ||
      typeof isCurrent !== 'function') throw new Error('COURSE_SELECTION_REQUIRED')
  const check = () => { if (!isCurrent()) throw new Error('COURSE_SELECTION_CHANGED') }
  const scopedRequest = async (path, body) => {
    check()
    const value = await request(path, body, undefined, { accountId })
    check()
    return value
  }
  const today = await scopedRequest('course/today?locale=' + encodeURIComponent(locale) + '&courseId=' + encodeURIComponent(courseId))
  check()
  if (today?.courseId !== courseId || today?.cycle?.id !== cycleId || today.readOnly) throw new Error('COURSE_SELECTION_CHANGED')
  const item = today?.weeklyCheckpoint
  if (!item?.available || !item.canStart || item.key !== 'hh-weekly-pulse') throw new Error('COURSE_WEEKLY_CHECKPOINT_NOT_DUE')
  const key = item.key
  // Keep the original instrument language and scoring version for comparison.
  const entry = buildExplorerEntries({ locale:item.instrumentLocale || locale, audience: 'account' })
    .find(row => row.key === key && row.selectable && row.definitionVersion === item.definitionVersion &&
      row.definition?.instrumentLocale === item.instrumentLocale)
  if (!entry?.definition) throw new Error('COURSE_TEST_UNAVAILABLE')
  const definition = entry.definition
  const snapshot = await scopedRequest('bootstrap')
  check()
  if (snapshot?.account?.id !== accountId) throw new Error('ACCOUNT_CHANGED')
  const existing = (snapshot.runs || []).find(run => run.definitionId === definition.id &&
    ['draft', 'in_progress'].includes(run.status))
  if (existing) return existing
  check()
  const run = await scopedRequest('runs', {
    definitionKey: definition.key, definitionVersion: definition.version,
    instrumentLocale: definition.instrumentLocale, operationId: crypto.randomUUID(),
  })
  check()
  if (!run?.id) throw new Error('COURSE_TEST_UNAVAILABLE')
  return run
}

