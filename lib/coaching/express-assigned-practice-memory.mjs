// Private owner-scoped history only. Never serialize this history into a provider cue.
import {EXPRESS_RELAX_LESSONS,expressRelaxJournalProgress} from './express-relax.mjs'
import {expressPracticeOffer,expressPracticeId,readExpressPractice} from '../app/intelligent-daybook-express.mjs'
const known=new Set(EXPRESS_RELAX_LESSONS.map(lesson=>lesson.id))
const incomplete=()=>({complete:false,discomfortPracticeIds:[]})
const adverse=run=>run.status==='stopped'||run.feedback==='uncomfortable'||(run.before!==null&&run.after!==null&&run.after>run.before)
export async function mergeAssignedExpressPracticeMemory({entries,accountId,memory,isCurrent=()=>true,deriveOffer=expressPracticeOffer,deriveId=expressPracticeId,readRecord=readExpressPractice}={}){
 const validIds=ids=>Array.isArray(ids)&&ids.every(id=>known.has(id))
 if(!Array.isArray(entries)||memory?.complete!==true||!validIds(memory.discomfortPracticeIds)||memory.avoidRepeatPracticeIds!==undefined&&!validIds(memory.avoidRepeatPracticeIds)||memory.preferredPracticeIds!==undefined&&!validIds(memory.preferredPracticeIds)||!isCurrent())return incomplete()
 const byId=new Map(),seenSources=new Set(),excluded=new Set(memory.discomfortPracticeIds)
 for(const entry of entries){if(!entry?.id||byId.has(entry.id))return incomplete();byId.set(entry.id,entry)}
 for(const entry of entries){
  const tags=entry.tags
  if(!Array.isArray(tags)||!tags.some(tag=>tag==='hh-assigned-practice-v1'||tag==='express-relax-practice'))continue
  if(!isCurrent())return incomplete()
  const sources=tags.filter(tag=>typeof tag==='string'&&tag.startsWith('src-'))
  if(sources.length!==1||!tags.includes('hh-assigned-practice-v1')||!tags.includes('express-relax-practice'))return incomplete()
  const sourceId=sources[0].slice(4),source=byId.get(sourceId)
  if(!source||seenSources.has(sourceId))return incomplete()
  seenSources.add(sourceId)
  try{
   // Verify the original source, not an editable assignment's asserted identity.
   const offer=deriveOffer(expressRelaxJournalProgress([source],{complete:true}))
   if(!offer||offer.sourceId!==sourceId||!known.has(offer.sessionId))return incomplete()
   const expectedId=await deriveId(accountId,offer)
   if(!isCurrent())return incomplete()
   const record=readRecord(entry,expectedId,offer)
   if(!record)return incomplete()
   // The selector's legacy exclusion array also covers an express stop, a
   // decline, or an unfinished assigned attempt; none authorizes automatic repetition.
   if(record.decision==='declined'||record.runs.some(run=>adverse(run)||run.status==='in_progress'))excluded.add(offer.sessionId)
  }catch{return incomplete()}
 }
 // Preserve the protected selector's independently reviewed voice-history vetoes.
 // A preferred method must never override either a prior worsening or a stop.
 if(!isCurrent())return incomplete()
 const avoid=memory.avoidRepeatPracticeIds||[],blocked=new Set([...excluded,...avoid])
 const preferred=[...new Set(memory.preferredPracticeIds||[])].filter(id=>!blocked.has(id)).sort()
 return {complete:true,discomfortPracticeIds:[...excluded].sort(),...(avoid.length?{avoidRepeatPracticeIds:[...new Set(avoid)].sort()}:{}),...(preferred.length?{preferredPracticeIds:preferred}:{})}
}
