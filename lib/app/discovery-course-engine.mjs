// Shared immutable curriculum engine. Admission and result authority stay server-side.
function freeze(v){if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v)}return v}
export function compileCourseRevision(revision,catalog,policy={}){
 const {errorPrefix='DISCOVERY',revisionSchema=catalog.revisionSchema,legacyPrefix=null}=policy
 const need=(ok,code)=>{if(!ok)throw Error(errorPrefix+'_'+code)}
 need(revision?.schema===revisionSchema&&Number.isSafeInteger(revision.number)&&revision.number>=1&&Array.isArray(revision.placements),'INVALID_REVISION')
 const methods=new Map(catalog.methods.map(m=>[m.key,m]))
 const lessons=catalog.modules.flatMap(m=>m.lessons), lessonNumbers=new Set(lessons.map(l=>l.number))
 const slots=new Map((legacyPrefix?catalog.methods.map(m=>({id:legacyPrefix+m.key,key:m.key})):catalog.slots).map(s=>[s.id,s.key]))
 need(methods.size===catalog.methods.length&&lessonNumbers.size===lessons.length&&slots.size===(legacyPrefix?catalog.methods.length:catalog.slots.length),'INVALID_CATALOG')
 need(revision.placements.length===slots.size,'RETAIN_CATALOG')
 const ids=new Set(),order=new Set()
 const all=revision.placements.map(p=>{
  need(p&&Object.keys(p).sort().join(',')==='enabled,id,key,lesson,order,tier','INVALID_PLACEMENT')
  const m=methods.get(p.key)
  need(m&&slots.get(p.id)===p.key&&!ids.has(p.id),'UNKNOWN_OR_DUPLICATE_METHOD')
  need(Number.isInteger(p.lesson)&&lessonNumbers.has(p.lesson)&&Number.isInteger(p.order)&&p.order>=1&&p.order<=1000&&typeof p.enabled==='boolean'&&['A','B'].includes(p.tier),'INVALID_PLACEMENT')
  if(!legacyPrefix)need(['assessment','practice','reflection','coaching'].includes(m.kind)&&Number.isInteger(m.questionCount)&&m.questionCount>=0&&(m.kind==='assessment'?Array.isArray(m.pins):m.questionCount===0&&typeof m.instructions==='object'),'INVALID_ACTIVITY')
  const position=p.lesson+':'+p.order
  need(!order.has(position),'DUPLICATE_ORDER')
  ids.add(p.id);order.add(position)
  return {...p,method:m}
 })
 const active=all.filter(p=>p.enabled)
 const modules=catalog.modules.map(m=>({...m,lessons:m.lessons.map(l=>{
  const activities=active.filter(p=>p.lesson===l.number).sort((a,b)=>a.order-b.order)
  return legacyPrefix?{...l,tests:activities}:{...l,activities,tests:activities.filter(p=>p.method.kind==='assessment')}
 })}))
 const tests=legacyPrefix?active:active.filter(p=>p.method.kind==='assessment')
 const totals={tests:tests.length,questions:tests.reduce((s,p)=>s+p.method.questionCount,0)}
 if(!legacyPrefix){totals.activities=active.length;totals.lessons=lessons.length;totals.modules=modules.length}
 return freeze({number:revision.number,...(legacyPrefix?{}:{courseId:catalog.courseId,title:catalog.title}),modules,all,active,totals})
}

export function editCourseRevision(current,expectedNumber,changes,catalog,policy={}){
 const {errorPrefix='DISCOVERY'}=policy
 const need=(ok,code)=>{if(!ok)throw Error(errorPrefix+'_'+code)}
 compileCourseRevision(current,catalog,policy)
 need(current.number===expectedNumber&&current.number<Number.MAX_SAFE_INTEGER,'STALE_REVISION')
 need(Array.isArray(changes)&&changes.length>0&&changes.length<=current.placements.length,'INVALID_CHANGES')
 const next=current.placements.map(p=>({...p})),byId=new Map(next.map(p=>[p.id,p])),seen=new Set()
 for(const change of changes){
  need(change&&typeof change==='object'&&Object.keys(change).every(k=>['id','enabled','lesson','order','tier'].includes(k))&&Object.keys(change).length>1,'INVALID_CHANGE')
  const p=byId.get(change.id);need(p&&!seen.has(p.id),'UNKNOWN_OR_DUPLICATE_CHANGE');seen.add(p.id);Object.assign(p,change)
 }
 need(next.some((p,i)=>['enabled','lesson','order','tier'].some(k=>p[k]!==current.placements[i][k])),'NO_CHANGE')
 const revision={schema:current.schema,number:current.number+1,placements:next}
 compileCourseRevision(revision,catalog,policy);return freeze(revision)
}

