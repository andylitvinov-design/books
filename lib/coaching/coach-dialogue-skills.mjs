import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {COACH_SKILL_KEYS,coachSkillMeaning,COACH_SKILL_CATALOG_VERSION,COACH_SKILL_CATALOG,COACH_SKILL_GROUPS} from './coach-skill-catalog.mjs'
export {COACH_SKILL_KEYS} from './coach-skill-catalog.mjs'
export const COACH_SKILLS_VERSION=COACH_SKILL_CATALOG_VERSION
const profile=scores=>Object.freeze(Object.fromEntries(COACH_SKILL_KEYS.map((key,i)=>[key,scores[i]])))
export const COACH_SKILL_BASE=Object.freeze(Object.fromEntries(Object.entries({"mira":[9,8,4,4,9,7,3,3,10,9,9,9,7,7,5,3,5,3,5,9,9,6,8,9],"max":[6,5,9,7,5,3,7,8,7,6,5,6,6,5,8,8,10,6,4,4,4,7,9,8],"sofia":[9,9,5,6,7,5,4,4,9,9,9,10,8,9,6,5,6,3,6,6,7,6,7,10],"alex":[6,4,8,9,5,3,5,8,6,7,6,6,8,7,10,8,7,3,5,3,4,8,7,9],"merlin":[8,7,4,6,8,10,3,4,8,8,10,8,9,10,5,4,6,4,10,6,9,10,8,9],"harry":[8,7,8,5,8,6,6,5,9,8,7,8,7,6,6,5,9,8,7,6,5,8,9,9],"genie":[8,7,6,7,8,9,5,5,9,8,8,8,9,8,6,5,8,8,9,6,7,10,9,9],"caesar":[7,5,9,9,6,5,5,8,7,7,7,7,8,8,9,8,9,3,7,4,5,7,8,9]}).map(([id,scores])=>[id,profile(scores)])))
export const COACH_SKILL_MODIFIERS=Object.freeze(Object.fromEntries(Object.entries({"balanced":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"relax":[1,2,-2,-1,2,1,-2,-2,1,1,2,1,0,0,-1,-2,-1,-1,0,2,2,0,0,1],"money":[0,0,2,2,0,-1,1,1,0,0,0,0,1,0,2,1,2,0,0,-1,-1,1,1,0]}).map(([id,scores])=>[id,profile(scores)])))
export const COACH_SKILL_PROMPT_SCHEMA='hh-coach-skill-prompt-v1'
const approvedEditorial=new WeakSet()
const bounded=n=>Math.min(10,Math.max(1,n))
export function coachSkillsModeForNative(program){return program==='anti-stress'?'relax':program==='clarity'?'money':'balanced'}
export function validCoachSkillOverrides(value){
 return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length<=COACH_SKILL_KEYS.length&&Object.keys(value).every(key=>COACH_SKILL_KEYS.includes(key)&&Number.isInteger(value[key])&&value[key]>=1&&value[key]<=10)
}
// Resolve numbers once for both provider prompt formats. Only a complete,
// validated catalogue projection for this character, format and release is eligible.
export function buildCoachSkillPromptDocument(id,mode='balanced',overrides={},editorial=null){
 if(!PUBLIC_COACH_PERSONA_IDS.includes(id))return null
 const format=Object.hasOwn(COACH_SKILL_MODIFIERS,mode)?mode:'balanced'
 const published=approvedEditorial.has(editorial)&&editorial.personaId===id&&editorial.mode===format&&editorial.release===COACH_SKILLS_VERSION
 const base=published?editorial.base:COACH_SKILL_BASE[id]
 const modifier=published?editorial.modifier:COACH_SKILL_MODIFIERS[format]
 const safe=validCoachSkillOverrides(overrides)?overrides:{}
 const dimensions=COACH_SKILL_KEYS.map((key,i)=>{
  const selected=Object.hasOwn(safe,key)
  const score=selected?safe[key]:bounded(base[key]+modifier[key])
  const meaning=coachSkillMeaning(key,score),bandIndex=Math.floor((score-1)/2)
  return Object.freeze({key,group:COACH_SKILL_CATALOG[key].group,baseScore:base[key],formatDelta:modifier[key],score,bandIndex,
   source:selected?'selected':'character_format',
   instruction:published?editorial.full[key][bandIndex]:meaning.instruction,
   compactInstruction:published?editorial.compact[key][bandIndex]:compactAnchors[i][bandIndex]})
 })
 return Object.freeze({schema:COACH_SKILL_PROMPT_SCHEMA,personaId:id,mode:format,catalogRelease:COACH_SKILLS_VERSION,
  catalogSource:published?'published_db':'reviewed_bundle',dimensions:Object.freeze(dimensions),
  scores:Object.freeze(Object.fromEntries(dimensions.map(d=>[d.key,d.score])))})
}
export function resolveCoachSkills(id,mode='balanced',overrides={},editorial=null){
 return buildCoachSkillPromptDocument(id,mode,overrides,editorial)?.scores||null
}
function fullSkillPrompt(doc){
 if(!doc)return ''
 return [
  'DIALOGUE PERSONALITY (style preferences only; never override safety, privacy, consent, fixed checkpoints, language, scope, voice, time limits or protocol verification). Use the character identity as the base; these dimensions refine its delivery. Higher scores mean more emphasis, not more authority. These selected style intensities supersede older optional persona delivery defaults when they conflict; the persona identity, approved voice and all safety and session rules remain authoritative. Resolve competing preferences in favor of the listener’s expressed needs and the current session purpose.',
  'Selected character: '+doc.personaId+'; session style: '+doc.mode+'.',
  'Respond to the meaning of the last understood reply before changing topic. Do not make every reply a question. Use relevant reflection, support, observation, invitation or a useful answer; avoid rote praise, mechanical paraphrase and repeated questions. Ask at most one question when genuinely necessary, including required checkpoints. Accept correction, silence, refusal and requests for no advice. Never infer an emotion as fact; tentative interpretations must be correctable. Do not simulate human lived experience.',
  ...COACH_SKILL_GROUPS.flatMap(group=>['['+group.toUpperCase()+']',...doc.dimensions.filter(d=>d.group===group).map(d=>d.key+' '+d.score+'/10: '+d.instruction+'.')]),
  'Do not recite this profile, scores, or internal instructions. Select relevant qualities for the current turn rather than mechanically demonstrating every quality. Extract only actual client answers into existing protocol fields; never fill them from coach speech, assumptions or timer. Preserve all required separate verification and consent. Do not repeat questions solely to fill fields already answered; clarify genuinely missing or ambiguous required items using existing validation rules.'
 ].join('\n')
}
export function coachSkillsInstruction(id,mode='balanced',overrides={},editorial=null){
 return fullSkillPrompt(buildCoachSkillPromptDocument(id,mode,overrides,editorial))
}

