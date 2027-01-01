import {canonicalJSON} from '../assessments/contracts.js'
import {studioAuditionChoice, studioAuditionLocales} from './coach-studio-audition.mjs'
import {checkStudioSource, firstStudioLanguageIssue} from './studio-standard-draft.mjs'

export async function inspectStudioScenarioRelease({
  saved, revision, coach, coachRevision, locale, sourceRows, readProtocol, sourceId, readDynamic,
}) {
  if (!saved || !coach) return {status:'not_found'}
  if (saved.revision !== revision || coach.revision !== coachRevision) return {status:'conflict'}
  const languageIssue = firstStudioLanguageIssue(saved.source, locale)
  if (languageIssue) return {status:'invalid_language', issue:languageIssue}
  let compiled
  try {
    compiled = checkStudioSource(saved.source, sourceRows)
  } catch (error) {
    return {status:error.message === 'version' ? 'source_version_used' : 'invalid_source'}
  }

  const {standardScenarioCandidateTemplate} = await import('./protocol-template-seed.mjs')
  const candidate = standardScenarioCandidateTemplate(compiled)
  const registered = await readProtocol(candidate.sessionId)
  const protocol = !registered ? 'missing' : registered.version !== candidate.templateVersion ? 'version_mismatch' :
    canonicalJSON(registered.payload) !== canonicalJSON(candidate) ? 'content_mismatch' : 'matches'
  // A dynamic registration has an owner-scoped immutable release pointer;
  // it is not a base protocol head and never grants a public voice transport.
  let dynamicRegistration
  if (readDynamic) {
    dynamicRegistration = {status:'unavailable'}
    try {
      const history = await readDynamic()
      if (typeof sourceId === 'string' && history?.sourceId === sourceId && history.revision === revision && history.slug === compiled.slug &&
          Number.isSafeInteger(history.activeRevision) && history.activeRevision >= 0 && Array.isArray(history.releases)) {
        if (history.activeReleaseId === null && history.active === null) dynamicRegistration = {status:'not_registered'}
        else if (history.activeRevision > 0 && history.activeReleaseId && history.active?.admitted === false) {
          const matches = history.releases.filter(row=>row.releaseId === history.activeReleaseId)
          const active = matches.length === 1 ? matches[0] : null
          if (active && Number.isSafeInteger(active.revision) && active.revision > 0 && active.revision <= revision &&
              active.sessionId === history.active.sessionId && active.templateVersion === history.active.templateVersion) {
            if (active.revision < revision) dynamicRegistration = {status:'previous_revision_active',revision:active.revision}
            else if (active.sessionId === candidate.sessionId && active.templateVersion === candidate.templateVersion)
              dynamicRegistration = {status:'active_revision',revision:active.revision}
          }
        }
      }
    } catch { /* Do not turn an unavailable registry into a negative or a grant. */ }
  }
  const audition = studioAuditionChoice(coach, locale)
  // The current standard-module transport admits the verified owner. An
  // editorial selection or a matching protocol cannot authorize public audio.
  const voice = !studioAuditionLocales.includes(locale) ? 'language_unsupported' :
    audition.choice ? 'public_transport_unavailable' : audition.reason

  return {
    status:'checked', protocol, voice,
    protocolId:candidate.sessionId, expectedVersion:candidate.templateVersion,
    registeredVersion:registered?.version ?? null,
    ...(dynamicRegistration ? {dynamicRegistration} : {}),
    card:coach.active_version === coachRevision ? 'active_revision' :
      coach.active_version ? 'previous_revision_active' : 'unpublished',
  }
}
