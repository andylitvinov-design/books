import 'server-only'
import {verifyCoachMemoryTicket} from '../coaching/coach-staged-memory-ticket.mjs'
import {coachOpeningProgress} from '../coaching/coach-opening-protocol.mjs'
import {coachingGroqConfig} from '../coaching/groq-coach-provider.mjs'
import {geminiCoachTextConfig} from '../coaching/gemini-coach-text.mjs'
import {coachArchiveInferenceRevision,coachPrivateMemoryRecipient,projectCoachPriorSessions,projectCoachSelectedContext,coachPriorRecapRole,coachPriorRecaps,packCoachDialogueContext} from '../coaching/coach-staged-memory.mjs'
import {listMyCoachProtocols} from './personal-coaching.js'
import {formatCoachPreconsultation} from '../coaching/coach-preconsulting.mjs'
import {readApprovedCoachReviewedFields} from './my-coach-reviewed-field-consent.js'
import {readMyCoachAcquaintanceCoachProjection} from './my-coach-acquaintance.js'
import {clientMemoryEnabled,readClientMemoryConsentForAccount} from './client-memory-store.js'
import {createCoachContextLoader,readCoachEntrySources} from './coach-context-snapshot.js'

/**
 * Ordinary staged context waits for identity and continuity. The separate
 * pre-greeting grant authorizes reviewed history only, for its exact provider.
 * Validate the signed phase token on each distinct provider/model attempt;
 * OpenRouter fallback cannot inherit Groq or Gemini consent. Re-read source
 * revision/grants through the existing Context Cloud loader on every request.
 */
