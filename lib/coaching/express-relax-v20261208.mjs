import {deepRestInstruction,deepRestScript} from './express-deep-rest.mjs'
import {CAESAR_MINI_LESSON} from './caesar-mini-relax.mjs'
import {expressDialogueTimingInstruction,EXPRESS_RELAX_LIVE_TIMING,EXPRESS_TURN_REACTION_RULE} from './express-dialogue-timing.mjs'
import {coachEmotionalReflectionInstruction} from '../holistic-support/empathy-mind.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {readRelaxTensionNote,tensionChange} from './relax-tension-rating.mjs'
import {expressRelaxScript} from './express-relax-scripts.mjs'
import {expressRelaxImmersionInstruction} from './express-relax-journey.mjs'
import {EXPRESS_RELAX_ARTS} from './express-relax-arts.mjs'
import {expressAttunementText,EXPRESS_ATTUNEMENT_RULE} from './express-relax-attunement.mjs'
import {currentExpressProtocolFromNote,currentNativeMiniProtocolFromNote} from './express-relax-protocol-identity.mjs'
import {livingRelaxInstruction} from './living-relax-personality.mjs'
import {selectLivingCoachSupportCue} from './living-coach-context-library.mjs'
import {readExpressRelaxCursor} from './express-relax-resume.mjs'

