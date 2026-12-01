import { clarityPlaybackRelease } from './clarity-dialogue-scope.mjs'
import { validateProtocolTemplate } from './protocol-template-contract.mjs'

// Resolve only the edition authorized by the owner-scoped preflight or restored draft.
export function claritySessionTemplate(sessionId, template, dialogueRelease, scenarioVersion) {
  const release = clarityPlaybackRelease(sessionId, dialogueRelease)
  if (!release || !template || template.sessionId !== sessionId || template.releaseId !== release.id ||
      template.programType !== 'coaching' || template.durationSeconds !== 1200 ||
      template.schemaVersion !== release.scenarioVersion ||
      (scenarioVersion != null && template.schemaVersion !== scenarioVersion)) return null
  try { return validateProtocolTemplate(template) } catch { return null }
}