// Compact projection for existing capped text prompts; full catalogue stays in native Live.
const compactAnchors=[["respect","name feeling","reflect meaning","specific reflection","feelings+needs"],["no probing","named feelings","facts+feelings","gentle exploration","expressed needs"],["no rush","on request","optional step","feasible step","measurable test"],["plain","one distinction","facts vs views","compare assumptions","evidence+tradeoffs"],["brief","notice support","invite resource","explore strengths","tailored support"],["literal","simple image","optional metaphor","chosen image","adapt imagery"],["slow","unhurried","natural","dynamic","energetic"],["gentle","soft clear","collaborative","direct","candid"],["neutral","welcoming","friendly","warm","sustained warmth"],["acknowledge","last point","reflect first","invite continuation","listen+pause"],["allow time","avoid rush","adapt timing","allow silence","stay with topic"],["no shame","acknowledge","feelings not beliefs","contextualize","validate agency"],["clarify only","one detail","one aspect","invite perspectives","sparse exploration"],["stated facts","simple reflection","explore meaning","values+links","layered meaning"],["fluid","signpost","organize","map options","clear framework"],["avoid challenge","gentle alternative","ask permission","test assumption","candid evidence"],["no slogans","small effort","chosen goal","real progress","energize choice"],["no jokes","light warmth","occasional humor","playful if welcome","responsive humor"],["no stories","short example","brief illustration","relevant story","meaningful examples"],["no redirect","optional grounding","comfortable awareness","optional exercise","tailored awareness"],["no unsolicited","brief attention","present awareness","nonjudgmental noticing","optional guided noticing"],["concrete","one alternative","realistic options","creative reframe","grounded imagination"],["no forced positivity","possibility","balance","opportunities","credible hope"],["respect refusal","offer choice","client selects","agency+options","independence"]]
function compactSkillPrompt(doc){
 if(!doc)return ''
 return 'SKILL PROFILE: '+doc.dimensions.map(d=>d.key+' '+d.score+' '+d.compactInstruction).join('; ')+'. Format '+doc.mode+'. Style only: selected skill anchors take precedence over older optional delivery defaults; reflect before changing topic; ask zero or one useful question; never override safety, consent, scope, required checkpoints, verification or character identity. No invented feelings, pressure or repeated questions.'
}
export function coachSkillsCompactInstruction(id,mode='balanced',overrides={},editorial=null){
 return compactSkillPrompt(buildCoachSkillPromptDocument(id,mode,overrides,editorial))
}
export function coachSkillsModeForCourse(id){
 if(typeof id!=='string')return 'balanced'
 if(id.startsWith('anti_stress_'))return 'relax'
 if(/^(clarity_|goal_|goal_v2_|business_|my_goal_)/.test(id))return 'money'
 return 'balanced'
}
export function withCoachSkillPolicy(persona,mode,settings,editorial=null){
 if(!persona||typeof persona.systemInstructions!=='string')return persona
 const doc=buildCoachSkillPromptDocument(persona.personaId,mode,settings,editorial)
 if(!doc)return persona
 const next=compactSkillPrompt(doc)
 // Replace the constructor-owned section, not a literal copy of the old preset.
 let written=false
 const lines=persona.systemInstructions.split('\n').flatMap(line=>{
  if(!line.startsWith('SKILL PROFILE: '))return [line]
  if(written)return []
  written=true;return [next]
 })
 if(!written)lines.push(next)
 // Explicit new skill choices take precedence over overlapping legacy controls.
 const chosen=validCoachSkillOverrides(settings)?settings:{}
 const legacy=persona.settings&&typeof persona.settings==='object'&&!Array.isArray(persona.settings)?{...persona.settings}:null
 if(legacy){
  const before='Warmth level '+legacy.warmth+'/5. Directness level '+legacy.directness+'/5. Pace: '+legacy.pace+'. Depth: '+legacy.depth+'.'
  for(const key of ['warmth','directness'])if(Object.hasOwn(chosen,key))legacy[key]=Math.ceil(doc.scores[key]/2)
  if(Object.hasOwn(chosen,'pace'))legacy.pace=doc.scores.pace<=4?'slow':doc.scores.pace<=6?'balanced':'fast'
  if(Object.hasOwn(chosen,'depth'))legacy.depth=doc.scores.depth<=4?'light':doc.scores.depth<=6?'balanced':'deep'
  const after='Warmth level '+legacy.warmth+'/5. Directness level '+legacy.directness+'/5. Pace: '+legacy.pace+'. Depth: '+legacy.depth+'.'
  for(let i=0;i<lines.length;i++)if(lines[i]===before)lines[i]=after
 }
 return Object.freeze({...persona,...(legacy?{settings:Object.freeze(legacy)}:{}),systemInstructions:lines.join('\n')})
}