export function createStagedCoachModelContextLoader(config,actor,body,env=process.env){
  if(!config?.encryptionKey||!actor?.id)return undefined
  const staged=typeof body?.memoryStageToken==='string'&&body.memoryStageToken.length<=140
  const entry=typeof body?.memoryEntryStageToken==='string'&&body.memoryEntryStageToken.length<=140
  const progress=coachOpeningProgress({locale:body.locale,personaId:body.personaId,
    turns:body.openingHistory,allowPrior:body.allowOpeningPrior===true,
    priorSession:body.openingPrior||null})
  const reachedContextStage=progress.checkmarks.invitation&&progress.checkmarks.name&&progress.checkmarks.continuity
  const explicitNew=progress.answers.continuity?.kind==='new'&&progress.answers.continuity.automatic!==true
  if(progress.declined)return undefined
  const existingContext=staged&&reachedContextStage?createCoachContextLoader(config,actor,body,env):null
  return async (provider,input)=>{
    // Check the actual recipient on every attempt, including fallback. A
    // signed stage ticket authorizes a preview and cannot override eligibility.
    if(!coachPrivateMemoryRecipient(provider)||
      !(provider==='groq'?coachingGroqConfig(env):geminiCoachTextConfig(env,provider)))return null
    const wantsPrior=staged&&reachedContextStage&&body.memorySharePrior===true&&body.allowOpeningPrior===true&&progress.answers.continuity?.kind==='previous'
    const wantsEntry=entry&&!explicitNew
    const archiveRevision=(wantsPrior||wantsEntry)&&clientMemoryEnabled(env)?
      coachArchiveInferenceRevision(await readClientMemoryConsentForAccount(config,actor)):null
    const stagedGrant=staged&&reachedContextStage&&verifyCoachMemoryTicket(body.memoryStageToken,{accountId:actor.id,
      provider,secret:config.encryptionKey,requirePrior:wantsPrior,...(wantsPrior?{consentRevision:archiveRevision}:{})})
    const entryGrant=wantsEntry&&archiveRevision!==null&&verifyCoachMemoryTicket(body.memoryEntryStageToken,{accountId:actor.id,
      provider,secret:config.encryptionKey,requireEntry:true,consentRevision:archiveRevision,
      topicKey:body.memoryEntryTopic,contextSessionToken:body.memoryEntryContextSessionToken})
    const stagedPrior=stagedGrant&&wantsPrior
    // The owner-confirmed acquaintance profile is an account-level default, independent of staged-memory tokens.
    const profileGrant=!explicitNew
    const sharedProfile=profileGrant?await readMyCoachAcquaintanceCoachProjection(config,actor,{provider}):{items:[],consentRevision:null}
    if(sharedProfile.items.length&&sharedProfile.consentRevision!==null){
      const latest=await readClientMemoryConsentForAccount(config,actor)
      if(latest.revision!==sharedProfile.consentRevision)return null
      if(latest.revision>0&&!(latest.memory_enabled===true&&latest.sensitive_enabled===true&&latest.third_party_inference_enabled===true))return null
    }
    if(!stagedGrant&&!entryGrant&&!sharedProfile.items.length)return null
    const items=[...sharedProfile.items]
    let reviewedProjection=null
    if(entryGrant||stagedPrior){
      // Never take the recap from openingPrior (browser-controlled metadata).
      const archive=await listMyCoachProtocols(config,actor,{includeFoundation:true})
      const reviewed=projectCoachPriorSessions(archive.protocols,'',archive.foundation)
      const recaps=coachPriorRecaps(reviewed)
      for(const recap of recaps){
        const content=[recap.topic?.slice(0,55),recap.clientConclusions?.slice(0,90),
          recap.clientNextStep?.slice(0,45)].filter(Boolean).join(' · ')
        if(content)items.push({kind:'prior_session',sourceKind:'reviewed_coaching_protocol',
          text:[coachPriorRecapRole(reviewed,recap),recap.date,content].filter(Boolean).join(' · ').slice(0,240)})
      }
      if(stagedGrant&&body.memoryShareReviewedFields===true&&progress.completed===true&&provider==='groq'&&input?.voiceTurn!==true)
        reviewedProjection=reviewed.reviewedFields
      const analysis=formatCoachPreconsultation(reviewed.preconsultation)
      if(analysis)items.splice(Math.min(1,items.length),0,
        {kind:'preconsulting',sourceKind:'reviewed_coaching_protocol',text:analysis})
    }
    if(stagedGrant&&(body.memoryShareGoals===true||body.memoryShareTests===true)&&existingContext){
      const approved=await existingContext(provider,input)
      const scoped=projectCoachSelectedContext(approved,{
        goals:body.memoryShareGoals===true,
        assessments:body.memoryShareTests===true&&body.contextTopic==='personal_growth',
      })
      items.push(...scoped.items)
    }
    if(reviewedProjection){
      const fields=await readApprovedCoachReviewedFields(config,actor,{
        contextSessionToken:body.contextSessionToken,stageToken:body.memoryStageToken,projection:reviewedProjection,
      },env)
      items.splice(Math.min(1,items.length),0,...fields)
    }
    if(entryGrant){
      const sources=body.memoryEntryTopic?await readCoachEntrySources(config,actor,provider,env,{
        topicKey:body.memoryEntryTopic,contextSessionToken:body.memoryEntryContextSessionToken,
      }):[]
      items.splice(Math.min(1,items.length),0,...sources)
    }
    // Other context reads above may have taken time. Recheck the actual
    // current archive/profile permissions immediately before returning data.
    if(entryGrant||stagedPrior||sharedProfile.items.length&&sharedProfile.consentRevision!==null){
      const latest=await readClientMemoryConsentForAccount(config,actor)
      if((entryGrant||stagedPrior)&&coachArchiveInferenceRevision(latest)!==archiveRevision)return null
      if(sharedProfile.items.length&&sharedProfile.consentRevision!==null&&
        (!latest||latest.revision!==sharedProfile.consentRevision||latest.revision>0&&
          !(latest.memory_enabled===true&&latest.sensitive_enabled===true&&latest.third_party_inference_enabled===true)))return null
    }
    return packCoachDialogueContext(items,{prioritizePrior:true,prioritizeBoundary:true})
  }
}
