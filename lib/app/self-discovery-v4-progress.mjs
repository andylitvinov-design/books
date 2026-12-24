// Versioned V6 private journal records. Skips, imagined examples and observations remain distinct.
export const V4_MARKER='HH_SELF_DISCOVERY_V6'
const versionOf=row=>row.curriculumVersion===8?8:6
const markerOf=row=>row.curriculumVersion===8?'HH_PERSONALITY_ASSESSMENT_V8':V4_MARKER
export const v4Tag=id=>(typeof id==='string'&&id.startsWith('sd8.')?'sd-v8:':'sd-v6:')+id
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const langs=['en','ru','es']
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const textOk=x=>typeof x==='string'&&x.length<=350
export function v4Steps(row){
 return row.stages.flatMap((s,i)=>[...(i===2&&s.keys.length?[{kind:'test',stage:3,id:'test'}]:[]),...s.questions.map(q=>({kind:'question',stage:i+1,id:(i+1)+'.'+q.id,question:q}))])
}
export function v4Initial(row,lang){return {version:versionOf(row),sessionId:row.id,locale:langs.includes(lang)?lang:'en',cursor:0,answers:{},test:null,insight:{observation:'',action:''},finished:false}}
export function v4Applicable(q,answers){
 if(!q.requires)return true
 const a=answers[q.requires.id]
 if(a==null)return false
 if(Array.isArray(a))return a.length>=(q.requires.minCount||1)&&!a.some(i=>(q.requires.reject||[]).includes(i))
 return Boolean(a)
}
export function v4AnswerValid(q,value){
 if(value===null)return true
 if(q.options)return Array.isArray(value)&&value.length>0&&value.length<=q.max&&new Set(value).size===value.length&&value.every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length)&&(!value.some(i=>q.exclusive?.includes(i))||value.length===1)
 return textOk(value)&&value.trim().length>0
}
export function v4Choose(q,previous,index){
 if(!q.options||!Number.isInteger(index)||index<0||index>=q.options.length)return previous
 const old=Array.isArray(previous)?previous:[]
 if(old.includes(index))return old.filter(i=>i!==index)
 if(q.max===1||q.exclusive?.includes(index))return [index]
 const next=old.filter(i=>!q.exclusive?.includes(i))
 return next.length<q.max?[...next,index]:next
}
export function v4Move(row,state,step,value,cursor){
 const answers={...state.answers}
 if(step?.kind==='question'){
  if(!v4AnswerValid(step.question,value)||value!==null&&!v4Applicable(step.question,answers))throw Error('INVALID_DISCOVERY_ANSWER')
  const changed=JSON.stringify(answers[step.id]??null)!==JSON.stringify(value)
  answers[step.id]=value
  if(changed){
   const invalidated=new Set([step.id]);for(const s of v4Steps(row))if(s.kind==='question'&&s.question.requires&&invalidated.has(s.question.requires.id)){if(Object.hasOwn(answers,s.id))answers[s.id]=null;invalidated.add(s.id)}
  }
 }
 for(const s of v4Steps(row))if(s.kind==='question'&&Object.hasOwn(answers,s.id)&&!v4Applicable(s.question,answers))answers[s.id]=null
 return {...state,answers,cursor}
}
export function v4Valid(row,state){
 const steps=v4Steps(row)
 if(!state||state.version!==versionOf(row)||state.sessionId!==row.id||!langs.includes(state.locale)||!Number.isInteger(state.cursor)||state.cursor<0||state.cursor>steps.length||typeof state.finished!=='boolean'||!plain(state.answers)||!plain(state.insight)||!textOk(state.insight.observation)||!textOk(state.insight.action))return false
 const questions=new Map(steps.filter(s=>s.kind==='question').map(s=>[s.id,s.question]))
 if(Object.entries(state.answers).some(([id,a])=>!questions.has(id)||!v4AnswerValid(questions.get(id),a)||a!==null&&!v4Applicable(questions.get(id),state.answers)))return false
 if(state.test!==null){
  const t=state.test
  if(!row.primary||!t||t.key!==row.primary.key||t.definitionVersion!==row.primary.version||typeof t.definitionId!=='string'||!t.definitionId||!uuid.test(t.runId)||!(t.instrumentLocale===state.locale||state.locale==='es'&&t.instrumentLocale==='en'))return false
  if(state.cursor!==steps.findIndex(s=>s.kind==='test')&&state.cursor!==steps.length)return false
  if(t.resultId!=null&&!uuid.test(t.resultId)||state.finished&&!t.resultId)return false
 }
 if(state.finished&&(state.cursor!==steps.length||steps.some(s=>s.kind==='question'&&(!state.test||s.stage<3)&&!Object.hasOwn(state.answers,s.id))))return false
 return true
}
export function v4Decode(entry,row){
 if(entry?.kind!=='note'||!Number.isSafeInteger(entry.revision)||entry.revision<1||!uuid.test(entry.id||'')||!Array.isArray(entry.tags)||!entry.tags.includes(v4Tag(row.id)))return null
 try{
  const marker='\n'+markerOf(row)+'\n',text=String(entry.text||''),start=text.lastIndexOf(marker)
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
export function v4Label(q,a,lang){return a==null?'':Array.isArray(a)?a.map(i=>q.options[i][lang]).join('; '):a}
export function v4Draft({row,state,entry,id,timezone,localDay}){
 if(!v4Valid(row,state)||!uuid.test(entry?.id||id||''))throw Error('INVALID_DISCOVERY_PROGRESS')
 const lang=state.locale,labels={ru:['Моё открытие','Следующий шаг'],en:['My insight','Next step'],es:['Mi descubrimiento','Próximo paso']}[lang]
 const summary=v4Steps(row).filter(s=>s.kind==='question'&&state.answers[s.id]!=null).map(s=>s.question.prompt[lang]+'\n'+v4Label(s.question,state.answers[s.id],lang))
 if(state.insight.observation)summary.push(labels[0]+': '+state.insight.observation)
 if(state.insight.action)summary.push(labels[1]+': '+state.insight.action)
 const marker=markerOf(row),json=JSON.stringify(state),budget=20000-marker.length-json.length-4
 if(budget<1)throw Error('DISCOVERY_RECORD_TOO_LARGE')
 const text=(row.title[lang]+'\n\n'+summary.join('\n\n')).slice(0,budget)+'\n'+marker+'\n'+json
 return {id:entry?.id||id,revision:entry?.revision||0,text,tags:[v4Tag(row.id),'sd-v'+versionOf(row)+(state.finished?'-complete':'-draft')],kind:'note',locale:lang,timezone,localDay,goalId:null}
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
 const p=row.primary
 if(!p)return []
 return (entries||[]).filter(e=>e.key===p.key&&e.free===true&&e.selectable===true&&e.rightsStatus==='cleared'&&!e.managedSafety&&e.definition?.key===p.key&&e.definition?.id&&e.definition.version===p.version&&e.definition.questions?.length===p.count&&(e.definition.instrumentLocale===lang||lang==='es'&&e.definition.instrumentLocale==='en')&&Number.isFinite(e.durationMinutes)&&e.durationMinutes<=4).slice(0,1)
}
export function v4Result(state,results,verify){
 const t=state?.test
 return t?(results||[]).find(r=>r?.runId===t.runId&&r.definitionId===t.definitionId&&r.definitionKey===t.key&&r.definitionVersion===t.definitionVersion&&r.instrumentLocale===t.instrumentLocale&&uuid.test(r.id||'')&&(!t.resultId||r.id===t.resultId)&&verify(r))||null:null
}
