// Owner-reviewed Express journal evidence only. No voice provider or course credit.
import {EXPRESS_RELAX_LESSONS,expressRelaxLesson,expressRelaxNoteClosed} from '../coaching/express-relax.mjs'
import {relaxChatPreferenceSpec} from '../coaching/relax-chat-preferences.mjs'
import {readExpressRelaxCheckpoint} from '../coaching/native-rehearsal-reviewed-save.mjs'
import {validTensionRating} from '../coaching/relax-tension-rating.mjs'
import {validPracticeTimedSeconds} from './assigned-practice-pacer.mjs'
import {expressRelaxJournalProgress} from '../coaching/express-relax.mjs'
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const langs=['en','ru','es']
const variants={
 mira:[['Chair','Стул','Silla'],['Floor','Пол','Suelo'],['Surroundings','Окружение','Entorno']],
 harry:[['Hands','Кисти','Manos'],['Shoulders','Плечи','Hombros'],['Jaw','Челюсть','Mandíbula']],
 sofia:[['Kind phrase','Добрая фраза','Frase amable'],['Comfortable posture','Удобная поза','Postura cómoda'],['Quiet','Тишина','Silencio']],
 alex:[['Now','Сейчас','Ahora'],['Later','Позже','Después'],['Outside control','Вне контроля','Fuera de control']],
 merlin:[['Sound','Звук','Sonido'],['Visual point','Зрительная точка','Punto visual'],['Quiet','Тишина','Silencio']],
 genie:[['Color','Цвет','Color'],['Sound','Звук','Sonido'],['Ordinary object','Обычный предмет','Objeto cotidiano']],
 max:[['Pause','Пауза','Pausa'],['Open a notebook','Открыть блокнот','Abrir un cuaderno'],['Rest','Отдохнуть','Descansar']]
}
const cues={
 mira:['Notice your chosen external support. Let your breathing remain natural.','Заметьте выбранную внешнюю опору. Дышите естественно.','Nota el apoyo externo elegido. Respira naturalmente.'],
 harry:['Let the chosen area rest in a comfortable position. No effort, pain or stretching.','Позвольте выбранной области отдохнуть в удобном положении. Без усилия, боли и растягивания.','Deja descansar la zona elegida en una posición cómoda. Sin esfuerzo, dolor ni estiramientos.'],
 sofia:['Choose quiet, a comfortable posture or a kind phrase such as “I can give myself some time”. Nothing has to change.','Выберите тишину, удобную позу или добрую фразу: «Я могу дать себе немного времени». Не нужно менять чувства.','Elige silencio, una postura cómoda o una frase amable: «Puedo darme un poco de tiempo». No tienes que cambiar nada.'],
 alex:['Consider one ordinary, manageable example in your chosen category. You may leave it there without acting.','Рассмотрите один обычный, посильный пример в выбранной категории. Действовать необязательно.','Considera un ejemplo cotidiano y manejable en la categoría elegida. No necesitas actuar.'],
 merlin:['Notice the chosen neutral anchor. If a thought arises, you may return to the anchor without trying to suppress it.','Заметьте выбранный нейтральный ориентир. Если возникнет мысль, можно вернуться к нему, не подавляя мысль.','Nota el anclaje neutro elegido. Si surge un pensamiento, puedes volver al anclaje sin suprimirlo.'],
 genie:['Notice one neutral or pleasant detail of your chosen object, sound or color. Do not force imagery or feelings.','Заметьте одну нейтральную или приятную деталь выбранного предмета, звука или цвета. Не нужно вызывать образы или чувства.','Nota un detalle neutro o agradable del objeto, sonido o color elegido. No fuerces imágenes ni emociones.'],
 max:['Imagine only the beginning of your chosen tiny action or rest. Nothing needs to be done now.','Представьте только начало выбранного микродействия или отдых. Сейчас ничего делать не нужно.','Imagina solo el inicio de la pequeña acción elegida o descansar. No hace falta actuar ahora.']
}
export const EXPRESS_PRACTICE_MAX_RUNS=12
const statuses=['in_progress','completed','stopped']
const feedbacks=[null,'useful','neutral','uncomfortable']
const rating=v=>v===null||validTensionRating(v)
export function expressPracticeOffer(progress){
 if(progress?.complete!==true||!Array.isArray(progress.lessons))return null
 const all=progress.lessons.flatMap(row=>Array.isArray(row.notes)?row.notes.map(note=>({note,coachId:row.lesson?.coachId})):[])
 // Do not resurrect an older suggestion after a more recent session was stopped or declined.
 all.sort((a,b)=>String(b.note.createdAt||b.note.updatedAt).localeCompare(String(a.note.createdAt||a.note.updatedAt))||String(b.note.id).localeCompare(String(a.note.id)))
 const item=all[0];if(!item)return null
 const {note,coachId}=item,lesson=expressRelaxLesson(coachId)
 if(!lesson||!['en','ru'].includes(note.locale)||!expressRelaxNoteClosed(note))return null
 const spec=relaxChatPreferenceSpec({locale:note.locale,program:'anti-stress',courseSessionId:'anti_stress_mini'},coachId)
 const checkpoint=readExpressRelaxCheckpoint(note,spec)
 if(!checkpoint||checkpoint.cursor!=='complete')return null
 const index=id=>{const row=checkpoint.rows.find(r=>r.fieldId===id&&r.status==='candidate');return spec.fields.find(f=>f.id===id)?.options.findIndex(o=>o.value===row?.value)??-1}
 const variant=index('neutral_anchor'),feedback=index('practice_feedback'),focus=index('support_focus')
 if(index('start_permission')!==0||index('practice_permission')!==0||index('practice_followup')!==1||variant<0||variant>2||focus<0||focus>2||![0,1].includes(feedback))return null
 const {before,after}=checkpoint.tension
 if(validTensionRating(before)&&validTensionRating(after)&&after>before)return null
 return {version:1,courseId:'express-relax',sessionId:lesson.id,coachId,sourceId:note.id,sourceRevision:note.revision,variant,focus,minutes:3,sessionNumber:EXPRESS_RELAX_LESSONS.indexOf(lesson)+1}
}
export function expressPracticeView(offer,locale){
 const lesson=expressRelaxLesson(offer?.coachId),i=langs.includes(locale)?langs.indexOf(locale):0,lang=langs[i]
 if(!lesson||offer.version!==1||!variants[offer.coachId]?.[offer.variant])return null
 const variant=variants[offer.coachId][offer.variant][i]
 const prepare=['Find a comfortable position. Keep your eyes open if you prefer. You can stop at any time.','Устройтесь удобно. Можно оставить глаза открытыми. Вы можете остановиться в любой момент.','Adopta una postura cómoda. Puedes mantener los ojos abiertos y parar cuando quieras.'][i]
 const finish=['Return attention to your surroundings. There is no required result.','Верните внимание к окружающему пространству. Не нужно добиваться какого-либо результата.','Vuelve a notar tu entorno. No hay un resultado obligatorio.'][i]
 return {title:lesson.title[lang],description:lesson.description[lang],variant,steps:[prepare,variant+' · '+cues[offer.coachId][i],finish]}
}
export async function expressPracticeId(owner,offer,digest=input=>globalThis.crypto.subtle.digest('SHA-256',input)){
 if(!UUID.test(owner)||!UUID.test(offer?.sourceId))throw Error('PRACTICE_SCOPE')
 const b=new Uint8Array(await digest(new TextEncoder().encode(JSON.stringify(['hh-express-practice-v1',owner,offer.sourceId])))).slice(0,16)
 if(b.length!==16)throw Error('PRACTICE_DIGEST')
 b[6]=(b[6]&15)|128;b[8]=(b[8]&63)|128
 const h=Array.from(b,x=>x.toString(16).padStart(2,'0')).join('')
 return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)
}
const sameOffer=(a,b)=>a?.version===1&&['courseId','sessionId','coachId','sourceId','sourceRevision','variant','focus','minutes','sessionNumber'].every(k=>a[k]===b[k])
const validRun=r=>r&&(r.timedSeconds===undefined||validPracticeTimedSeconds(r.timedSeconds))&&UUID.test(r.id)&&statuses.includes(r.status)&&Number.isInteger(r.step)&&r.step>=0&&r.step<=4&&rating(r.before)&&rating(r.after)&&feedbacks.includes(r.feedback)&&typeof r.comment==='string'&&r.comment.length<=800&&typeof r.startedAt==='string'&&Number.isFinite(Date.parse(r.startedAt))&&(r.status==='in_progress'?r.finishedAt===null:r.status==='completed'?r.step===4&&Number.isFinite(Date.parse(r.finishedAt)):Number.isFinite(Date.parse(r.finishedAt)))
export const newExpressPractice=offer=>({offer:{...offer},decision:'pending',runs:[]})
export function validExpressPractice(value,offer){
 return Boolean(value&&sameOffer(value.offer,offer)&&['pending','accepted','declined'].includes(value.decision)&&Array.isArray(value.runs)&&value.runs.length<=EXPRESS_PRACTICE_MAX_RUNS&&value.runs.every(validRun)&&new Set(value.runs.map(r=>r.id)).size===value.runs.length&&
 (value.decision==='accepted'?value.runs.length>0:value.runs.length===0)&&value.runs.slice(0,-1).every(r=>r.status!=='in_progress'))
}
export function expressPracticeTransition(record,action,{id,now}={}){
 const last=record.runs.at(-1),runs=record.runs.slice()
 if(action.type==='decline'&&record.decision==='pending')return {...record,decision:'declined'}
 if(action.type==='start'&&(record.decision==='pending'||record.decision==='accepted'&&last?.status==='completed'&&last.feedback!=='uncomfortable'&&!(last.before!==null&&last.after!==null&&last.after>last.before))&&runs.length<EXPRESS_PRACTICE_MAX_RUNS&&UUID.test(id)&&!runs.some(r=>r.id===id)&&Number.isFinite(Date.parse(now))){
  return {...record,decision:'accepted',runs:[...runs,{id,status:'in_progress',step:0,before:null,after:null,feedback:null,comment:'',startedAt:now,finishedAt:null}]}
 }
 if(record.decision!=='accepted'||last?.status!=='in_progress')return null
 let next=null
 const timed=action.timedSeconds
 if(timed!==undefined&&(!validPracticeTimedSeconds(timed)||timed<(last.timedSeconds??0)))return null
 if(action.type==='checkpoint'&&last.step>=1&&last.step<=3&&timed!==undefined&&timed!==last.timedSeconds)next={...last}
 if(action.type==='advance'&&last.step<4&&rating(action.before??null))next={...last,step:last.step+1,before:last.step===0?action.before??null:last.before}
 if(action.type==='back'&&last.step>0)next={...last,step:last.step-1}
 if(action.type==='stop'&&Number.isFinite(Date.parse(now)))next={...last,status:'stopped',finishedAt:now}
 if(action.type==='finish'&&last.step===4&&rating(action.after)&&feedbacks.includes(action.feedback)&&typeof action.comment==='string'&&action.comment.length<=800&&Number.isFinite(Date.parse(now)))next={...last,status:'completed',after:action.after,feedback:action.feedback,comment:action.comment,finishedAt:now}
 if(!next)return null
 if(timed!==undefined)next={...next,timedSeconds:timed}
 runs[runs.length-1]=next;return {...record,runs}
}
const tags=offer=>['hh-assigned-practice-v1','express-relax-practice',offer.sessionId,'src-'+offer.sourceId]
export function expressPracticeDraft({id,revision,record,locale,timezone,localDay}){
 if(!UUID.test(id)||!Number.isSafeInteger(revision)||revision<0||!validExpressPractice(record,record.offer)||!langs.includes(locale))throw Error('PRACTICE_DRAFT')
 return {id,revision,kind:'note',locale,timezone,localDay,goalId:null,tags:tags(record.offer),text:JSON.stringify(record)}
}
export function readExpressPractice(entry,id,offer){
 if(entry?.id!==id||entry.kind!=='note'||entry.goalId!==null||!Number.isSafeInteger(entry.revision)||entry.revision<1||!Array.isArray(entry.tags)||JSON.stringify([...entry.tags].sort())!==JSON.stringify(tags(offer).sort()))return null
 try{const value=JSON.parse(entry.text);return validExpressPractice(value,offer)?value:null}catch{return null}
}

