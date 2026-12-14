// Only authenticated owner journal rows may enter this read-only projection.
// Assigned practice runs remain independent self-reports, never voice completion.
import {expressRelaxJournalProgress,expressRelaxLesson} from '../coaching/express-relax.mjs'
import {expressPracticeOffer,readExpressPractice} from './intelligent-daybook-express.mjs'
const day=(instant,timezone)=>{
 try{
  const dt=new Date(instant)
  if(!Number.isFinite(dt.getTime())||typeof timezone!=='string'||!timezone)return null
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(dt)
  const part=t=>parts.find(p=>p.type===t)?.value
  return part('year')+'-'+part('month')+'-'+part('day')
 }catch{return null}
}
export function assignedProgressRecords(entries){
 const rows=Array.isArray(entries)?entries:[],byId=new Map(),duplicate=new Set()
 for(const r of rows){
  if(typeof r?.id!=='string')continue
  if(byId.has(r.id))duplicate.add(r.id)
  byId.set(r.id,r)
 }
 const candidates=[],bad=new Set(),groups=new Map()
 for(const row of rows){
  if(!Array.isArray(row?.tags)||!row.tags.includes('hh-assigned-practice-v1'))continue
  if(duplicate.has(row.id)){bad.add(row.id);continue}
  try{
   const sources=row.tags.filter(t=>typeof t==='string'&&t.startsWith('src-'))
   if(sources.length!==1)throw Error('source')
   const sourceId=sources[0].slice(4),source=byId.get(sourceId)
   if(!source||duplicate.has(sourceId))throw Error('source')
   const offer=expressPracticeOffer(expressRelaxJournalProgress([source],{complete:true}))
   if(!offer||offer.sourceId!==sourceId||offer.sourceRevision!==source.revision)throw Error('offer')
   const record=readExpressPractice(row,row.id,offer)
   if(!record||!expressRelaxLesson(offer.coachId))throw Error('record')
   const list=groups.get(sourceId)||[]
   list.push(row.id);groups.set(sourceId,list)
   candidates.push({row,offer,record})
  }catch{bad.add(row.id)}
 }
 const runs=[],seen=new Set(),repeated=new Set()
 for(const {row,offer,record} of candidates){
  if(groups.get(offer.sourceId).length!==1){bad.add(row.id);continue}
  for(const run of record.runs){
   if(!['completed','stopped'].includes(run.status))continue
   const localDay=day(run.finishedAt,row.timezone)
   if(!localDay||Date.parse(run.finishedAt)<Date.parse(run.startedAt)){bad.add(row.id);continue}
   if(seen.has(run.id)){repeated.add(run.id);continue}
   seen.add(run.id)
   runs.push({id:run.id,noteId:row.id,sourceId:offer.sourceId,coachId:offer.coachId,sessionId:offer.sessionId,day:localDay,at:new Date(run.finishedAt).toISOString(),status:run.status,before:run.before,after:run.after,delta:run.before!==null&&run.after!==null?run.after-run.before:null,feedback:run.feedback})
  }
 }
 return {records:runs.filter(r=>!bad.has(r.noteId)&&!repeated.has(r.id)).sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id)),unverified:bad.size+repeated.size}
}
