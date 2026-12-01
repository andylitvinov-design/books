import {resolveClarityDialogueRelease} from './clarity-scenario-releases.mjs'

// A null pin marks an unversioned, already-started conversation. Keep the
// compatibility policy without assigning an editorial revision to its history.
export function clarityDialogueScope(courseSessionId, dialogueRelease, errorCode = 'CLARITY_DIALOGUE_RELEASE_INVALID') {
  const active = resolveClarityDialogueRelease(courseSessionId)
  if (!active) {
    if (dialogueRelease != null) throw Error(errorCode)
    return {}
  }
  if (dialogueRelease === null) {
    return {courseSessionId, dialogueRelease: null, openingPolicy: 'topic-first', earlyContactPolicy: 'topic-by-two-minutes'}
  }
  const release = dialogueRelease === undefined ? active : resolveClarityDialogueRelease(courseSessionId, dialogueRelease)
  if (!release) throw Error(errorCode)
  return {courseSessionId, dialogueRelease: release.id, openingPolicy: release.openingPolicy, earlyContactPolicy: release.earlyContactPolicy}
}

// Older records continue on the last unpinned implementation even after another
// edition is activated. This fallback selects content; it never writes provenance.
export function clarityPlaybackRelease(courseSessionId, dialogueRelease) {
  return resolveClarityDialogueRelease(courseSessionId,
    dialogueRelease === null ? 'clarity-20261128-topic' : dialogueRelease)
}
