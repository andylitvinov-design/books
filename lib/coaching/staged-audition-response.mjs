// Client-side consistency check for the existing owner-only audition grant.
export function acceptStagedAuditionToken(token, selected, {locale, studio, now = Date.now()}) {
 if(!selected||!Number.isSafeInteger(now))return false
 const planned=studio?selected.scenario:null
 const pinned=token?.audition?.scenario
 if(Boolean(pinned)!==Boolean(planned))return false
 if(planned&&['id','revision','sessionId','templateVersion'].some(key=>pinned[key]!==planned[key]))return false
 return !(!token||token.schema!=='HH_OWNER_NATIVE_DIRECT_V1'||token.audition?.personaId!==selected.personaId||token.audition?.locale!==locale||token.audition?.voiceName!==selected.voiceName||(studio?(token.audition.revision!==selected.revision||token.audition.photoVersion!==selected.photoVersion):token.audition.presentationVersion!==selected.presentationVersion)||token.voiceName!==selected.voiceName||!Number.isSafeInteger(token.connectUntilMs)||!Number.isSafeInteger(token.expiresAtMs)||token.expiresAtMs<=token.connectUntilMs||typeof token.token!=='string'||!token.token.trim()||typeof token.model!=='string'||!token.model.trim()||token.sessionSeconds!==180||now>=token.connectUntilMs)
}
