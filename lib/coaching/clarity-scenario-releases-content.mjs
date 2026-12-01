import {resolveClarityDialogueRelease} from './clarity-scenario-releases.mjs'
import bodies from './clarity-scenario-releases/bodies.mjs'

function content(courseSessionId, releaseId) {
  const release = resolveClarityDialogueRelease(courseSessionId, releaseId)
  return release ? bodies[release.bodyId] : null
}

export function clarityReleaseScenario(courseSessionId, releaseId, locale = 'en') {
  return content(courseSessionId, releaseId)?.clarityVersionedScenario(courseSessionId, locale) ?? null
}

export function clarityReleaseGuidance(courseSessionId, releaseId, locale = 'en') {
  return content(courseSessionId, releaseId)?.clarityScenarioGuidance(courseSessionId, locale) ?? null
}

export function clarityReleaseTimeGuidance(courseSessionId, releaseId, elapsedSeconds) {
  return content(courseSessionId, releaseId)?.clarityScenarioTimeGuidance(courseSessionId, elapsedSeconds) ?? null
}

export function clarityReleaseGateFields(courseSessionId, releaseId) {
  return content(courseSessionId, releaseId)?.clarityScenarioGateFields(courseSessionId) ?? null
}

export function clarityReleaseReviewOf(courseSessionId, releaseId, fieldId) {
  return content(courseSessionId, releaseId)?.clarityScenarioReviewOf(courseSessionId, fieldId) ?? null
}

export function clarityReleaseEvidenceAllowed(courseSessionId, releaseId, fieldId, lookup) {
  return content(courseSessionId, releaseId)?.clarityScenarioEvidenceAllowed(courseSessionId, fieldId, lookup) ?? false
}

export function clarityReleaseEvidenceSource(courseSessionId, releaseId, fieldId) {
  return content(courseSessionId, releaseId)?.clarityScenarioEvidenceSource(courseSessionId, fieldId) ?? null
}

export function clarityReleaseSharedFlow(courseSessionId, releaseId) {
  return content(courseSessionId, releaseId)?.COACH_SHARED_SESSION_FLOW ?? null
}