// Public editorial content, not entitlement, a clinical claim or verified progress.
// Genie is the current catalog identity of the original Samir character.
const T=(en,ru,es)=>Object.freeze({en,ru,es})
const lesson=(coachId,methodId,title,description,insight,cue,fields)=>Object.freeze({
 id:'express_relax_'+coachId,coachId,methodId,title,description,insight,cue,fields:Object.freeze(fields),durationSeconds:EXPRESS_RELAX_LIVE_TIMING.durationSeconds
})
export const EXPRESS_RELAX_ID='express-relax'
export const EXPRESS_RELAX_VERSION='hh-express-relax-v4'
export const EXPRESS_RELAX_LESSONS=Object.freeze(EXPRESS_RELAX_ARTS.map(art=>lesson(art.id,art.method,T(...art.title),T(...art.desc),T(...art.insight),art.cue,art.fields)))
export const EXPRESS_RELAX_DURATION_SECONDS=EXPRESS_RELAX_LESSONS.reduce((sum,row)=>sum+row.durationSeconds,0)
export function expressRelaxLesson(coachId){
 return EXPRESS_RELAX_LESSONS.find(row=>row.coachId===coachId&&PUBLIC_COACH_PERSONA_IDS.includes(coachId))||null
}
// Native Mini may admit standalone Caesar without altering the course catalogue.
export const nativeMiniRelaxLesson=coachId=>coachId==='caesar'?CAESAR_MINI_LESSON:expressRelaxLesson(coachId)
const artCopy=key=>Object.fromEntries(EXPRESS_RELAX_ARTS.map(art=>[art.id,art[key]]))
const openingCopy=artCopy('opening')
const offerCopy=artCopy('offer')
const localizedCopy=(copy,coachId,locale)=>expressRelaxLesson(coachId)&&['en','ru','es'].includes(locale)?copy[coachId][['en','ru','es'].indexOf(locale)]:null
export const expressRelaxOpening=(coachId,locale)=>localizedCopy(openingCopy,coachId,locale)
// New dialogue opening is separate: the historical private v1/v2 template and greeting assets keep their exact original wording.
const dialogueTopics=artCopy('topic')
export function expressRelaxDialogueOpening(coachId,locale){
 const attuned=expressAttunementText(coachId,locale,'welcome')
 if(attuned)return attuned
 const original=expressRelaxOpening(coachId,locale),topic=localizedCopy(dialogueTopics,coachId,locale)
 if(!original||!topic)return null
 const consent=locale==='ru'?'Готовы начать?':locale==='es'?'¿Quieres empezar?':'Are you ready to begin?'
 const proposal=locale==='ru'?'Сегодня я предлагаю исследовать такую тему: '+topic+'. Согласны?':locale==='es'?'Hoy propongo explorar este tema: '+topic+'. ¿Te parece bien?':'Today I would like us to explore '+topic+'. Are you happy to explore that together?'
 return original.endsWith(consent)?original.slice(0,-consent.length)+proposal:null
}
export const expressRelaxProposal=(coachId,locale)=>localizedCopy(offerCopy,coachId,locale)
// Character-specific purpose after readiness; does not change greeting assets.
const contactBridge=artCopy('bridge')
export const expressRelaxContactBridge=(coachId,locale)=>localizedCopy(contactBridge,coachId,locale)
export const expressRelaxBaselineInvitation=locale=>({en:'If you wish, privately rate the intensity of the state you want to work with from zero to ten on the screen; there is no need to say the number aloud.',ru:'Если хотите, оцените на экране интенсивность состояния, с которым хотите поработать, от нуля до десяти. Называть число вслух не нужно.',es:'Si quieres, valora en privado la intensidad del estado de cero a diez en la pantalla; no hace falta decir el número en voz alta.'}[locale]||null)


 // Editorial lenses for the seven Express coaches. These are AI character values,
 // not claims of human biography, clinical experience or historical quotations.
 const reflectionLenses=Object.freeze({
  mira:'Self-loyalty, care and inner strength: notice the wish for a pace that makes room for the person, and distinguish receiving support from having to carry everything alone. Grounding is an invitation, not a demand.',
  harry:'Friendly, grounded lightness: listen to the person\'s actual preference, explain how a very small optional effort can contrast with rest, and never demand bravery or a change in mood. No force, sustained contraction or performance.',
  sofia:'Dignity, sincere connection and self-respect: honor the stated feeling or preference without judging it. Offer a perspective of kindness that leaves the person free to feel differently; never infer relationship motives.',
  alex:'Clarity and proportionate effort: explicitly suspend mental work, planning and problem solving for this brief interval. The mind can be off duty without needing to feel empty or achieve clarity.',
  merlin:'Meaning, perspective and freedom of attention: distinguish noticing a thought from having to resolve it. Offer a spacious, grounded perspective; one metaphor only if it illuminates the actual reply, never prophecy.',
  genie:'Imagination, possibility and autonomy: recognize the wish beneath the stated neutral preference and find room for one small ordinary source of comfort. No magic promises, forced optimism or humor in distress.',
  max:'Confident warrior archetype: strength need not be held continuously. Reflect the preference for releasing unnecessary muscular effort; use only an optional nonviolent armor metaphor, never motivational challenges or planning.'
 })
 export function expressRelaxReflectionInstruction(coachId,locale,{nonpersonal=false,supportContext=null}={}){
  const row=expressRelaxLesson(coachId),lens=reflectionLenses[coachId]
  if(!row||!lens||!['en','ru','es'].includes(locale))return null
  const contextCue=nonpersonal?selectLivingCoachSupportCue(coachId,locale,supportContext):null
  return [
   'PERSONAL COACH REFLECTION PHASE (before choosing the practice, distinct from clarification and permission).',
   'Use this coach’s own lens: '+lens,
   'In the selected language, offer two short natural sentences: first reflect one actual understood and verified detail of the immediately preceding reply; then share one tentative, relevant observation through your own coaching values and approach, or a concise piece of practical wisdom. Use first-person perspective such as in my approach, not a fabricated human memory, biography, feeling or years of practice. Do not simply repeat a choice or give generic praise. Convey the meaning of the understood neutral preference and why your own approach may be relevant; do not read answer categories, use canned lists, or turn the reflection into a quiz. The insight must make sense in the context of the actual reply; vary the wording, never recite a bank line mechanically.',
   nonpersonal?(contextCue?'Optional contextual plain perspective, adapt or omit; never add a second wisdom line: '+contextCue.text:'If no verified support preference is available, offer no catalog wisdom; acknowledge the skip or uncertainty when it occurs and keep the observation brief.'):'A possible editorial idea, only if relevant: '+row.insight[locale],
   'Invite the participant to accept, disagree or skip the perspective, and listen. If they disagree, thank them, do not defend your interpretation, adapt to the expressed preference. Do not treat agreement with the perspective as consent to practice. Do not offer diagnosis, advice about private circumstances, or promises. Do not repeat the aphorism later.',
   nonpersonal?'NONPERSONAL: use only the current session’s verified neutral exercise preferences; no inferred emotional or health labels, real personal details, private history, restored answers or scores. If an answer is skipped, say so gently and do not invent a preference. If unclear, repair once before offering a perspective.':'AUTHORIZED PERSONAL MODE ONLY: ground the tentative observation in the client’s own verified words, never invent facts or feelings. Respect their right to correct it. Keep all existing private authorization and consent requirements.'
  ].join(' ')
 }