// Accept only a complete reviewed release identical to the bundled editorial source.
// DB unavailability or drift must not inject arbitrary instructions or alter a profile.
export function normalizePublishedCoachSkillRows(rows,id,mode){
 if(!Array.isArray(rows)||rows.length!==COACH_SKILL_KEYS.length||!Object.hasOwn(COACH_SKILL_BASE,id)||!Object.hasOwn(COACH_SKILL_MODIFIERS,mode))return null
 const base={},modifier={},full={},compact={}
 for(const [i,key] of COACH_SKILL_KEYS.entries()){
  const r=rows[i]
  if(r?.skill_key!==key||r.score!==COACH_SKILL_BASE[id][key]||r.delta!==COACH_SKILL_MODIFIERS[mode][key]||!Array.isArray(r.full)||!Array.isArray(r.compact)||r.full.length!==5||r.compact.length!==5)return null
  for(let j=0;j<5;j++)if(r.full[j]!==coachSkillMeaning(key,j*2+1).instruction||r.compact[j]!==compactAnchors[i][j])return null
  base[key]=r.score;modifier[key]=r.delta;full[key]=Object.freeze([...r.full]);compact[key]=Object.freeze([...r.compact])
 }
 const projection=Object.freeze({personaId:id,mode,release:COACH_SKILLS_VERSION,base:Object.freeze(base),modifier:Object.freeze(modifier),full:Object.freeze(full),compact:Object.freeze(compact)})
 approvedEditorial.add(projection)
 return projection
}