// Separate historic assignments from the current recommendation. All rows
// originate in a complete owner-scoped journal read; no old offer is activated.
export async function expressAssignedPracticeHistory(entries,owner,{complete=false,digest}={}){
 if(complete!==true||!Array.isArray(entries)||!UUID.test(owner))return null
 const sources=new Map()
 for(const entry of entries){const list=sources.get(entry?.id)||[];list.push(entry);sources.set(entry?.id,list)}
 const records=entries.filter(e=>Array.isArray(e?.tags)&&e.tags.includes('hh-assigned-practice-v1'))
 const rows=[],seen=new Set();let unverified=0
 for(const entry of records){
  const sourceTags=entry.tags.filter(t=>typeof t==='string'&&t.startsWith('src-'))
  const sourceId=sourceTags.length===1?sourceTags[0].slice(4):null
  const matches=sources.get(sourceId)||[]
  if(!sourceId||matches.length!==1||seen.has(sourceId)){unverified++;continue}
  const offer=expressPracticeOffer(expressRelaxJournalProgress(matches,{complete:true}))
  if(!offer){unverified++;continue}
  const id=await expressPracticeId(owner,offer,digest)
  const duplicates=records.filter(e=>e.tags.includes('src-'+sourceId)||e.id===id)
  if(duplicates.length!==1){unverified++;continue}
  const record=readExpressPractice(entry,id,offer)
  if(!record){unverified++;continue}
  seen.add(sourceId)
  if(record.decision==='declined')rows.push({id,coachId:offer.coachId,sessionNumber:offer.sessionNumber,status:'declined',at:entry.createdAt||entry.updatedAt||entry.localDay,before:null,after:null,feedback:null,comment:'',timedSeconds:null})
  for(const run of record.runs)rows.push({id:run.id,coachId:offer.coachId,sessionNumber:offer.sessionNumber,status:run.status,at:run.startedAt,before:run.before,after:run.after,feedback:run.feedback,comment:run.comment,timedSeconds:run.timedSeconds??null})
 }
 rows.sort((a,b)=>String(b.at).localeCompare(String(a.at))||String(a.id).localeCompare(String(b.id)))
 return {rows,unverified}
}