export function expressRelaxGuidance(coachId,locale,{nonpersonal=false,compactExpress=nonpersonal,deepRest=false}={}){
 const row=nonpersonal&&compactExpress?nativeMiniRelaxLesson(coachId):expressRelaxLesson(coachId)
 if(!row||!['en','ru','es'].includes(locale)||coachId==='caesar'&&!['ru','en'].includes(locale))return null
 if(nonpersonal&&compactExpress)return [
  (coachId==='caesar'?'STANDALONE ANTI-STRESS MINI / ':'EXPRESS RELAX '+EXPRESS_RELAX_VERSION+' / ')+row.id+' / '+row.methodId+'.',
  deepRest?deepRestInstruction(coachId,locale):expressDialogueTimingInstruction({coachId}),
  EXPRESS_TURN_REACTION_RULE,
  coachId==='caesar'?'Caesar: calm dignified authority, gentle respect and permission to rest without having to prove anything. No orders, heroic challenges, pressure, lists of options or questions before the warm welcome and authorial perspective.':expressRelaxImmersionInstruction(coachId),
  livingRelaxInstruction(coachId,locale),
  'NONPERSONAL MODE: A reflection is not a new fact. No private history, personal health information, diagnosis or clinical promise.',
  EXPRESS_ATTUNEMENT_RULE,
  coachId!=='caesar'?'CONTACT: '+expressRelaxDialogueOpening(coachId,locale)+' FIRST TURN ONLY: introduce your own method and approach in plain language as in the authored welcome, then invite the client to begin. The invitation is the only question in this turn. Do not ask about mood, feelings, personal circumstances or preferences before an explicit affirmative reply to this invitation. Wait; silence or uncertainty is not consent. After verified readiness, warmly acknowledge what the person actually said in a standalone sentence. If useful, add one short character-specific observation, without repeating the introduction or seeking agreement: '+expressAttunementText(coachId,locale,'perspective')+' Let the person know they may take their time and need not explain anything personal. Only now ask the first personal-facing question about current feelings or mood (broad neutral wording within this Free scope); ask only the current-state question: '+expressAttunementText(coachId,locale,'state')+' Wait. Do not ask a separate philosophy-resonance question. React to the actual state with a separate concrete empathic reflection and a relevant personal viewpoint from the character’s established fictional values, never a fabricated lived memory. Do not repeat the client’s words mechanically; make the transition feel like care, not an assessment. Then offer the neutral detail and wait: '+expressAttunementText(coachId,locale,'desired')+' Wait. Respond warmly to the selected detail, then ask the exact separate practice invitation: '+expressAttunementText(coachId,locale,'permission')+' Wait for real affirmative permission. After a genuine guided rest, invite feedback: '+(deepRest?(locale==='ru'?'Как вы себя сейчас чувствуете после практики?':'How are you feeling now after the practice?'):expressAttunementText(coachId,locale,'closing'))+'.':'CONTACT: '+expressRelaxDialogueOpening(coachId,locale)+' Wait for an explicit affirmative reply. Then offer the following authorial idea in one concrete sentence, adapted to what was actually said; never recite it twice: '+expressAttunementText(coachId,locale,'perspective')+' '+expressAttunementText(coachId,locale,'resonance')+' Wait. Respond directly to the verified reply or answer their actual question before the gentle state invitation; use the accepted short checkpoint or published variant: '+expressAttunementText(coachId,locale,'state')+' Wait. Reflect only its understood meaning, then offer the tentative desire and named neutral variant: '+expressAttunementText(coachId,locale,'desired')+' Wait. Accept a correction. The optional private screen rating never delays rest. Ask the exact separate practice invitation: '+expressAttunementText(coachId,locale,'permission')+' Wait for a real affirmative reply. The closing is gentle and optional: '+expressAttunementText(coachId,locale,'closing')+'.',
  'Assigned distinct live exercise: '+row.cue,
  'Authored sequence in the selected language (one short cue at a time, with real quiet pauses, interruptible): '+(deepRest?deepRestScript(coachId,locale):expressRelaxScript(coachId,locale,{nonpersonal})).join(' | '),
  'During practice no analytical questions and no required verbal response. Quiet is not an answer. The application paces guidance. Stop on actual stop or distress. No forced breathing, exercise, imagery, posture or outcome.',
  deepRest?'Nonpersonal rehearsal only. After feedback, listen and respond. The optional private rating is handled separately by first-party UI. Ask readiness to finish as the only question of a later turn, and wait for a clear affirmative. Never claim improvement, award credit, request scores aloud or assign homework.':'Nonpersonal rehearsal only. Keep both consent questions exact. Private self-rating is optional on screen, never spoken to Free. At most one optional feedback question, then a warm closing. Never claim private results or award course credit. No homework, tasks or next steps.'
 ].join(' ')
 return [
  'EXPRESS RELAX '+EXPRESS_RELAX_VERSION+' / '+row.id+' / '+row.methodId+'.',
  expressDialogueTimingInstruction({compactExpress:false}),
  expressRelaxImmersionInstruction(coachId),
  livingRelaxInstruction(coachId,locale),
  coachEmotionalReflectionInstruction(coachId,locale,{nonpersonal}),
  EXPRESS_TURN_REACTION_RULE,
  'AUTHORIAL PERSPECTIVE AFTER READINESS: '+expressRelaxContactBridge(coachId,locale)+' Ask how the perspective resonates, and react to the response before requesting state. This is your fictional editorial viewpoint, not a claim of human experience.',
  'LATER EMOTIONAL REFLECTION: after the client describes their state, listen and reflect the verified words (neutral preference only in Free mode) in your character voice before the next focus question. Do not deliver a second opening philosophy or repeat wisdom.',
  'AUTHORIZED PERSONAL MODE ONLY: the full emotional check-in and numeric baseline require authorized private mode; never apply them to Free.' ,
  'Begin with the authored coach introduction, proposed lesson topic and readiness question: '+expressRelaxDialogueOpening(coachId,locale)+' Wait for an explicit affirmative client reply; no assessment before it. Then present your authorial view, ask whether it resonates and listen. Respond to agreement or disagreement in your own style; only then ask about the client’s current state or neutral preference. Reflect what was actually understood before asking the focus. Obtain the appropriate baseline (private mode: confirmed score; Free: optional private on-screen rating without asking it aloud). Only after a separate affirmative practice reply begin the assigned exercise. Do not repeat the earlier wisdom or metaphor.',
  'REST-FIRST COURSE: relaxation is the goal, never productivity. The seven arts have an intentionally vivid beginning and a progressively quieter ending. Match the selected coach rather than using one generic meditation. No action plans, next steps, task lists, homework, walking or challenges. Give genuine quiet time after consent; do not fill silence with instructions. Nothing must improve.',
  'Assigned distinct live exercise: '+row.cue,
  'Authored sequence in the selected language (one short cue at a time, with real quiet pauses, interruptible; use only what fits the authorized practice window): '+expressRelaxScript(coachId,locale,{nonpersonal}).join(' | '),
  'Use this assigned exercise rather than replacing it with the same grounding exercise for every coach. Any shared protocol field about support means the chosen neutral exercise anchor; do not invent an answer or ask every field.',
  'Respect the existing stage windows, explicit practice permission, time limit, ability to stop, and existing safety, evidence and entitlement rules. No forced breathing, trauma work, diagnosis or outcome promises.',
  nonpersonal?'Nonpersonal rehearsal only: ask for broad exercise preferences, not real personal or health facts. Follow the existing neutral preference protocol; save only user-reviewed allowlisted preferences through that protocol. After the neutral focus and before the practice invitation, invite the participant to enter their tension score privately on screen using this invitation: '+expressRelaxBaselineInvitation(locale)+' At the end invite a comparable private rating if desired. Do not ask them to say personal scores aloud, do not infer or repeat such scores, and use only the approved protocol question wordings. Keep both consent questions exact. Never claim private results or award course credit.':'Private authorized session only: follow this ten-phase dialogue order. 1 Introduce yourself, your unique method and the topic you propose to explore today; ask if the client agrees, wait. 2 Offer your authorial perspective through your own editorial values and philosophy, not invented human experience; ask how it resonates, wait. 3 Respond to agreement or disagreement naturally and respectfully, without persuasion. 4 Only now ask how the client feels and listen. 5 Reflect one specific expressed feeling in your own manner, tentatively if uncertain; do not diagnose. 6 Ask what the client would like to work on, listen and clarify the same target only as needed. 7 Ask for the intensity of that target on the 0–10 scale and obtain the confirmed baseline before any technique offer; never infer or force a number. If the client declines measurement, respect the decision and close or continue ordinary conversation without the measured technique. 8 Explain the technique and why it fits; request separate explicit consent. 9 Guide only after consent. 10 Ask how the client feels now, reflect their actual answer, measure the same target again if willing and close. Never ask several questions in one turn. A disagreement with your worldview is welcome and is not refusal of the session or consent to technique. Briefly explain the proposed method: '+expressRelaxProposal(coachId,locale)+' Ask whether the client wants to try it, then wait for a separate affirmative response. Never start an exercise on silence, uncertainty, refusal, an app event or time pressure. After the practice, ask for the same target on the same 0–10 scale and any noticed change. If time is insufficient, close without rushing or inventing missing answers; refusal or stopping is valid. Respect reviewed protocol, verified evidence and private authorization. Never infer permission or fabricate a client answer.'
 ].join(' ')
}

