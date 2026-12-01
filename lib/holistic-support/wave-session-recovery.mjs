import {createHash} from 'node:crypto'
import {issueCoachRecoveryProof,verifyCoachRecoveryProof} from '../coaching/coach-session-recovery.mjs'
import {threeJourneyOpening} from './three-journeys.mjs'
import {isWaveGoalCheckpoint,readWaveGoalMenu,readWaveGoalStage,waveGoalStageFromHistory,waveDialoguePreferences} from './wave-goal-dialogue.mjs'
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
 const [stage,topic,third,fourth,...extra]=encoded.split('~')
 const hasEvidenceOnly=third?.startsWith('v')
 const asked=hasEvidenceOnly?undefined:third,evidence=hasEvidenceOnly?third:fourth
 const value={stage:Number(stage),topic,...(asked!==undefined?{asked}:{}),
  ...(evidence!==undefined?{evidence:Number(evidence.slice(1))}:{})}
 if(lane!=='goal'||extra.length||(hasEvidenceOnly&&fourth!==undefined)||
    !isWaveGoalCheckpoint(value)||String(value.stage)!==stage||
    (evidence!==undefined&&'v'+value.evidence!==evidence))throw required()
 return value
}
function checkpointCode(checkpoint){
 if(checkpoint===null||checkpoint===undefined)return []
 if(!isWaveGoalCheckpoint(checkpoint))throw required()
 return [[checkpoint.stage,checkpoint.topic,...(checkpoint.asked?[checkpoint.asked]:[]),
  ...(checkpoint.evidence?['v'+checkpoint.evidence]:[])].join('~')]
}
const validPreferences=preferences=>typeof preferences?.noAdvice==='boolean'&&typeof preferences.noQuestions==='boolean'
function stateFields({goalCheckpoint,preferences}){
 return [...checkpointCode(goalCheckpoint),...(validPreferences(preferences)?['p'+
  (Number(preferences.noAdvice)+2*Number(preferences.noQuestions))]:[])]
}
function decodeState(fields,lane){
 const [first,second,...rest]=fields
 const [encoded,preference]=first?.startsWith('p')?[undefined,first]:[first,second]
 if(rest.length||(first?.startsWith('p')&&second!==undefined)||
    (preference!==undefined&&!/^p[0-3]$/u.test(preference)))throw required()
 const flags=Number(preference?.slice(1))
 return {goalCheckpoint:checkpointValue(encoded,lane),preferences:preference?
  {noAdvice:!!(flags&1),noQuestions:!!(flags&2)}:null}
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
  return {history,protocolId,preferences:tagged.wave.preferences,goalCheckpoint:lane==='goal'?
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
 const {history,protocolId,goalCheckpoint=null,preferences}=archiveFor(scope.lane,archive)
 const version=fingerprint([archive?.consent===true,archive?.consentRevision??null,archive?.items??[]])
 return {claim:[...binding(scope,context),'prepare',version],history,protocolId,goalCheckpoint,
  preferences:validPreferences(preferences)?preferences:history.length?waveDialoguePreferences(history):null,
  modes:history.length?['continue','restart']:['start']}
}

export function prepareWaveRecovery(scope,archive,context){
 const {claim,history,modes,goalCheckpoint,preferences}=snapshot(scope,archive,context)
 const last=history.at(-1)?.text
 const pendingQuestion=last&&last.length<=400?
  last.match(/(?:^|[.!\n]\s*)([^.!?？\n]{1,260}[?？])$/u)?.[1]?.trim()??null:null
 return {challenge:issueCoachRecoveryProof(context.key,claim,context.now),modes,pendingQuestion,goalCheckpoint,preferences}
}

export function confirmWaveRecovery(scope,archive,mode,challenge,context){
 const {claim,history,modes,protocolId,goalCheckpoint,preferences}=snapshot(scope,archive,context)
 if(!modes.includes(mode)||!verifyCoachRecoveryProof(context.key,claim,challenge,context.now))throw required()
 const stamp=mode==='continue'?waveHistoryConsentStamp(archive?.consentRevision):null
 const sessionId=mode==='continue'&&protocolId?protocolId:scope.sessionId
 const continuing=mode==='continue'
 const retained=continuing?{goalCheckpoint,preferences}:{goalCheckpoint:null,preferences:null}
 const proof=issueWaveRecovery({lane:scope.lane,protocolId:sessionId,mode,stamp,choiceAt:context.now,...retained},context)
 return {proof,history:continuing?history:[],preferences:retained.preferences}
}

function issueWaveRecovery(grant,context){
 const {lane,protocolId,mode,stamp,choiceAt}=grant
 const state=stateFields(grant)
 const proof=issueCoachRecoveryProof(context.key,[...binding({lane,sessionId:protocolId},context),mode,stamp,...state],choiceAt)
 return [protocolId,mode,stamp,proof,...state].join(':')
}

export function advanceWaveRecovery(grant,{goalCheckpoint=grant.goalCheckpoint,preferences=grant.preferences},context){
 return issueWaveRecovery({...grant,goalCheckpoint,preferences},context)
}

export function requireWaveRecovery(lane,proof,context){
 if(typeof proof!=='string'||proof.length>220)throw required()
 const [sessionId,mode,stamp,digest,...fields]=proof.split(':')
 const state=decodeState(fields,lane)
 if(!choices.includes(mode)||(mode==='continue'?!/^[a-f\d]{64}$/u.test(stamp):stamp!=='')||
    !verifyCoachRecoveryProof(context.key,[...binding({lane,sessionId},context),mode,stamp||null,...stateFields(state)],digest,context.now,2*60*60_000))throw required()
 return {lane,protocolId:sessionId,mode,stamp:stamp||null,choiceAt:Number(digest.split('.')[0]),...state}
}

function archiveClaim(wave,turnId,pair,context){
 const {lane,protocolId,mode,choiceAt}=wave
 const stamp=waveHistoryConsentStamp(context.consentRevision)
 if(!validChatTurnId(turnId)||!choices.includes(mode)||!stamp||
    !Number.isSafeInteger(choiceAt)||choiceAt<0||choiceAt>context.now)throw required()
 return [...binding({lane,sessionId:protocolId},context),'archive',mode,choiceAt,stamp,turnId,
  fingerprint([pair.user,pair.assistant]),...stateFields(wave)]
}

export function issueWaveArchiveReceipt(grant,turnId,pair,context){
 const {lane,protocolId,mode,choiceAt=context.now}=grant
 const claim=archiveClaim({...grant,choiceAt},turnId,pair,context)
 return [lane,protocolId,mode,choiceAt,issueCoachRecoveryProof(context.key,claim,context.now),...stateFields(grant)].join(':')
}

export function readWaveArchiveReceipt(receipt,turnId,pair,context){
 if(typeof receipt!=='string'||receipt.length>190)throw required()
 const [lane,protocolId,mode,time,signature,...fields]=receipt.split(':')
 if(!/^\d{1,16}$/u.test(time))throw required()
 const {goalCheckpoint,preferences}=decodeState(fields,lane)
 const wave={lane,protocolId,mode,choiceAt:Number(time),...(goalCheckpoint?{goalCheckpoint}:{}),...(preferences?{preferences}:{})}
 if(!verifyCoachRecoveryProof(context.key,archiveClaim(wave,turnId,pair,context),signature,context.now))throw required()
 return wave
}
