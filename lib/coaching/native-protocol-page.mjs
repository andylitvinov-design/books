import {isAttunedRelaxRatingRelease} from './express-relax-private-rating.mjs'
// Owner-visible view of an exact, already saved nonpersonal journal checkpoint.
 // Never use this view as a personal fact, verified course credit or provider context.
import {GUIDED_IMMERSION_EXISTING_COURSE_IDS} from './express-relax-guided-immersion.mjs'
import {attunedExpressProtocolIdentity} from './express-relax-protocol-identity.mjs'
import {EXPRESS_RELAX_LESSONS} from './express-relax.mjs'
import {currentExpressProtocolFromNote,currentNativeMiniProtocolFromNote} from './express-relax-protocol-identity.mjs'
import {nativeArchiveProgram,readNativeGenericTags} from './native-session-continuity.mjs'
import {nativeRehearsalProtocolSpec,nativeRuntimeScenarioSpec,nativeAttunedRelaxReviewSpec} from './native-rehearsal-protocol.mjs'
import {readExpressScenarioReleaseMarker} from './express-scenario-releases.mjs'
import {nativeAttunedClarityNoteEdition} from './native-attuned-clarity.mjs'
import {readNativeCheckpoint,nativeCheckpointClosed} from './native-rehearsal-reviewed-save.mjs'
import {isCoachFormatJournalSource} from './coach-format-journal-contract.mjs'

export function readNativeProtocolPageJournal(entry){
 return readNativeProtocolDetails(entry)?.identity??null
}

// Keep the exact stored edition for the owner's inline history reader only.
export function readNativeProtocolDetails(entry){
 if(isCoachFormatJournalSource(entry)||entry?.kind!=='note'||!['ru','en'].includes(entry.locale)||
    entry.goalId!==null||entry.material!==undefined||entry.coachFormatProtocol!==undefined||
    !Array.isArray(entry.tags)||!entry.tags.includes('native-practice')||
    !Number.isSafeInteger(entry.revision)||entry.revision<1)return null
 try{
  let program,sessionId,coachId,variant,spec
  if(entry.tags.includes('anti_stress_mini_caesar')){
   if(currentNativeMiniProtocolFromNote(entry)?.coachId!=='caesar')return null
   coachId='caesar';program='anti-stress';sessionId='anti_stress_mini';variant='generic'
   spec=nativeRehearsalProtocolSpec(program,sessionId,entry.locale,{relaxPreferences:true,personaId:coachId,compactExpress:true})
  }else if(entry.tags.includes('express-relax')||entry.tags.includes('relax-preferences')){
   const marker=readExpressScenarioReleaseMarker(entry),held=isAttunedRelaxRatingRelease(marker)
   const identity=currentExpressProtocolFromNote(entry)
   const lessons=identity?[{id:identity.lessonId,coachId:identity.coachId}]:held?GUIDED_IMMERSION_EXISTING_COURSE_IDS.map(id=>attunedExpressProtocolIdentity(id,marker)).filter(item=>item&&entry.tags.includes('held-'+item.lessonId)).map(item=>({id:item.lessonId,coachId:item.coachId})):EXPRESS_RELAX_LESSONS.filter(lesson=>entry.tags.includes(lesson.id))
   if(lessons.length!==1)return null
   coachId=lessons[0].coachId;program='anti-stress';sessionId=lessons[0].id;variant='express'
   const compactExpress=Boolean(identity)
   if(marker!==undefined&&!held&&!compactExpress)return null
   spec=held?nativeAttunedRelaxReviewSpec(coachId,entry.locale,marker):marker===undefined?nativeRehearsalProtocolSpec(program,'anti_stress_mini',entry.locale,{relaxPreferences:true,personaId:coachId,compactExpress}):nativeRuntimeScenarioSpec(program,'anti_stress_mini',entry.locale,{relaxPreferences:true,personaId:coachId,compactExpress,scenarioReleaseId:marker})
  }else{
   const ids=entry.tags.filter(tag=>nativeArchiveProgram(tag))
   const scope=readNativeGenericTags(entry.tags)
   if(ids.length!==1||!scope)return null
   sessionId=ids[0];program=nativeArchiveProgram(sessionId);coachId=scope.coachId;variant='generic'
   spec=nativeRehearsalProtocolSpec(program,sessionId,entry.locale,{personaId:coachId,dialogueEdition:nativeAttunedClarityNoteEdition(entry.tags)})
  }
  const checkpoint=readNativeCheckpoint(entry,spec)
  if(!checkpoint)return null
  return {spec,checkpoint,identity:Object.freeze({variant,program,sessionId,coachId,locale:entry.locale,version:spec.version,
   ...(variant==='express'&&spec.releaseId?{scenarioReleaseId:spec.releaseId}:{}),closed:nativeCheckpointClosed(entry,spec),courseCompletionVerified:false})}
 }catch{return null}
}