export function courseActivityCoverage(lesson,completedIds,availableIds){
 const configured=(lesson.activities||lesson.tests).map(p=>p.id),measured=new Set(completedIds),available=new Set(availableIds)
 const covered=configured.filter(id=>measured.has(id)).length
 const outstanding=configured.filter(id=>!measured.has(id)&&available.has(id)).length
 return {configured:configured.length,covered,outstanding,unavailable:configured.length-covered-outstanding,complete:configured.length>0&&covered===configured.length,canAdvance:outstanding===0}
}

// A course outline describes the curriculum. Only the authenticated battery
// tells the participant which editions can actually be started.
export function discoveryCourseProgress(snapshot){
 const tests=new Map(snapshot.battery.modules.flatMap(m=>m.lessons.flatMap(l=>l.tests)).map(test=>[test.placementId,test]))
 const progress=new Map(snapshot.enrolled?snapshot.progress.map(p=>[p.placementId,p]):[])
 const available=a=>{
  if(a.kind!=='assessment')return true
  const test=tests.get(a.id)
  return Boolean(!a.held&&test?.requestedLanguageAvailable&&test.preferredEditionId&&test.editions.some(e=>
   e.status==='available'&&e.locale===snapshot.locale&&e.definitionId===test.preferredEditionId))
 }
 const completed=a=>progress.get(a.id)?.completed===true
 const lessons=snapshot.outline.modules.flatMap(m=>m.lessons).map(lesson=>{
  const admitted=lesson.activities.filter(available)
  const availableIds=admitted.map(a=>a.id),completedIds=lesson.activities.filter(completed).map(a=>a.id)
  const coverage=courseActivityCoverage(lesson,completedIds,availableIds)
  // A retake keeps its last confirmed score until a new result is verified.
  const drafts=admitted.filter(a=>a.kind==='assessment'&&progress.get(a.id)?.currentRunId).map(a=>a.id)
  const action=drafts.length?'resume':coverage.canAdvance?coverage.covered?'review':'unavailable':coverage.covered?'resume':'open'
  return {lesson,availableIds,completedIds,coverage,drafts,action}
 })
 const activities=lessons.flatMap(l=>l.lesson.activities)
 const availableTests=activities.filter(a=>a.kind==='assessment'&&available(a)).length
 const coverage=courseActivityCoverage({activities},lessons.flatMap(l=>l.completedIds),lessons.flatMap(l=>l.availableIds))
 const next=snapshot.enrolled?(lessons.find(l=>l.drafts.length)||lessons.find(l=>l.action==='resume')||lessons.find(l=>l.action==='open')||null):null
 return {tests,progress,available,completed,availableTests,coverage,lessons:new Map(lessons.map(l=>[l.lesson.id,l])),next}
}

export function courseStepNavigation(lesson,locale,{completedIds=[],availableIds=[],welcomed=false,activePlacementId=null,showResults=false}={}){
 const activities=lesson.activities||lesson.tests
 const [welcome,results]=({ru:['Приветствие','Результаты'],en:['Welcome','Results'],es:['Bienvenida','Resultados']})[locale]
 const done=new Set(completedIds),available=new Set(availableIds)
 const coverage=courseActivityCoverage(lesson,completedIds,availableIds)
 const steps=[{kind:'welcome',title:welcome},...activities.map(p=>({kind:p.method.kind||'assessment',placementId:p.id,title:p.method.labels?.[locale]||p.method.title,available:available.has(p.id),completed:done.has(p.id)})),{kind:'results',title:results}]
 const chosen=activities.find(p=>p.id===activePlacementId&&available.has(p.id))
 const next=chosen||activities.find(p=>available.has(p.id)&&!done.has(p.id))
 const stage=!welcomed?1:showResults&&coverage.canAdvance?steps.length:next?activities.indexOf(next)+2:steps.length
 const completed=welcomed?[1,...activities.flatMap((p,i)=>done.has(p.id)&&i+2!==stage?[i+2]:[])]:[]
 return {stage,steps,labels:steps.map(s=>s.title),completed,coverage,selectableStages:welcomed?[1,...steps.flatMap((s,i)=>s.available?[i+1]:[]),...(coverage.canAdvance?[steps.length]:[])]:[1]}
}
