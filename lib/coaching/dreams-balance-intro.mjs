// Separate scope for the original 20-minute wheel. The text option is explicitly
// self-guided, not a Gemini session. No provider, payment or new data store.
import {CLARITY_DAY_ONE_VERSION,clarityDayOneScenario} from './clarity-scenario-releases/bodies/e34310f2021251f98faf07041f4429941ed429ba4773d9cc9d3b528c38e70362/coaching/clarity-day-one-scenario.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
export const DREAMS_INTRO_ID='dreams_balance_intro_v1'
export const DREAMS_INTRO_VERSION='hh-dreams-balance-intro-v1-20261210'
export const DREAMS_INTRO_REVIEW='hh-dreams-balance-intro-reviewed-text-v1'
export const DREAMS_INTRO_SOURCE_RELEASE='clarity-20261130-timing'
export const DREAMS_INTRO_SOURCE_VERSION='hh-clarity-day-one-v6'
export const DREAMS_INTRO_SECONDS=1200
const L=(en,ru,es)=>Object.freeze({en,ru,es})
export const DREAMS_INTRO_TOPIC=Object.freeze({id:DREAMS_INTRO_ID,title:L('Dreams Coaching · Life balance','Dreams Coaching · Жизненный баланс','Dreams Coaching · Equilibrio vital'),description:L('Explore the eight areas of your life and choose a priority.','Исследуйте восемь сфер жизни и выберите приоритет.','Explora ocho áreas de tu vida y elige una prioridad.')})
const locales=['ru','en','es']
export const DREAMS_INTRO_COPY=Object.freeze({
 ru:Object.freeze({intro:'Колесо баланса · самостоятельный текстовый режим, не разговор с ИИ.',start:'Начинаю самостоятельную сессию',yes:'Да',map:'Карта отражает мою оценку',summary:'Я проверил(а) свои ответы',confirm:'Подтверждаю ответ',skip:'Пропустить',skipped:'Пропущено',finishQuestion:'Готовы завершить эту сессию?',finish:'Да, готов(а) завершить',thanks:'Спасибо за эту работу!'}),
 en:Object.freeze({intro:'Life balance · self-guided text, not an AI conversation.',start:'Begin self-guided session',yes:'Yes',map:'The map reflects my ratings',summary:'I have reviewed my answers',confirm:'Confirm answer',skip:'Skip',skipped:'Skipped',finishQuestion:'Are you ready to finish this session?',finish:'Yes, I am ready to finish',thanks:'Thank you for this reflection!'}),
 es:Object.freeze({intro:'Equilibrio vital · texto autónomo, no una conversación con IA.',start:'Iniciar sesión autónoma',yes:'Sí',map:'El mapa refleja mis valoraciones',summary:'He revisado mis respuestas',confirm:'Confirmar respuesta',skip:'Omitir',skipped:'Omitido',finishQuestion:'¿Deseas terminar esta sesión?',finish:'Sí, deseo terminar',thanks:'¡Gracias por esta reflexión!'})
})
export function dreamsIntroHref(locale,coach){
 return locales.includes(locale)&&PUBLIC_COACH_PERSONA_IDS.includes(coach)?'/'+locale+'/coaching/sessions?coach='+encodeURIComponent(coach)+'&entry=dreams-intro':null
}
export function dreamsIntroRequested(query){
 const v=typeof query?.getAll==='function'?query.getAll('entry'):query?.entry
 return (Array.isArray(v)?v:[v]).includes('dreams-intro')
}
export function dreamsIntroQuery(query){
 if(!query||typeof query!=='object')return null
 const entries=typeof query.entries==='function'?[...query.entries()]:Object.entries(query),values=new Map()
 for(const [k,v] of entries){if(!['coach','entry','hh_resume','auth'].includes(k)||values.has(k)||typeof v!=='string')return null;values.set(k,v)}
 if(values.get('entry')!=='dreams-intro'||!PUBLIC_COACH_PERSONA_IDS.includes(values.get('coach'))||
   (values.has('hh_resume')&&values.get('hh_resume')!=='my-coach-action')||(values.has('auth')&&!['failed','cancelled'].includes(values.get('auth'))))return null
 return {coachId:values.get('coach')}
}
const mandatory=new Set(['situation','impact','balance_consent','balance_review','priority','needs','reviewed_summary'])
const controls={balance_consent:'yes',balance_review:'map',reviewed_summary:'summary'}
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const equal=(a,b)=>a===b||(a!==null&&b!==null&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k])))
export function dreamsIntroScenario(locale){
 if(!locales.includes(locale)||CLARITY_DAY_ONE_VERSION!==DREAMS_INTRO_SOURCE_VERSION)return null
 const body=clarityDayOneScenario(locale)
 if(body.version!==DREAMS_INTRO_SOURCE_VERSION)return null
 const fields=body.fields.filter(f=>f.stage!=='contact'&&f.id!=='homework_consent').map(f=>({
  id:f.id,label:f.question,question:f.question,stage:f.progressStage,kind:Object.hasOwn(controls,f.id)?'control':f.id.startsWith('outer_')?'rating':'text',
  required:mandatory.has(f.id)||f.id.startsWith('outer_'),...(f.id.startsWith('outer_')||f.id==='balance_review'?{requiresConsent:'balance_consent'}:{})
 }))
 if(fields.length!==20||fields.filter(f=>f.kind==='rating').length!==8)return null
 return {id:DREAMS_INTRO_ID,version:DREAMS_INTRO_VERSION,sourceRelease:DREAMS_INTRO_SOURCE_RELEASE,sourceVersion:body.version,durationSeconds:DREAMS_INTRO_SECONDS,title:DREAMS_INTRO_TOPIC.title[locale],description:DREAMS_INTRO_TOPIC.description[locale],stages:body.stages.filter(s=>s.id!=='contact'),fields}
}
export function dreamsIntroControlValue(field,locale){return DREAMS_INTRO_COPY[locale]?.[controls[field?.id]]??null}
export function dreamsIntroFieldValue(field,value,locale){
 if(!field||typeof value!=='string'||!DREAMS_INTRO_COPY[locale])return null
 if(field.kind==='control')return value===dreamsIntroControlValue(field,locale)?value:null
 if(field.kind==='rating')return /^(?:10|[0-9])$/.test(value)?value:null
 const text=value.trim()
 if(!text||Object.values(DREAMS_INTRO_COPY[locale]).includes(text)||text.length>1200||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(text))return null
 return text
}
export function dreamsIntroCanFinish(locale,answers){
 const s=dreamsIntroScenario(locale),t=DREAMS_INTRO_COPY[locale]
 return Boolean(s&&plain(answers)&&Object.keys(answers).every(id=>s.fields.some(f=>f.id===id))&&s.fields.every(f=>{
  const v=answers[f.id];return v===undefined||v===''?!f.required:dreamsIntroFieldValue(f,v,locale)===v
 })&&answers.balance_consent===t.yes&&answers.balance_review===t.map&&answers.reviewed_summary===t.summary)
}
export function dreamsIntroBlueprint(locale){
 const s=dreamsIntroScenario(locale);if(!s)return null
 const checkpoints=s.fields.map(f=>({id:f.id,label:f.label,question:f.question,kind:f.kind==='rating'?'rating':f.id==='balance_consent'?'consent':'text',progressStage:f.stage,scenarioVersion:DREAMS_INTRO_VERSION,priority:f.required?'core':'optional',...(f.requiresConsent?{requiresConsent:f.requiresConsent}:{})}))
 return {id:s.id,version:s.version,durationSeconds:s.durationSeconds,mode:'coaching',checkpoints,additionalCheckpoints:checkpoints,stages:s.stages.map(st=>({id:st.id,label:st.label,fields:checkpoints.filter(f=>f.progressStage===st.id).map(f=>f.id)}))}
}
const assistant=content=>({role:'assistant',content,mode:'offline'})
const user=content=>({role:'user',content})
const match=(row,role,content)=>row?.role===role&&row.content===content&&row.interim!==true&&row.unanswered!==true&&row.recognitionUncertain!==true&&(role==='assistant'?row.mode==='offline'&&row.interrupted!==true:row.mode===undefined)
const fail=()=>{throw Error('MY_COACH_PROTOCOL_INVALID')}
export function dreamsIntroReviewedTurns(locale,answers){
 if(!dreamsIntroCanFinish(locale,answers))fail()
 const s=dreamsIntroScenario(locale),t=DREAMS_INTRO_COPY[locale],turns=[assistant(t.intro),user(t.start)]
 for(const f of s.fields){
  const value=answers[f.id]
  if(!value){turns.push(assistant(f.question),user(t.skip),assistant(t.skipped));continue}
  turns.push(assistant(f.question),user(value))
  if(f.kind!=='control')turns.push(assistant(t.confirm+' — '+value),user(t.confirm))
 }
 turns.push(assistant(t.finishQuestion),user(t.finish),assistant(t.thanks))
 return turns
}
export function deriveDreamsIntroReview(turns,locale){
 const s=dreamsIntroScenario(locale),t=DREAMS_INTRO_COPY[locale]
 if(!s||!Array.isArray(turns)||turns.length>100||!match(turns[0],'assistant',t.intro)||!match(turns[1],'user',t.start))return null
 let i=2;const events=[],answers={}
 for(const f of s.fields){
  const q=i,value=turns[i+1]?.content
  if(!match(turns[i],'assistant',f.question)||!match(turns[i+1],'user',value))return null
  if(value===t.skip&&match(turns[i+2],'assistant',t.skipped)){
   if(f.required)return null
   answers[f.id]='';events.push({fieldId:f.id,status:'skipped_by_client',turnIndex:null,quote:'',revision:events.length+1,binding:{questionTurnIndex:q,skipTurnIndex:i+1}});i+=3;continue
  }
  if(dreamsIntroFieldValue(f,value,locale)!==value||f.requiresConsent&&answers[f.requiresConsent]!==t.yes)return null
  if(f.kind!=='control'&&(!match(turns[i+2],'assistant',t.confirm+' — '+value)||!match(turns[i+3],'user',t.confirm)))return null
  answers[f.id]=value;events.push({fieldId:f.id,status:'confirmed',turnIndex:i+1,quote:value,revision:events.length+1,binding:{questionTurnIndex:q,confirmationTurnIndex:f.kind==='control'?i+1:i+3}})
  i+=f.kind==='control'?2:4
 }
 if(i+3!==turns.length||!match(turns[i],'assistant',t.finishQuestion)||!match(turns[i+1],'user',t.finish)||!match(turns[i+2],'assistant',t.thanks)||!dreamsIntroCanFinish(locale,answers))return null
 return {version:DREAMS_INTRO_REVIEW,courseSessionId:DREAMS_INTRO_ID,events}
}
export function normalizeDreamsIntroReview(review,turns,locale){
 const lang=locale||locales.find(l=>match(turns?.[0],'assistant',DREAMS_INTRO_COPY[l].intro))
 const expected=deriveDreamsIntroReview(turns,lang)
 if(!expected||!equal(expected,review))fail()
 return expected
}
export function dreamsIntroArchiveProtocol({id,personaId,locale,startedAt,completedAt,durationSeconds,answers}){
 if(!PUBLIC_COACH_PERSONA_IDS.includes(personaId))fail()
 const turns=dreamsIntroReviewedTurns(locale,answers)
 return {id,personaId,locale,courseSessionId:DREAMS_INTRO_ID,courseScenarioVersion:DREAMS_INTRO_VERSION,turnLayout:'chronological',startedAt,completedAt,durationSeconds,turns,courseFieldReview:deriveDreamsIntroReview(turns,locale)}
}
// Use only on a server-validated, owner-scoped read-back archive.
export function dreamsIntroCompletedRecord(record){
 if(record?.courseSessionId!==DREAMS_INTRO_ID||record.courseScenarioVersion!==DREAMS_INTRO_VERSION||record.provenance!=='client_reviewed_dialogue'||typeof record.savedAt!=='string'||!Number.isFinite(Date.parse(record.savedAt))||record.turnLayout!=='chronological'||record.templateVersion!==undefined||record.dialogueRelease!==undefined||record.courseRunId!==undefined)return false
 try{return Boolean(normalizeDreamsIntroReview(record.courseFieldReview,record.turns,record.locale))}catch{return false}
}
