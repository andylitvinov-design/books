import {createHash} from 'node:crypto'
import {issueCoachRecoveryProof,verifyCoachRecoveryProof} from '../coaching/coach-session-recovery.mjs'
import {threeJourneyOpening} from './three-journeys.mjs'
import {isWaveGoalCheckpoint,readWaveGoalMenu,readWaveGoalStage,waveGoalStageFromHistory} from './wave-goal-dialogue.mjs'
import {validChatTurnId} from './agent-chat-history-policy.mjs'

const lanes=['friend','therapy','consultation','goal']
const locales=['ru','en','es']
const choices=['start','restart','continue']
const uuid=/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/u
const required=()=>Error('WAVE_RECOVERY_REQUIRED')
const fingerprint=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
export const waveHistoryConsentStamp=revision=>typeof revision==='string'&&revision?fingerprint(revision):null
function checkpointValue(encoded,lane){
 if(encoded===undefined)return null
 const [stage,topic,...extra]=encoded.split('~')
 const value={stage:Number(stage),topic}
 if(lane!=='goal'||extra.length||!isWaveGoalCheckpoint(value)||String(value.stage)!==stage)throw required()
 return value
}
function checkpointCode(checkpoint){
 if(checkpoint===null||checkpoint===undefined)return []
 if(!isWaveGoalCheckpoint(checkpoint))throw required()
 return [checkpoint.stage+'~'+checkpoint.topic]
}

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
  const checkpoint=tagged.wave.goalCheckpoint
  return {history,protocolId,goalCheckpoint:lane==='goal'?
   (isWaveGoalCheckpoint(checkpoint)?checkpoint:waveGoalStageFromHistory(history)):null}
 }
 const last=items.at(-1)
 if(!last||last.wave||lane==='friend')return {history:[],protocolId:null}
 // Legacy pairs have no scenario ID. Only exact authored markers can identify
 // a compatible stopping point in a shared archive.
 const matches=locales.some(locale=>last.assistant===threeJourneyOpening(lane,locale))||
  (lane==='goal'&&Boolean(readWaveGoalMenu(last.assistant)||readWaveGoalStage(last.assistant)))
 const history=matches?historyPair(last):[]
 return {history,protocolId:null,goalCheckpoint:lane==='goal'?waveGoalStageFromHistory(history):null}
}

function historyPair({user,assistant}){
 return [{role:'user',text:user},{role:'assistant',text:assistant}]
}

function snapshot(scope,archive,context){
 const {history,protocolId,goalCheckpoint=null}=archiveFor(scope.lane,archive)
 const version=fingerprint([archive?.consent===true,archive?.consentRevision??null,archive?.items??[]])
 return {claim:[...binding(scope,context),'prepare',version],history,protocolId,goalCheckpoint,
  modes:history.length?['continue','restart']:['start']}
}

export function prepareWaveRecovery(scope,archive,context){
 const {claim,history,modes,goalCheckpoint}=snapshot(scope,archive,context)
 const last=history.at(-1)?.text
 const pendingQuestion=last&&last.length<=400?
  last.match(/(?:^|[.!\n]\s*)([^.!?？\n]{1,260}[?？])$/u)?.[1]?.trim()??null:null
 return {challenge:issueCoachRecoveryProof(context.key,claim,context.now),modes,pendingQuestion,goalCheckpoint}
}

export function confirmWaveRecovery(scope,archive,mode,challenge,context){
 const {claim,history,modes,protocolId,goalCheckpoint}=snapshot(scope,archive,context)
 if(!modes.includes(mode)||!verifyCoachRecoveryProof(context.key,claim,challenge,context.now))throw required()
 const stamp=mode==='continue'?waveHistoryConsentStamp(archive?.consentRevision):null
 const sessionId=mode==='continue'&&protocolId?protocolId:scope.sessionId
 const proof=issueWaveRecovery({lane:scope.lane,protocolId:sessionId,mode,stamp,choiceAt:context.now},
  mode==='continue'?goalCheckpoint:null,context)
 return {proof,history:mode==='continue'?history:[]}
}

function issueWaveRecovery({lane,protocolId,mode,stamp,choiceAt},goalCheckpoint,context){
 const state=checkpointCode(goalCheckpoint)
 const proof=issueCoachRecoveryProof(context.key,[...binding({lane,sessionId:protocolId},context),mode,stamp,...state],choiceAt)
 return [protocolId,mode,stamp,proof,...state].join(':')
}

export function advanceWaveGoalRecovery(grant,goalCheckpoint,context){
 if(grant.lane!=='goal')throw required()
 return issueWaveRecovery(grant,goalCheckpoint,context)
}

export function requireWaveRecovery(lane,proof,context){
 if(typeof proof!=='string'||proof.length>220)throw required()
 const [sessionId,mode,stamp,digest,encoded,extra]=proof.split(':')
 const goalCheckpoint=checkpointValue(encoded,lane)
 if(extra!==undefined||!choices.includes(mode)||(mode==='continue'?!/^[a-f\d]{64}$/u.test(stamp):stamp!=='')||
    !verifyCoachRecoveryProof(context.key,[...binding({lane,sessionId},context),mode,stamp||null,...checkpointCode(goalCheckpoint)],digest,context.now,2*60*60_000))throw required()
 return {lane,protocolId:sessionId,mode,stamp:stamp||null,choiceAt:Number(digest.split('.')[0]),goalCheckpoint}
}

function archiveClaim({lane,protocolId,mode,choiceAt,goalCheckpoint},turnId,pair,context){
 const stamp=waveHistoryConsentStamp(context.consentRevision)
 if(!validChatTurnId(turnId)||!choices.includes(mode)||!stamp||
    !Number.isSafeInteger(choiceAt)||choiceAt<0||choiceAt>context.now)throw required()
 return [...binding({lane,sessionId:protocolId},context),'archive',mode,choiceAt,stamp,turnId,
  fingerprint([pair.user,pair.assistant]),...checkpointCode(goalCheckpoint)]
}

export function issueWaveArchiveReceipt(grant,turnId,pair,context){
 const {lane,protocolId,mode,choiceAt=context.now,goalCheckpoint}=grant
 const claim=archiveClaim({lane,protocolId,mode,choiceAt,goalCheckpoint},turnId,pair,context)
 return [lane,protocolId,mode,choiceAt,issueCoachRecoveryProof(context.key,claim,context.now),...checkpointCode(goalCheckpoint)].join(':')
}

export function readWaveArchiveReceipt(receipt,turnId,pair,context){
 if(typeof receipt!=='string'||receipt.length>190)throw required()
 const [lane,protocolId,mode,time,signature,encoded,extra]=receipt.split(':')
 if(extra!==undefined||!/^\d{1,16}$/u.test(time))throw required()
 const goalCheckpoint=checkpointValue(encoded,lane)
 const wave={lane,protocolId,mode,choiceAt:Number(time),...(goalCheckpoint?{goalCheckpoint}:{})}
 if(!verifyCoachRecoveryProof(context.key,archiveClaim(wave,turnId,pair,context),signature,context.now))throw required()
 return wave
}
