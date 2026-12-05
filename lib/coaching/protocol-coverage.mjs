// Read-only audit. Does not grant access, seed, publish or alter client records.
export function coverage({authored,drafts,heads,validate,mutableScope=()=>false}) {
 const key=(id,release)=>JSON.stringify([id,release])
 const source=new Map(), expected=new Map(), draftScopes=new Map(), installed=new Map()
 const add=(map,k,v)=>{if(map.has(k))throw Error('PROTOCOL_COVERAGE_DUPLICATE_SCOPE');map.set(k,v)}
 const row=(t)=>({sessionId:t.sessionId,releaseId:t.releaseId,sourceVersion:t.templateVersion,schemaVersion:t.schemaVersion,fields:t.fields.length,stages:t.stages.length,fieldIds:t.fields.map(f=>f.id),stageIds:t.stages.map(s=>s.id),locales:['en','ru','es'],programId:t.programId??null,variant:t.variant??null,coachId:t.coachId??null,guide:t.guide??null,durationSeconds:t.durationSeconds})
 // Only Studio-editable localized properties and the assigned publication version may differ.
 function signature(t){
  const {templateVersion,stages,fields,...rest}=t
  const clean=(v)=>Array.isArray(v)?v.map(clean):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,clean(v[k])])):v
  return JSON.stringify(clean({...rest,stages:stages.map(({label,...s})=>s),fields:fields.map(({label,question,additionalQuestions,...f})=>({...f,...(additionalQuestions===undefined?{}:{additionalQuestions:additionalQuestions.map(({text,...q})=>q)})}))}))
 }
 for(const entry of authored){
  const t=validate(entry.template),k=key(t.sessionId,t.releaseId)
  const versions=source.get(k)||new Map()
  add(versions,t.templateVersion,t);source.set(k,versions)
  if(entry.current)add(expected,k,t)
 }
 for(const template of drafts){const t=validate(template),k=key(t.sessionId,t.releaseId);if(source.has(k))throw Error('PROTOCOL_COVERAGE_DRAFT_COLLISION');add(draftScopes,k,t)}
 for(const head of heads)add(installed,key(head.session_id,head.release_id),head)
 const rows=[]
 for(const [k,t] of expected){
  const head=installed.get(k)
  if(!head){rows.push({...row(t),status:'missing-head',publishedVersion:null});continue}
  let status='invalid-head',publishedSchema=null
  try{
   const payload=validate(head.payload)
   publishedSchema=payload.schemaVersion
   if(payload.sessionId!==t.sessionId||payload.releaseId!==t.releaseId||payload.templateVersion!==head.version)status='identity-mismatch'
   else if(mutableScope(t.sessionId,t.releaseId)){status='catalog-review-separate'}
   else {
    const schemas=[...source.get(k).values()].filter(s=>s.schemaVersion===payload.schemaVersion)
    status=!schemas.some(s=>signature(s)===signature(payload))?'incompatible-schema':payload.schemaVersion!==t.schemaVersion?'previous-schema':'compatible'
   }
  }catch{}
  rows.push({...row(t),status,publishedVersion:head.version,publishedSchema})
 }
 for(const [k,t] of draftScopes)rows.push({...row(t),status:installed.has(k)?'unexpected-draft-head':'draft-not-admitted',publishedVersion:installed.get(k)?.version??null,
  // Authored draft questions only. Never include client records, provider credentials or raw registry payloads.
  draftStages:t.stages.map(({id,label,from,to})=>({id,label,from:from??null,to:to??null})),
  draftFields:t.fields.map(({id,stageId,kind,label,question,requiresConsent,pairedWith,ratingTarget,optional,sourceField,dimension,min,max,choices,additionalQuestions})=>({id,stageId,kind,label,question,requiresConsent:requiresConsent??null,pairedWith:pairedWith??null,ratingTarget:ratingTarget??null,optional:optional===true,sourceField:sourceField??null,dimension:dimension??null,min:min??null,max:max??null,choices:choices??null,additionalQuestions:(additionalQuestions||[]).map(({id,text})=>({id,text}))}))
 })
 for(const [k,h] of installed)if(!expected.has(k)&&!draftScopes.has(k)){
  const known=source.has(k)
  rows.push({sessionId:h.session_id,releaseId:h.release_id,sourceVersion:null,schemaVersion:null,fields:null,stages:null,fieldIds:[],stageIds:[],locales:[],status:known?'historical-head':'unknown-head',publishedVersion:h.version})
 }
 return {rows,summary:rows.reduce((a,r)=>{a[r.status]=(a[r.status]||0)+1;return a},{})}
}
