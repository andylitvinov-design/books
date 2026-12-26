import {canonicalJSON} from '../assessments/contracts.js'
import {studioAuditionChoice, studioAuditionLocales} from './coach-studio-audition.mjs'
import {checkStudioSource, firstStudioLanguageIssue} from './studio-standard-draft.mjs'

export async function inspectStudioScenarioRelease({
  saved, revision, coach, coachRevision, locale, sourceRows, readProtocol,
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
  const audition = studioAuditionChoice(coach, locale)
  // The current standard-module transport admits the verified owner. An
  // editorial selection or a matching protocol cannot authorize public audio.
  const voice = !studioAuditionLocales.includes(locale) ? 'language_unsupported' :
    audition.choice ? 'public_transport_unavailable' : audition.reason

  return {
    status:'checked', protocol, voice,
    protocolId:candidate.sessionId, expectedVersion:candidate.templateVersion,
    registeredVersion:registered?.version ?? null,
    card:coach.active_version === coachRevision ? 'active_revision' :
      coach.active_version ? 'previous_revision_active' : 'unpublished',
  }
}
