import {createHash} from 'node:crypto'
import {issueCoachRecoveryProof,verifyCoachRecoveryProof} from '../coaching/coach-session-recovery.mjs'
import {threeJourneyOpening} from './three-journeys.mjs'
import {readWaveGoalMenu,readWaveGoalStage} from './wave-goal-dialogue.mjs'
import {validChatTurnId} from './agent-chat-history-policy.mjs'

const lanes=['friend','therapy','consultation','goal']
const locales=['ru','en','es']
const choices=['start','restart','continue']
const uuid=/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/u
const required=()=>Error('WAVE_RECOVERY_REQUIRED')
const fingerprint=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
export const waveHistoryConsentStamp=revision=>typeof revision==='string'&&revision?fingerprint(revision):null

function binding({lane,sessionId},{actor}){
 if(!lanes.includes(lane)||typeof sessionId!=='string'||!uuid.test(sessionId)||
    !actor?.id||!actor.claims?.session_id)throw required()
 return ['wave-s00',actor.id,actor.claims.session_id,lane,sessionId]
}

function archiveFor(lane,archive){
 if(archive?.consent!==true||!archive.consentRevision)return {history:[],protocolId:null}
 const items=archive.items??[]
 const tagged=items.findLast(item=>item.wave?.lane===lane&&uuid.test(item.wave.protocolId))
 if(tagged){
  const protocolId=tagged.wave.protocolId
  const history=items.filter(item=>item.wave?.lane===lane&&item.wave.protocolId===protocolId)
   .slice(-6).flatMap(historyPair)
  return {history,protocolId}
 }
 const last=items.at(-1)
 if(!last||last.wave||lane==='friend')return {history:[],protocolId:null}
 // Legacy pairs have no scenario ID. Only exact authored markers can identify
 // a compatible stopping point in a shared archive.
 const matches=locales.some(locale=>last.assistant===threeJourneyOpening(lane,locale))||
  (lane==='goal'&&Boolean(readWaveGoalMenu(last.assistant)||readWaveGoalStage(last.assistant)))
 return {history:matches?historyPair(last):[],protocolId:null}
}

function historyPair({user,assistant}){
 return [{role:'user',text:user},{role:'assistant',text:assistant}]
}

function snapshot(scope,archive,context){
 const {history,protocolId}=archiveFor(scope.lane,archive)
 const version=fingerprint([archive?.consent===true,archive?.consentRevision??null,archive?.items??[]])
 return {claim:[...binding(scope,context),'prepare',version],history,protocolId,
  modes:history.length?['continue','restart']:['start']}
}

export function prepareWaveRecovery(scope,archive,context){
 const {claim,history,modes}=snapshot(scope,archive,context)
 const last=history.at(-1)?.text
 const pendingQuestion=last&&last.length<=400?
  last.match(/(?:^|[.!\n]\s*)([^.!?？\n]{1,260}[?？])$/u)?.[1]?.trim()??null:null
 return {challenge:issueCoachRecoveryProof(context.key,claim,context.now),modes,pendingQuestion}
}

export function confirmWaveRecovery(scope,archive,mode,challenge,context){
 const {claim,history,modes,protocolId}=snapshot(scope,archive,context)
 if(!modes.includes(mode)||!verifyCoachRecoveryProof(context.key,claim,challenge,context.now))throw required()
 const stamp=mode==='continue'?waveHistoryConsentStamp(archive?.consentRevision):null
 const sessionId=mode==='continue'&&protocolId?protocolId:scope.sessionId
 const proof=issueCoachRecoveryProof(context.key,[...binding({...scope,sessionId},context),mode,stamp],context.now)
 return {proof:[sessionId,mode,stamp,proof].join(':'),history:mode==='continue'?history:[]}
}

export function requireWaveRecovery(lane,proof,context){
 if(typeof proof!=='string'||proof.length>196)throw required()
 const [sessionId,mode,stamp,digest,extra]=proof.split(':')
 if(extra!==undefined||!choices.includes(mode)||(mode==='continue'?!/^[a-f\d]{64}$/u.test(stamp):stamp!=='')||
    !verifyCoachRecoveryProof(context.key,[...binding({lane,sessionId},context),mode,stamp||null],digest,context.now,2*60*60_000))throw required()
 return {lane,protocolId:sessionId,mode,stamp:stamp||null,choiceAt:Number(digest.split('.')[0])}
}

function archiveClaim({lane,protocolId,mode,choiceAt},turnId,pair,context){
 const stamp=waveHistoryConsentStamp(context.consentRevision)
 if(!validChatTurnId(turnId)||!choices.includes(mode)||!stamp||
    !Number.isSafeInteger(choiceAt)||choiceAt<0||choiceAt>context.now)throw required()
 return [...binding({lane,sessionId:protocolId},context),'archive',mode,choiceAt,stamp,turnId,
  fingerprint([pair.user,pair.assistant])]
}

export function issueWaveArchiveReceipt(grant,turnId,pair,context){
 const {lane,protocolId,mode,choiceAt=context.now}=grant
 const claim=archiveClaim({lane,protocolId,mode,choiceAt},turnId,pair,context)
 return [lane,protocolId,mode,choiceAt,issueCoachRecoveryProof(context.key,claim,context.now)].join(':')
}

export function readWaveArchiveReceipt(receipt,turnId,pair,context){
 if(typeof receipt!=='string'||receipt.length>160)throw required()
 const [lane,protocolId,mode,time,signature,extra]=receipt.split(':')
 if(extra!==undefined||!/^\d{1,16}$/u.test(time))throw required()
 const wave={lane,protocolId,mode,choiceAt:Number(time)}
 if(!verifyCoachRecoveryProof(context.key,archiveClaim(wave,turnId,pair,context),signature,context.now))throw required()
 return wave
}
