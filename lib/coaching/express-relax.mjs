import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {readRelaxTensionNote,tensionChange} from './relax-tension-rating.mjs'
import {expressRelaxScript} from './express-relax-scripts.mjs'

// Public editorial content, not entitlement, a clinical claim or verified progress.
// Genie is the current catalog identity of the original Samir character.
const T=(en,ru,es)=>Object.freeze({en,ru,es})
const lesson=(coachId,methodId,title,description,insight,cue,fields)=>Object.freeze({
 id:'express_relax_'+coachId,coachId,methodId,title,description,insight,cue,fields:Object.freeze(fields),durationSeconds:180
})
export const EXPRESS_RELAX_ID='express-relax'
export const EXPRESS_RELAX_VERSION='hh-express-relax-v2'
export const EXPRESS_RELAX_LESSONS=Object.freeze([
 lesson('mira','external-grounding',T('My Ground','Моя опора','Mi apoyo'),
  T('Notice contact with the floor or chair.','Почувствовать опору стоп или стула.','Nota el apoyo de los pies o de la silla.'),
  T('You do not have to hold everything at once.','Не обязательно удерживать всё сразу.','No tienes que sostenerlo todo a la vez.'),
  'Warm, gentle delivery. Notice one neutral object and the contact of feet or seat with a surface. Allow natural breathing and quiet pauses. Offer an external anchor instead of body focus.', ['bodyArea','anchorType','noticedChange']),
 lesson('harry','gentle-muscle-release',T('My Strength','Моя сила','Mi fuerza'),
  T('Notice the difference between effort and release.','Заметить разницу между усилием и расслаблением.','Nota la diferencia entre el esfuerzo y soltarlo.'),
  T('Strength also means knowing when to let go.','Сила — это ещё и умение отпускать усилие.','La fuerza también es saber soltar el esfuerzo.'),
  'Friendly and calm confidence. With permission rest hands, or briefly contrast very light hand effort and release, then relax shoulders or jaw if comfortable. No strain, breath holding, painful movement or pressure.', ['muscleArea','releaseVariant','noticedContrast']),
 lesson('sofia','self-compassion',T('My Heart','Моё сердце','Mi corazón'),
  T('A moment of emotional acceptance and kindness.','Минута принятия и доброты к себе.','Un momento de aceptación y amabilidad.'),
  T('You can be kind to yourself without fixing every feeling.','Можно быть к себе бережнее, не исправляя каждое чувство.','Puedes tratarte con amabilidad sin corregir cada emoción.'),
  'Soft, accepting delivery. Invite an ordinary neutral posture and a simple general phrase of kindness. Allow quiet. Do not require touch, disclosure, or a positive emotion.', ['emotionLabel','supportivePhrase','feltResponse']),
 lesson('alex','mental-unloading',T('My Clarity','Моя ясность','Mi claridad'),
  T('Separate now, later, and outside your control.','Разделить «сейчас», «позже» и «вне контроля».','Distingue ahora, después y fuera de tu control.'),
  T('Not every task needs to be solved at once.','Не каждую задачу нужно решать прямо сейчас.','No es necesario resolver todas las tareas a la vez.'),
  'Concise, structured delivery. Use neutral examples to sort tasks into now, later and outside control; the now group may remain empty. No real tasks or personal disclosure in Free mode.', ['overloadTopic','postponedItem','controllableItem']),
 lesson('merlin','quiet-observation',T('My Silence','Моя тишина','Mi silencio'),
  T('Observe passing thoughts without struggling with them.','Наблюдать мысли, не вступая с ними в борьбу.','Observa los pensamientos sin luchar contra ellos.'),
  T('A thought can be noticed without following it.','Мысль можно заметить, не следуя за ней.','Puedes notar un pensamiento sin seguirlo.'),
  'Low, calm, deep, measured and reflective delivery. Use a neutral sound or object; label a thought as a thought and return to the anchor, without suppressing it. No hypnosis, dissociation or forced imagery.', ['thoughtTheme','attentionAnchor','observedExperience']),
 lesson('genie','pleasant-sensory-imagery',T('My Oasis','Мой оазис','Mi oasis'),
  T('Explore a neutral or pleasant sensory detail.','Заметить нейтральную или приятную деталь.','Explora un detalle sensorial neutro o agradable.'),
  T('There can be room for a little enjoyment without denying difficulty.','Можно оставить немного места радости, не отрицая сложности.','Puede haber espacio para disfrutar sin negar las dificultades.'),
  'Warm, light storytelling, never magical promises. Offer a neutral imagined garden, color or sound, or an ordinary object. Notice one comfortable detail; never insist on joy or personal memories.', ['resourceImageOrObject','sensoryDetail','resourceAction']),
 lesson('max','small-voluntary-action',T('My Next Step','Мой следующий шаг','Mi siguiente paso'),
  T('Imagine one small voluntary, manageable action.','Представить одно добровольное посильное действие.','Imagina una acción pequeña, voluntaria y manejable.'),
  T('A small step or rest can be enough for now.','Сейчас достаточно маленького шага или отдыха.','Un pequeño paso o descansar puede bastar por ahora.'),
  'Practical and encouraging without pressure. Use a neutral example of one tiny action such as a pause, opening a blank notebook or rest; imagine beginning it, not achieving a result. Never demand disclosure or action.', ['situation','chosenMicroAction','readinessOptional'])
])
export const EXPRESS_RELAX_DURATION_SECONDS=EXPRESS_RELAX_LESSONS.reduce((sum,row)=>sum+row.durationSeconds,0)
export function expressRelaxLesson(coachId){
 return EXPRESS_RELAX_LESSONS.find(row=>row.coachId===coachId&&PUBLIC_COACH_PERSONA_IDS.includes(coachId))||null
}
export function expressRelaxGuidance(coachId,locale,{nonpersonal=false}={}){
 const row=expressRelaxLesson(coachId)
 if(!row||!['en','ru','es'].includes(locale))return null
 return [
  'EXPRESS RELAX '+EXPRESS_RELAX_VERSION+' / '+row.id+' / '+row.methodId+'.',
  'Keep the existing ordered check-in and permission questions exact and separate. After a real affirmative practice reply, begin the first practice cue with ONE brief idea in the selected language before the exercise, adapted to the selected preference: '+row.insight[locale],
  'Assigned distinct live exercise: '+row.cue,
  'Authored sequence in the selected language (one short cue at a time, with real quiet pauses, interruptible; use only what fits the authorized practice window): '+expressRelaxScript(coachId,locale,{nonpersonal}).join(' | '),
  'Use this assigned exercise rather than replacing it with the same grounding exercise for every coach. Any shared protocol field about support means the chosen neutral exercise anchor; do not invent an answer or ask every field.',
  'Respect the existing stage windows, explicit practice permission, time limit, ability to stop, and existing safety, evidence and entitlement rules. No forced breathing, trauma work, diagnosis or outcome promises.',
  nonpersonal?'Nonpersonal rehearsal only: ask for broad exercise preferences, not real personal or health facts. Follow the existing neutral preference protocol; save only user-reviewed allowlisted preferences through that protocol. If appropriate, briefly remind the participant that they can optionally enter their tension score in the private on-screen field before practice and at the end. Do not ask them to say personal scores aloud, do not infer or repeat such scores, and do not change the exact protocol questions. Never claim private results or award course credit.':'Private authorized session only: respect existing reviewed protocol and verified evidence. Never infer permission or fabricate a client answer.'
 ].join(' ')
}

// A private journal is editable by its owner. These are self-reported reviewed
// practice notes, never provider-certified completion, medical scores or credit.
export function expressRelaxJournalProgress(entries,{complete=false}={}){
 const list=Array.isArray(entries)?entries:[]
 const lessons=EXPRESS_RELAX_LESSONS.map(lesson=>{
  const notes=list.filter(row=>row?.kind==='note'&&row.revision>=1&&Array.isArray(row.tags)&&row.tags.includes('native-practice')&&row.tags.includes('relax-preferences')&&row.tags.includes('express-relax')&&row.tags.includes(lesson.id)&&!EXPRESS_RELAX_LESSONS.some(other=>other.id!==lesson.id&&row.tags.includes(other.id))).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)))
  const reviewed=notes.find(note=>note.tags.includes('express-relax-reviewed')&&['comfortable','neutral','uncomfortable'].filter(value=>note.tags.includes('relax-feedback-'+value)).length===1)
  return {lesson,notes,reviewed:reviewed||null,feedback:reviewed?['comfortable','neutral','uncomfortable'].find(value=>reviewed.tags.includes('relax-feedback-'+value)):null}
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
