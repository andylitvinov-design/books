import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'

// Public editorial content, not entitlement, a clinical claim or verified progress.
// Genie is the current catalog identity of the original Samir character.
const T=(en,ru,es)=>Object.freeze({en,ru,es})
const lesson=(coachId,methodId,title,description,insight,cue,fields)=>Object.freeze({
 id:'express_relax_'+coachId,coachId,methodId,title,description,insight,cue,fields:Object.freeze(fields),durationSeconds:180
})
export const EXPRESS_RELAX_ID='express-relax'
export const EXPRESS_RELAX_VERSION='hh-express-relax-v1'
export const EXPRESS_RELAX_LESSONS=Object.freeze([
 lesson('mira','external-grounding',T('My Safety','Моя опора','Mi apoyo'),
  T('Notice contact with the floor or chair.','Почувствовать опору стоп или стула.','Nota el apoyo de los pies o de la silla.'),
  T('You do not have to hold everything at once.','Не обязательно удерживать всё сразу.','No tienes que sostenerlo todo a la vez.'),
  'Warm, gentle delivery. Invite noticing the chair or floor and one neutral object; allow ordinary breathing and a quiet pause. Offer an external anchor instead of body focus.', ['anchor','observation']),
 lesson('sofia','self-compassion',T('My Heart','Моё сердце','Mi corazón'),
  T('A moment of emotional acceptance and kindness.','Минута принятия и доброты к себе.','Un momento de aceptación y amabilidad.'),
  T('You can be kind to yourself without fixing every feeling.','Можно быть к себе бережнее, не исправляя каждое чувство.','Puedes tratarte con amabilidad sin corregir cada emoción.'),
  'Soft, accepting delivery. Invite an ordinary neutral posture and a simple general phrase of kindness, for example “I can give myself a moment of care.” Do not require touch, disclosure, or a positive emotion.', ['support_phrase','observation']),
 lesson('max','gentle-muscle-release',T('My Strength','Моя сила','Mi fuerza'),
  T('Release a little muscular effort.','Мягко отпустить мышечное усилие.','Suelta un poco de esfuerzo muscular.'),
  T('Strength also means knowing when to let go.','Сила — это ещё и умение отпускать усилие.','La fuerza también es saber soltar el esfuerzo.'),
  'Clear, practical delivery. With permission suggest a very gentle opening and relaxing of hands, or merely imagining it, then rest shoulders if comfortable. No strong contraction, breath holding, painful movement or exercise pressure.', ['movement_choice','observation']),
 lesson('alex','mental-unloading',T('My Clarity','Моя ясность','Mi claridad'),
  T('Set aside what does not need attention now.','Отложить то, что не требует внимания сейчас.','Deja de lado lo que no requiere atención ahora.'),
  T('Not every task needs to be solved at once.','Не каждую задачу нужно решать прямо сейчас.','No es necesario resolver todas las tareas a la vez.'),
  'Concise, structured delivery. Invite imagining a neutral list, setting one item aside mentally and returning to a single simple point of attention. A pause is a valid choice; no goal pressure or personal disclosure.', ['focus_choice','observation']),
 lesson('harry','small-courage-resource',T('My Courage','Моя смелость','Mi valentía'),
  T('Return to the present and imagine a small manageable step.','Вернуться в настоящее и представить посильный шаг.','Vuelve al presente e imagina un paso manejable.'),
  T('A small step can be enough even when things feel uncertain.','Даже в неопределённости достаточно маленького шага.','Un paso pequeño puede ser suficiente ante la incertidumbre.'),
  'Friendly and encouraging delivery. Notice one neutral object, then optionally imagine a simple everyday manageable step such as standing or opening a window; no revisiting fears or traumatic memories. Return to the room.', ['resource_choice','observation']),
 lesson('genie','pleasant-sensory-imagery',T('My Joy','Моя радость','Mi alegría'),
  T('Explore a neutral or pleasant sensory detail.','Заметить нейтральную или приятную деталь.','Explora un detalle sensorial neutro o agradable.'),
  T('There can be room for a little enjoyment without denying difficulty.','Можно оставить немного места радости, не отрицая сложности.','Puede haber espacio para disfrutar sin negar las dificultades.'),
  'Warm, light storytelling, never magical promises. Offer a neutral or pleasant everyday image, color or sound; an ordinary object is an equally valid alternative. Notice one comfortable sensory detail; never insist on joy.', ['sensory_choice','observation']),
 lesson('merlin','quiet-observation',T('My Inner Silence','Моя внутренняя тишина','Mi silencio interior'),
  T('Observe passing thoughts without struggling with them.','Наблюдать мысли, не вступая с ними в борьбу.','Observa los pensamientos sin luchar contra ellos.'),
  T('A thought can be noticed without following it.','Мысль можно заметить, не следуя за ней.','Puedes notar un pensamiento sin seguirlo.'),
  'Low, calm, measured and reflective delivery. Invite a neutral external sound or ordinary visual point, allow thoughts to pass without suppressing them, and return gently to that point. Leave real pauses; eyes can stay open.', ['attention_anchor','observation'])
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
