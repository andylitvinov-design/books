import {createJournalSaver} from '../app/daybook-journal-save.mjs'
import {localJournalDay} from '../app/daybook-journal-contract.mjs'
import {progressJournalDraft,readProgressEvent} from '../app/personal-progress-events.mjs'
import {coachingEffectJournalId,validCoachingEffectScope,validCoachingEffectScores,validCoachingEffectTransition,normalizeCoachingEffect} from './coaching-effect.mjs'

// Separate optional, owner-scoped self-report. It never becomes provider history.
// An unconfirmed write keeps its immutable draft and operation ID for retry.
export function createCoachingEffectRecorder({fetcher,accountId,sessionId,sessionKind,scenarioVersion,locale,fresh=false,timezone=Intl.DateTimeFormat().resolvedOptions().timeZone,day=localJournalDay(new Date().toISOString(),timezone),newId}){
 const id=coachingEffectJournalId(sessionId)
 if(!id||!accountId||!validCoachingEffectScope(sessionKind,scenarioVersion)||!['ru','en','es'].includes(locale))return null
 const saver=createJournalSaver(fetcher,accountId,newId)
 const listeners=new Set()
 let row=null,event=null,pending=null,inflight=null,loaded=false,state='idle'
 const project=value=>{const e=readProgressEvent(value);if(e?.type!=='coaching-effect'||e.sessionId!==sessionId||e.sessionKind!==sessionKind||e.scenarioVersion!==scenarioVersion||value.id!==id)throw Error('COACH_EFFECT_SCOPE');return normalizeCoachingEffect({type:e.type,sessionId:e.sessionId,sessionKind:e.sessionKind,scenarioVersion:e.scenarioVersion,before:e.before,after:e.after})}
 const snapshot=()=>({state,event,pendingPhase:pending?.phase??null,loaded})
 const notify=()=>{for(const listener of listeners)listener(snapshot())}
 function run(work){if(inflight)return inflight;state='saving';notify();inflight=Promise.resolve().then(work).then(()=>{state='saved';return true},()=>{state='error';return false}).finally(()=>{inflight=null;notify()});return inflight}
 function flush(){if(inflight)return inflight;if(!pending)return Promise.resolve(true);return run(async()=>{const saved=await saver.save(pending.draft);event=project(saved);row=saved;loaded=true;pending=null})}
 function load(){if(inflight)return inflight;if(pending)return flush();if(loaded)return Promise.resolve(true);return run(async()=>{let result;try{result=await fetcher('daybook-journal?id='+encodeURIComponent(id),undefined,'GET',{accountId})}catch(error){if(error?.status!==404)throw error;result={entry:null}}if(!result||!Object.hasOwn(result,'entry'))throw Error('COACH_EFFECT_READ');if(result.entry!==null){event=project(result.entry);row=result.entry}loaded=true})}
 function record(phase,values){
  if(inflight||pending||!['before','after'].includes(phase)||!validCoachingEffectScores(values))return false
  if(phase==='before'&&(!fresh||event||loaded)||phase==='after'&&(!loaded||event?.after!==null&&event?.after!==undefined))return false
  const next={type:'coaching-effect',sessionId,sessionKind,scenarioVersion,before:event?.before??null,after:event?.after??null,[phase]:[...values]}
  if(!validCoachingEffectTransition(event,next))return false
  const draft={...progressJournalDraft(next,{id,locale:row?.locale??locale,timezone:row?.timezone??timezone,localDay:row?.localDay??day}),revision:row?.revision??0}
  pending={phase,draft};void flush();return true
 }
 return {sessionId,accountId,sessionKind,scenarioVersion,locale,snapshot,subscribe(listener){listeners.add(listener);listener(snapshot());return()=>listeners.delete(listener)},load,record,flush,retry:()=>pending?flush():load()}
}
