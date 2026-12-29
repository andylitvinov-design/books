import 'server-only'
import {transaction} from './database.js'
import {getCoachPersona} from '../coaching/persona-registry.mjs'
import {coachingBrainSafety,coachingBrainBoundary} from '../personal-coaching/coaching-brain.mjs'
import {coachDialoguePolicy} from '../coaching/unified-coach-policy.mjs'
import {classifyWisdomRequest} from '../coaching/wisdom-retrieval.mjs'
import {classifyCoachLifeContext,rankCoachLifeWisdom,selectCoachLifeBundle,coachLifeBundleGuidance} from '../coaching/coach-life-registry.mjs'

// Schema availability is the only cached state. No message or account is cached.
const unavailableUntil=new WeakMap()
const query=`
  WITH nodes AS (
    SELECT id,kind,stable_code,label_ru,label_en,label_es,synonyms,active
    FROM app_private.hh_coach_life_registry
    WHERE active ORDER BY id LIMIT 2001
  ), edges AS (
    SELECT source_id,target_id,relation,weight FROM app_private.hh_coach_life_edges
    ORDER BY source_id,target_id LIMIT 2000
  ), entries AS (
    SELECT w.*,
      (SELECT jsonb_agg(jsonb_build_object('registry_id',l.registry_id,'weight',l.weight,'review_status',l.review_status))
       FROM app_private.hh_coach_wisdom_registry_links l
       WHERE l.wisdom_id=w.entry_id AND l.review_status='curated') AS registry_links
    FROM public.hh_coach_wisdom_catalog_v1 w
    WHERE w.coach_enabled AND w.review_status='curated' AND
      (NOT ('character_wisdom'=ANY(coalesce(w.tags,ARRAY[]::text[]))) OR
       w.tags @> ARRAY['character_wisdom','persona:' || $1::text])
    ORDER BY ('character_wisdom'=ANY(w.tags)) DESC NULLS LAST,w.entry_id LIMIT 400
  ), reactions AS (
    SELECT p.*,
      (SELECT jsonb_agg(jsonb_build_object('registry_id',l.registry_id,'weight',l.weight))
       FROM app_private.hh_coach_reaction_registry_links l WHERE l.reaction_id=p.id) AS registry_links
    FROM app_private.hh_coach_persona_reactions p
    WHERE p.persona_id=$2 AND p.review_status='curated'
    ORDER BY p.id LIMIT 80
  )
  SELECT coalesce((SELECT jsonb_agg(nodes) FROM nodes),'[]'::jsonb) AS nodes,
         coalesce((SELECT jsonb_agg(edges) FROM edges),'[]'::jsonb) AS edges,
         coalesce((SELECT jsonb_agg(entries) FROM entries),'[]'::jsonb) AS entries,
         coalesce((SELECT jsonb_agg(reactions) FROM reactions),'[]'::jsonb) AS reactions`

async function readRegistry(config,actor,personaId) {
  const persona=getCoachPersona(personaId)
  if(!config||typeof config!=='object'||!actor?.id||!persona||unavailableUntil.get(config)>Date.now())return null
  const personaKey=persona.id==='genie'?'samir':persona.id
  try{
    const data=await transaction(config,actor,async db=>{
      await db.query("SET LOCAL statement_timeout='1200ms'")
      return (await db.query(query,[personaKey,persona.id])).rows[0]
    })
    return data?{...data,personaId:persona.id,personaKey}:null
  }catch(error){
    if(error?.code==='42P01')unavailableUntil.set(config,Date.now()+300000)
    return null
  }
}

function registryHints(data,input) {
  // Existing user turns are advisory context. Assistant text never establishes
  // a client topic. No inferred hint is written into the shared memory.
  const previous=(Array.isArray(input.turns)?input.turns:[])
    .filter(turn=>turn?.role==='user'&&typeof turn.content==='string').slice(-2)
  const contextIds=previous.flatMap(turn=>classifyCoachLifeContext(data.nodes,{
    locale:input.locale,message:turn.content,
  }).map(hint=>hint.id))
  return classifyCoachLifeContext(data.nodes,{locale:input.locale,message:input.message,contextIds,edges:data.edges})
}

export async function readCoachLifeWisdom(config,actor,{personaKey,locale,message,turns,mode='all'}={}) {
  const input={locale,message,turns}
  const desired=classifyWisdomRequest(input)
  if(!desired||coachingBrainSafety(input)||coachingBrainBoundary(input))return null
  const data=await readRegistry(config,actor,personaKey==='samir'?'genie':personaKey)
  if(!data)return null
  const hints=registryHints(data,input)
  // A known requested topic is a constraint, not a weaker ranking hint.
  // Other contextual domains must not replace the person's explicit topic.
  const entries=Array.isArray(data.entries)?data.entries.filter(row=>!desired.topic||row?.topic===desired.topic):[]
  return rankCoachLifeWisdom(entries,hints,{personaKey:data.personaKey,locale,mode,turns,safeToOffer:true})[0]||null
}

export async function readCoachLifeBundle(config,actor,personaId,input,directive={}) {
  directive=directive||{}
  if(!input||input.authoritativeNoAdvice||coachingBrainSafety(input)||coachingBrainBoundary(input))return null
  const policy=coachDialoguePolicy(input)
  const wisdomRequest=classifyWisdomRequest(input)
  if(policy.noAdvice||policy.personalExample||directive.personalExample||directive.personality?.concise||
      directive.courseScenarioFirst&&!directive.courseScenarioActive)return null
  if(!wisdomRequest&&!['substantive_reply','emotion_shared','uncertainty','hesitation'].includes(policy.conversationAct))return null
  if(wisdomRequest&&wisdomRequest.preferredType!=='aphorism')return null
  const data=await readRegistry(config,actor,personaId)
  if(!data)return null
  const hints=registryHints(data,input)
  const entries=Array.isArray(data.entries)?data.entries.filter(row=>!wisdomRequest?.topic||row?.topic===wisdomRequest.topic):[]
  return selectCoachLifeBundle({...data,entries},hints,{locale:input.locale,personaId:data.personaId,personaKey:data.personaKey,
    mode:'all',safeToOffer:true,turns:input.turns||[],allowQuestion:directive.allowQuestion===true,
    allowAction:directive.canOfferAction===true,allowHumor:directive.personality?.humorAllowed===true,
    allowWisdom:Boolean(wisdomRequest),voice:directive.personality?.voice})
}

export async function withCoachLifeCheckpoint(config,actor,checkpoint,input) {
  if(!checkpoint?.openingProgress?.completed||checkpoint.openingProgress.declined||
      checkpoint.openingProgress.pendingNameCorrection||checkpoint.profileProgress||typeof checkpoint.guidance!=='string')return checkpoint
  // Both transports call this same private catalog reader. The existing browser
  // still binds the returned cue to its own connection/turn and next generation.
  const bundle=await readCoachLifeBundle(config,actor,input?.personaId,input)
  const hint=coachLifeBundleGuidance(bundle,620-checkpoint.guidance.length)
  return hint?{...checkpoint,guidance:checkpoint.guidance+hint}:checkpoint
}
