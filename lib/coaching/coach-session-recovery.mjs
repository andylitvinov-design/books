import {createHmac,timingSafeEqual} from 'node:crypto'

const proofLifetimeMs = 5 * 60_000
const directLifetimeMs = 2 * 60 * 60_000

function recoveryDigest(key, binding, issuedAt) {
  return createHmac('sha256',key)
    .update(JSON.stringify(['hh-coach-s00-v1',issuedAt,binding]))
    .digest('hex')
}

export function issueCoachRecoveryProof(key,binding,now) {
  return now+'.'+recoveryDigest(key,binding,now)
}

export function verifyCoachRecoveryProof(key,binding,proof,now,lifetimeMs=proofLifetimeMs) {
  if(typeof proof!=='string'||!/^\d{1,16}\.[a-f0-9]{64}$/u.test(proof))return false
  const [timestamp,digest]=proof.split('.'),issuedAt=Number(timestamp)
  if(!Number.isSafeInteger(issuedAt)||issuedAt>now||now-issuedAt>=lifetimeMs)return false
  return timingSafeEqual(Buffer.from(digest,'hex'),Buffer.from(recoveryDigest(key,binding,issuedAt),'hex'))
}

function directScope({personaId,courseSessionId,courseScenarioVersion,sessionId,draftId,protocolId,mode='start'},actor){
 const validId=value=>typeof value==='string'&&/^[a-z0-9_-]{1,120}$/u.test(value)
 const validUuid=value=>typeof value==='string'&&/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/u.test(value)
 if(!actor?.id||!actor.claims?.session_id||!validId(personaId)||
    (courseSessionId!=null&&!validId(courseSessionId))||
    (courseScenarioVersion!=null&&!validId(courseScenarioVersion))||
    !validUuid(sessionId)||(protocolId!=null&&!validUuid(protocolId))||(mode==='start'?draftId!=null:!['continue','restart'].includes(mode)||!validUuid(draftId)||!courseSessionId))
  throw Error('COACH_RECOVERY_REQUIRED')
 return ['coach-direct',actor.id,actor.claims.session_id,sessionId,personaId,courseSessionId??null,courseScenarioVersion??null,draftId??null,mode,...(protocolId?[protocolId]:[])]
}

export function directCoachRecoveryScope(headers,selection){
 return {...selection,sessionId:headers?.get('x-hh-coach-session-id'),
  draftId:headers?.get('x-hh-coach-draft-id'),protocolId:headers?.get('x-hh-coach-protocol-id'),
  mode:headers?.get('x-hh-coach-recovery-mode')||'start'}
}

export function prepareDirectCoachRecovery(scope,{key,actor,decision=null,preview=null,templateVersion,now=Date.now()}){
 const binding=directScope(scope,actor)
 if(scope.draftId&&(!decision||typeof decision!=='string'))throw Error('COACH_RECOVERY_REQUIRED')
 return {challenge:issueCoachRecoveryProof(key,['coach-direct-prepare',binding,decision,preview,...(templateVersion?[templateVersion]:[])],now),mode:scope.mode||'start',
  ...(preview?{preview}:{})}
}

export function confirmDirectCoachRecovery(scope,challenge,{key,actor,decision=null,preview=null,templateVersion,confirmed=false,now=Date.now()}){
 const binding=directScope(scope,actor)
 if(confirmed!==true||(scope.draftId&&!decision)||
    !verifyCoachRecoveryProof(key,['coach-direct-prepare',binding,decision,preview,...(templateVersion?[templateVersion]:[])],challenge,now))
  throw Error('COACH_RECOVERY_REQUIRED')
 return issueCoachRecoveryProof(key,[binding,decision],now)
}

export function requireDirectCoachRecovery(scope,proof,{key,actor,decision=null,now=Date.now()}){
 if(!verifyCoachRecoveryProof(key,[directScope(scope,actor),decision],proof,now,directLifetimeMs))
  throw Error('COACH_RECOVERY_REQUIRED')
 return true
}

function personalCoachScope(current,actor){
 if(!actor?.id||!actor.claims?.session_id)throw Error('COACH_RECOVERY_REQUIRED')
 return ['personal-coaching',actor.id,actor.claims.session_id,current?.id??null,current?.schemeKey??null,current?.recoveryEpoch??null]
}

export function preparePersonalCoachRecovery({current,revision},{key,actor,now=Date.now()}){
 const binding=personalCoachScope(current,actor)
 if(current?.status==='safety_hold')return {modes:[],preview:null,challenge:null}
 const resuming=['active','paused'].includes(current?.status)
 const modes=resuming?['continue','restart']:['start']
 const preview=resuming?{
  schemeKey:current.schemeKey??null,status:current.status,
  answeredIds:Object.keys(current.answers??{}).filter(id=>current.answers[id]!=null),
  pendingQuestionId:current.pendingFollowup?.questionId??null,
 }:null
 const challenge=issueCoachRecoveryProof(key,['prepare',binding,revision,current?.status??null],now)
 return {modes,preview,challenge}
}

export function confirmPersonalCoachRecovery({current,revision},mode,challenge,{key,actor,now=Date.now()}){
 const binding=personalCoachScope(current,actor)
 const resuming=['active','paused'].includes(current?.status)
 const allowed=resuming?['continue','restart'].includes(mode):mode==='start'&&current?.status!=='safety_hold'
 if(!allowed||!verifyCoachRecoveryProof(key,['prepare',binding,revision,current?.status??null],challenge,now))
  throw Error('COACH_RECOVERY_REQUIRED')
 return true
}

export function issuePersonalCoachRecovery(current,{key,actor,now=Date.now()}){
 if(current?.status!=='active'||!current.id)throw Error('COACH_RECOVERY_REQUIRED')
 return issueCoachRecoveryProof(key,personalCoachScope(current,actor),now)
}

export function requirePersonalCoachRecovery(current,proof,{key,actor,now=Date.now()}){
 if(current?.status!=='active'||!current.id||
    !verifyCoachRecoveryProof(key,personalCoachScope(current,actor),proof,now,directLifetimeMs))
  throw Error('COACH_RECOVERY_REQUIRED')
 return true
}