// A saved result closes this *journal attempt*, never certifies course credit.
// A reviewed feedback with an unfinished before/after pair is still resumable.
export function expressRelaxNoteClosed(note){
 const tags=Array.isArray(note?.tags)?note.tags:[]
 const scores=readRelaxTensionNote(note)
 // New stage-aware entries are not closed merely by an early rating/feedback.
 // A finished dialogue with a missing after-rating is still resumable for closure.
 let cursor=null
 try{cursor=readExpressRelaxCursor(tags)}catch{return false}
 if(cursor)return cursor==='complete'&&(Boolean(currentNativeMiniProtocolFromNote(note))||!(scores?.before!=null&&scores.after===null))
 const feedback=tags.includes('express-relax-reviewed')&&['comfortable','neutral','uncomfortable'].filter(value=>tags.includes('relax-feedback-'+value)).length===1
 const paired=Boolean(scores?.topic&&scores.before!==null&&scores.after!==null)
 return paired||Boolean(feedback&&(scores?.before==null||scores.after!==null))
}

// A private journal is editable by its owner. These are self-reported reviewed
// practice notes, never provider-certified completion, medical scores or credit.
export function expressRelaxJournalProgress(entries,{complete=false}={}){
 const list=Array.isArray(entries)?entries:[]
 const lessons=EXPRESS_RELAX_LESSONS.map(lesson=>{
  const notes=list.filter(row=>row?.kind==='note'&&row.revision>=1&&Array.isArray(row.tags)&&row.tags.includes('native-practice')&&row.tags.includes('relax-preferences')&&row.tags.includes('express-relax')&&row.tags.includes(lesson.id)&&!EXPRESS_RELAX_LESSONS.some(other=>other.id!==lesson.id&&row.tags.includes(other.id))).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)))
  const reviewed=notes.find(note=>note.tags.includes('express-relax-reviewed')&&['comfortable','neutral','uncomfortable'].filter(value=>note.tags.includes('relax-feedback-'+value)).length===1)
  return {lesson,notes,currentNotes:notes.filter(note=>currentExpressProtocolFromNote(note)?.lessonId===lesson.id),reviewed:reviewed||null,feedback:reviewed?['comfortable','neutral','uncomfortable'].find(value=>reviewed.tags.includes('relax-feedback-'+value)):null}
 })
 return {complete:complete===true,count:lessons.filter(row=>row.reviewed).length,lessons}
}

// Compare one actual saved journal attempt per method. The latest saved note
// can be incomplete: never fill its missing score from an earlier attempt.
// These owner-editable self-ratings do not certify a voice session or efficacy.
export function expressRelaxJournalComparison(entries,{complete=false}={}){
 const progress=expressRelaxJournalProgress(entries,{complete})
 const rows=progress.lessons.map(({lesson,notes})=>{
  const latest=notes[0]||null
  const scores=latest?readRelaxTensionNote(latest):null
  const before=scores?.before??null,after=scores?.after??null
  return {lesson,attemptId:latest?.id??null,localDay:latest?.localDay??null,topic:scores?.topic??null,before,after,delta:scores?.topic?tensionChange(before,after):null}
 })
 return {complete:progress.complete,paired:rows.filter(row=>row.delta!==null).length,rows}
}
