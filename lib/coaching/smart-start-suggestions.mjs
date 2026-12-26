import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_LIVE_ID} from './new-year-dream-session.mjs'
// The visible suggestion strip is not the full catalog or an admission list.
const seasonal = row => row?.id===NEW_YEAR_DREAM_ID || row?.sessionId===NEW_YEAR_DREAM_LIVE_ID
export function smartStartQuickSuggestions(options,{context=null,recommended=null}={}){
 const eligible=options.filter(row=>row.href&&row.credits===0&&row.kind==='session')
 const contextRow=context?options.find(row=>row.sessionId===context||row.id===context):null
 // When the selected scope is stale or absent from this coach's catalogue,
 // do not substitute the default relaxation strip or a different recommendation.
 if(context&&!contextRow)return []
 const topic=contextRow?.direction??recommended?.direction??'relax'
 const exactContext=row=>Boolean(context&&(row.id===context||row.sessionId===context))
 const isSeasonal=row=>row.direction==='relax'&&seasonal(row)
 const score=row=>Number(!exactContext(row))*4+
  (topic==='relax'?(row.id==='express-relax'?0:isSeasonal(row)?1:2):0)
 return eligible.filter(row=>row!==recommended&&(row.id!==recommended?.id||row.sessionId!==recommended?.sessionId)&&
   (topic==='both'||row.direction===topic||row.direction==='both'))
  .sort((a,b)=>score(a)-score(b)).slice(0,recommended?1:2)
}
