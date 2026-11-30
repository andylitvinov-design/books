import {createHash} from 'node:crypto'
import {issueCoachRecoveryProof,verifyCoachRecoveryProof} from '../coaching/coach-session-recovery.mjs'
import {threeJourneyOpening} from './three-journeys.mjs'
import {readWaveGoalMenu,readWaveGoalStage} from './wave-goal-dialogue.mjs'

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
 if(archive?.consent!==true||!archive.consentRevision||lane==='friend')return []
 const last=archive.items?.at(-1)
 if(!last)return []
 // Legacy pairs have no scenario ID. Only exact authored markers can identify
 // a compatible stopping point in a shared archive.
 const matches=locales.some(locale=>last.assistant===threeJourneyOpening(lane,locale))||
  (lane==='goal'&&Boolean(readWaveGoalMenu(last.assistant)||readWaveGoalStage(last.assistant)))
 return matches?[{role:'user',text:last.user},{role:'assistant',text:last.assistant}]:[]
}

function snapshot(scope,archive,context){
 const history=archiveFor(scope.lane,archive)
 const version=fingerprint([archive?.consent===true,archive?.consentRevision??null,archive?.items??[]])
 return {claim:[...binding(scope,context),'prepare',version],history,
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
 const {claim,history,modes}=snapshot(scope,archive,context)
 if(!modes.includes(mode)||!verifyCoachRecoveryProof(context.key,claim,challenge,context.now))throw required()
 const stamp=mode==='continue'?waveHistoryConsentStamp(archive?.consentRevision):null
 const proof=issueCoachRecoveryProof(context.key,[...binding(scope,context),mode,stamp],context.now)
 return {proof:[scope.sessionId,mode,stamp,proof].join(':'),history:mode==='continue'?history:[]}
}

export function requireWaveRecovery(lane,proof,context){
 if(typeof proof!=='string'||proof.length>196)throw required()
 const [sessionId,mode,stamp,digest,extra]=proof.split(':')
 if(extra!==undefined||!choices.includes(mode)||(mode==='continue'?!/^[a-f\d]{64}$/u.test(stamp):stamp!=='')||
    !verifyCoachRecoveryProof(context.key,[...binding({lane,sessionId},context),mode,stamp||null],digest,context.now,2*60*60_000))throw required()
 return {mode,stamp:stamp||null}
}
