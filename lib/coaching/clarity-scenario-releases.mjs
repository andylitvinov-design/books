// The release is separate from the session's evidence/review schema. A copy-only
// change needs a new dialogue release even if every protocol field stays the same.
import {ACTIVE_CLARITY_DIALOGUE_RELEASE} from './clarity-scenario-releases/active.mjs'
import catalogue from './clarity-scenario-releases/catalog.mjs'

export {ACTIVE_CLARITY_DIALOGUE_RELEASE}
export const CLARITY_DIALOGUE_RELEASE_IDS = Object.freeze(Object.keys(catalogue))

export function resolveClarityDialogueRelease(courseSessionId, releaseId = ACTIVE_CLARITY_DIALOGUE_RELEASE) {
  if (typeof releaseId !== 'string' || !Object.hasOwn(catalogue, releaseId)) return null
  const release = catalogue[releaseId]
  if (typeof courseSessionId !== 'string' || !Object.hasOwn(release.sessions, courseSessionId)) return null
  const {sessions, ...metadata} = release
  const {scenarioVersion, reviewVersion} = sessions[courseSessionId]
  return Object.freeze({id: releaseId, ...metadata, scenarioVersion, reviewVersion})
}

// Earlier drafts sometimes carry only the session's field-schema version.
// This resolves their editorial body; an identical body can have several openings.
function findReleaseByVersion(courseSessionId, version, key) {
  if (typeof version !== 'string' || !version) return null
  for (const releaseId of CLARITY_DIALOGUE_RELEASE_IDS) {
    const release = resolveClarityDialogueRelease(courseSessionId, releaseId)
    if (release && release[key] === version) return release
  }
  return null
}

export function clarityReleaseForScenarioVersion(courseSessionId, scenarioVersion) {
  return findReleaseByVersion(courseSessionId, scenarioVersion, 'scenarioVersion')
}

export function clarityReleaseForReviewVersion(courseSessionId, reviewVersion) {
  const version = typeof reviewVersion === 'string' && reviewVersion.endsWith('-transcript')
    ? reviewVersion.slice(0, -'-transcript'.length) : reviewVersion
  return findReleaseByVersion(courseSessionId, version, 'reviewVersion')
}

export function isClarityTranscriptReview(courseSessionId, version) {
  const release = clarityReleaseForReviewVersion(courseSessionId, version)
  return Boolean(release && version === release.reviewVersion + '-transcript')
}
