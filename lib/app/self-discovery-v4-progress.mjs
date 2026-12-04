// Versioned private journal records. Skips are not observations or test results.
export const V4_MARKER='HH_SELF_DISCOVERY_V4'
export const v4Tag=id=>'sd-v4:'+id
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export function v4Steps(row){
 return row.stages.flatMap((s,i)=>[...(i===2&&s.keys.length?[{kind:'test',stage:3,id:'test'}]:[]),...s.questions.map(q=>({kind:'question',stage:i+1,id:(i+1)+'.'+q.id,question:q}))])
}
export function v4Initial(row,lang){return {version:4,sessionId:row.id,locale:['en','ru','es'].includes(lang)?lang:'en',cursor:0,answers:{},test:null,finished:false}}
export function v4AnswerValid(q,value){
 if(value===null)return true
 if(q.options)return Array.isArray(value)&&value.length>0&&value.length<=q.max&&new Set(value).size===value.length&&value.every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length)
 return typeof value==='string'&&value.trim().length>0&&value.length<=350
}
export function v4Valid(row,state){
 const steps=v4Steps(row)
 if(!state||state.version!==4||state.sessionId!==row.id||!['en','ru','es'].includes(state.locale)||!Number.isInteger(state.cursor)||state.cursor<0||state.cursor>steps.length||typeof state.finished!=='boolean'||!state.answers||typeof state.answers!=='object'||Array.isArray(state.answers))return false
 const questions=new Map(steps.filter(s=>s.kind==='question').map(s=>[s.id,s.question]))
 if(Object.entries(state.answers).some(([id,a])=>!questions.has(id)||!v4AnswerValid(questions.get(id),a)))return false
 if(state.test!==null){
  const t=state.test
  if(!t||!row.stages[2].keys.includes(t.key)||typeof t.definitionId!=='string'||!t.definitionId||!uuid.test(t.runId)||t.instrumentLocale!==state.locale)return false
  if(state.cursor!==steps.findIndex(s=>s.kind==='test')&&state.cursor!==steps.length)return false
  if(t.resultId!=null&&!uuid.test(t.resultId)||state.finished&&!t.resultId)return false
 }
 if(state.finished&&(state.cursor!==steps.length||steps.some(s=>s.kind==='question'&&(!state.test||s.stage<3)&&!Object.hasOwn(state.answers,s.id))))return false
 return true
}
export function v4Decode(entry,row){
 if(entry?.kind!=='note'||!Number.isSafeInteger(entry.revision)||entry.revision<1||!uuid.test(entry.id||'')||!Array.isArray(entry.tags)||!entry.tags.includes(v4Tag(row.id)))return null
 try{
  const marker='\n'+V4_MARKER+'\n',text=String(entry.text||''),start=text.lastIndexOf(marker)
  if(start<0)return null
  const state=JSON.parse(text.slice(start+marker.length))
  return v4Valid(row,state)&&entry.locale===state.locale?state:null
 }catch{return null}
}
export function v4Latest(entries,row){
 const entry=(entries||[]).filter(e=>Array.isArray(e?.tags)&&e.tags.includes(v4Tag(row.id))).sort((a,b)=>(Date.parse(b.updatedAt||b.createdAt)||0)-(Date.parse(a.updatedAt||a.createdAt)||0)||String(b.id).localeCompare(String(a.id)))[0]
 if(!entry)return {entry:null,state:null}
 const state=v4Decode(entry,row)
 if(!state)throw Error('INVALID_DISCOVERY_PROGRESS')
 return {entry,state}
}
export function v4Draft({row,state,entry,id,timezone,localDay}){
 if(!v4Valid(row,state)||!uuid.test(entry?.id||id||''))throw Error('INVALID_DISCOVERY_PROGRESS')
 const lang=state.locale
 const summary=v4Steps(row).filter(s=>s.kind==='question'&&state.answers[s.id]!=null).map(s=>{
  const a=state.answers[s.id]
  return s.question.prompt[lang]+'\n'+(Array.isArray(a)?a.map(i=>s.question.options[i][lang]).join('; '):a)
 }).join('\n\n')
 const text=row.title[lang]+'\n\n'+summary+'\n'+V4_MARKER+'\n'+JSON.stringify(state)
 if(text.length>20000)throw Error('DISCOVERY_RECORD_TOO_LARGE')
 return {id:entry?.id||id,revision:entry?.revision||0,text,tags:[v4Tag(row.id),state.finished?'sd-v4-complete':'sd-v4-draft'],kind:'note',locale:lang,timezone,localDay,goalId:null}
}
export function v4Progress(row,state){
 const steps=v4Steps(row)
 const completed=[1,2,3].filter(stage=>{
  if(stage===3&&state.test)return Boolean(state.finished&&state.test.resultId)
  const group=steps.filter(s=>s.kind==='question'&&s.stage===stage)
  return group.every(s=>Object.hasOwn(state.answers,s.id))&&group.some(s=>state.answers[s.id]!=null)
 })
 return {completed,answered:steps.filter(s=>s.kind==='question'&&state.answers[s.id]!=null).length}
}
export function v4Eligible(row,entries,lang){
 return row.stages[2].keys.map(key=>(entries||[]).find(e=>e.key===key&&e.free===true&&e.selectable===true&&e.rightsStatus==='cleared'&&!e.managedSafety&&e.definition?.key===key&&e.definition?.id&&e.definition.instrumentLocale===lang&&Number.isFinite(e.durationMinutes)&&e.durationMinutes<=4)).filter(Boolean)
}
export function v4Result(state,results,verify){
 const t=state?.test
 return t?(results||[]).find(r=>r?.runId===t.runId&&r.definitionId===t.definitionId&&r.definitionKey===t.key&&r.instrumentLocale===t.instrumentLocale&&uuid.test(r.id||'')&&(!t.resultId||r.id===t.resultId)&&verify(r))||null:null
}
