// Read-only passport projection over server-verified course receipts. No AI, aggregate rating or historical-test completion.
export function buildV16Passports(course,battery,progress,results,{owner,verify,report}={}){
 if(!owner||typeof verify!=='function'||typeof report!=='function'||course?.number!==battery?.revision||course?.catalogRelease!==battery?.catalogRelease||battery?.locale!=='ru'||course?.instrumentLocale!=='ru')throw Error('V16_PASSPORT_AUTHORITY')
 const unique=(rows,key)=>{if(!Array.isArray(rows))throw Error('V16_PASSPORT_SHAPE');const m=new Map();for(const row of rows){const id=key(row);if(!id||m.has(id))throw Error('V16_PASSPORT_DUPLICATE');m.set(id,row)}return m}
 const byProgress=unique(progress,p=>p.placementId),byResult=unique(results,r=>r.id)
 const modules=unique(battery.modules,m=>m.id)
 const titles={stress:'Паспорт психологического состояния',relationships:'Паспорт отношений',confidence:'Паспорт личности',goals:'Паспорт самореализации'}
 if(course.modules.length!==4||modules.size!==4||course.modules.some(m=>!titles[m.id]))throw Error('V16_PASSPORT_MODULES')
 const textValue=(v)=>typeof v==='string'&&v.trim()?v:null
 const texts=(v)=>Array.isArray(v)?v.filter(s=>textValue(s)):[]
 const passports=course.modules.map(m=>{
  const bm=modules.get(m.id);if(!bm)throw Error('V16_PASSPORT_MODULE_MISSING')
  const lessons=unique(bm.lessons,l=>l.id)
  if(lessons.size!==m.lessons.length)throw Error('V16_PASSPORT_LESSONS')
  const tests=m.lessons.flatMap(l=>{
   const bl=lessons.get(l.id);if(!bl||bl.number!==l.number)throw Error('V16_PASSPORT_LESSON_MISMATCH')
   const items=unique(bl.tests,t=>t.placementId);if(items.size!==l.tests.length)throw Error('V16_PASSPORT_PLACEMENTS')
   return l.tests.map(p=>{
    const t=items.get(p.id),state=byProgress.get(p.id)
    if(!t||t.definitionKey!==p.key||!state)throw Error('V16_PASSPORT_PLACEMENT_MISMATCH')
    const receipt=state.linkedResult, result=receipt?byResult.get(receipt.id):null
    const pin=p.method.pins.find(x=>x.locale==='ru')
    const identity=Boolean(receipt&&result&&pin&&receipt.accountId===owner&&receipt.id===result.id&&receipt.runId===result.runId&&result.accountId===owner&&result.runStatus==='completed'&&result.sourceVersionId===pin.id&&result.definitionId===pin.id&&result.definitionKey===p.key&&result.definitionVersion===pin.version&&result.instrumentLocale===pin.locale&&result.translationVersion===pin.translationVersion&&result.scoringVersion===pin.scoringVersion&&result.contentHash===pin.contentHash)
    let valid=false
    if(identity)try{valid=verify(result)===true}catch{}
    const status=valid?'measured':receipt?'unverified':state.currentRunId?'in-progress':t.available===true?'not-measured':'unavailable'
    const item={placementId:p.id,definitionKey:p.key,lesson:l.number,name:t.displayName,role:p.method.role,status,available:t.available===true,retaking:valid&&Boolean(state.currentRunId),historyOutsideCourse:!receipt&&Boolean(state.historicalResult),result:null}
    if(!valid)return item
    let explanation=null
    try{explanation=report(result,'ru')}catch{}
    const sections=Array.isArray(explanation?.sections)?explanation.sections:[]
    const dimensions=result.dimensions.map(d=>{
     const matches=sections.filter(s=>s.key===d.key)
     const s=matches.length===1?matches[0]:null
     const usable=Boolean(explanation?.verified===true&&s&&s.value===d.value&&s.min===d.min&&s.max===d.max&&s.bandBasis&&s.bandBasis!=='unavailable'&&textValue(s.summary))
     return {key:d.key,label:usable?(textValue(s.construct)||textValue(s.title)||d.key):(textValue(d.sourceConstruct)||d.key),value:d.value,min:d.min,max:d.max,unit:d.unit,dimensionClass:d.dimensionClass,direction:d.direction,interpretation:usable?{summary:s.summary,band:textValue(s.band),basis:s.bandBasis,steps:texts(s.steps),limitations:texts(s.limitations),followUp:textValue(s.followUp),recommendedReview:s.recommendedReview===true}:null}
    })
    return {...item,result:{id:result.id,measurementAt:result.measurementAt,definitionId:result.definitionId,definitionVersion:result.definitionVersion,instrumentLocale:result.instrumentLocale,translationVersion:result.translationVersion,scoringVersion:result.scoringVersion,contentHash:result.contentHash,dimensions,interpretationComplete:dimensions.length>0&&dimensions.every(d=>d.interpretation!==null),note:textValue(explanation?.note),seekSupport:textValue(explanation?.seekSupport)}}
   })
  })
  return {id:m.id,title:titles[m.id],moduleTitle:m.title.ru,coverage:{configured:tests.length,measured:tests.filter(t=>t.status==='measured').length,inProgress:tests.filter(t=>t.status==='in-progress').length,unavailable:tests.filter(t=>t.status==='unavailable').length,unverified:tests.filter(t=>t.status==='unverified').length,notMeasured:tests.filter(t=>t.status==='not-measured').length,interpretationComplete:tests.filter(t=>t.result?.interpretationComplete).length},tests}
 })
 if(passports.reduce((n,p)=>n+p.tests.length,0)!==byProgress.size)throw Error('V16_PASSPORT_PROGRESS_MISMATCH')
 return {revision:course.number,catalogRelease:course.catalogRelease,passports}
}
