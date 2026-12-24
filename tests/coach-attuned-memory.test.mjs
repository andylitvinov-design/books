import test from 'node:test'
import assert from 'node:assert/strict'
import {applyReviewedAcquaintance,projectAcquaintanceProfile} from '../lib/coaching/coach-acquaintance.mjs'
import {isAcquaintanceTopicStale} from '../lib/coaching/acquaintance-v5-coverage.mjs'
import {packCoachDialogueContext} from '../lib/coaching/coach-staged-memory.mjs'
import {COACH_LIVE_PROMPT_SECTIONS,compileCoachLivePrompt,appendCoachLivePromptSection} from '../lib/coaching/coach-live-prompt.mjs'
import {ACQUAINTANCE_COACH_CONTEXT_FIELDS,selectAcquaintanceCoachFacts,isAcquaintanceCoachContextItem} from '../lib/coaching/coach-acquaintance-context.mjs'
import {withCoachContext} from '../lib/coaching/context-cloud-messages.mjs'
const recordedAt='2026-12-07T12:00:00Z'
const now=Date.parse(recordedAt)
const profile=values=>applyReviewedAcquaintance(null,{expectedRevision:0,protocolId:'profile-review',recordedAt,shareApproved:true,
 changes:Object.entries(values).map(([field,value],i)=>({field,value,quote:value,status:'confirmed',turnId:'review-'+i}))})
const currentRows=record=>projectAcquaintanceProfile(record,{allowedFields:ACQUAINTANCE_COACH_CONTEXT_FIELDS,shareApproved:true})
 .filter(row=>!isAcquaintanceTopicStale(row.id,row.recordedAt,now))
const items=rows=>selectAcquaintanceCoachFacts(rows).map(row=>({kind:'preferences',sourceKind:'client_preference',acquaintanceField:row.id,text:row.id.replaceAll('_',' ')+': '+row.value}))

test('reviewed needs, boundaries and support outrank earlier canonical identity fields',()=>{
 const values=Object.fromEntries(ACQUAINTANCE_COACH_CONTEXT_FIELDS.map(id=>[id,'Reviewed '+id]))
 const rows=currentRows(profile(values))
 assert.equal(rows[0].id,'preferred_name')
 const selected=selectAcquaintanceCoachFacts(rows)
 assert.deepEqual(selected.map(row=>row.id),['boundaries','current_needs','support_preferences','communication_preferences','conversation_style','current_concerns'])
 assert.equal(selected.every(row=>row.value===values[row.id]),true)
 assert.equal(selectAcquaintanceCoachFacts(rows.toReversed()).length,6)
 assert.deepEqual(selectAcquaintanceCoachFacts(rows.toReversed()),selected)
 assert.deepEqual(selectAcquaintanceCoachFacts(null),[])
})
test('selection never recovers hidden, stale, cleared or unreviewed values',()=>{
 const record=profile({boundaries:'No planning questions yet.',current_needs:'Some quiet.',support_preferences:'Please listen.'})
 assert.deepEqual(selectAcquaintanceCoachFacts(projectAcquaintanceProfile(record,{allowedFields:ACQUAINTANCE_COACH_CONTEXT_FIELDS,shareApproved:false})),[])
 const cleared=applyReviewedAcquaintance(record,{expectedRevision:1,protocolId:'profile-correction',recordedAt,shareApproved:true,
 changes:[{field:'boundaries',status:'cleared',value:'',quote:'Please forget this.',turnId:'clear-1'}]})
 const rows=projectAcquaintanceProfile(cleared,{allowedFields:ACQUAINTANCE_COACH_CONTEXT_FIELDS,shareApproved:true})
  .filter(row=>!isAcquaintanceTopicStale(row.id,row.recordedAt,now+86400000))
 assert.deepEqual(selectAcquaintanceCoachFacts(rows).map(row=>row.id),['support_preferences'])
 assert.deepEqual(selectAcquaintanceCoachFacts(rows.map(row=>({...row,source:'model_guess'}))),[])
 const selected=selectAcquaintanceCoachFacts(rows.map(row=>({...row,quote:'PRIVATE_QUOTE',protocolId:'PRIVATE_PROTOCOL',turns:['PRIVATE_TRANSCRIPT']})))
 assert.doesNotMatch(JSON.stringify(selected),/PRIVATE_/)
})
test('the final 1200-byte packet retains a short recap and whole RU/EN/ES needs and boundaries',()=>{
 const recap={kind:'prior_session',sourceKind:'reviewed_coaching_protocol',text:'Reviewed prior session: chose a calmer pace.'}
 for(const values of [
  {boundaries:'Без советов.',current_needs:'Хочу быть услышанным.',support_preferences:'Один вопрос за раз.'},
  {boundaries:'No advice.',current_needs:'I need to be heard.',support_preferences:'One question at a time.'},
  {boundaries:'Sin consejos.',current_needs:'Necesito que me escuchen.',support_preferences:'Una pregunta cada vez.'}
 ]){
  const selected=items(currentRows(profile(values)))
  const packet=packCoachDialogueContext([...selected,recap],{prioritizePrior:true,prioritizeBoundary:true})
  assert.deepEqual(packet.items,[selected[0],recap,...selected.slice(1)])
  assert.ok(Buffer.byteLength(JSON.stringify(packet),'utf8')<=1200)
 }
})
test('a long reviewed boundary is never silently shortened to fit around a recap',()=>{
 const boundary='я'.repeat(340)+'; но без советов и без вопросов о семье.'
 const selected=items(currentRows(profile({boundaries:boundary,current_needs:'Тишина.',support_preferences:'Слушать.'})))
 assert.equal(selected[0].text,'boundaries: '+boundary)
 assert.ok(selected[0].text.length>220)
 const recap={kind:'prior_session',sourceKind:'reviewed_coaching_protocol',text:'ы'.repeat(230)}
 const packet=packCoachDialogueContext([...selected,recap],{prioritizePrior:true,prioritizeBoundary:true})
 assert.deepEqual(packet.items,selected)
 assert.ok(Buffer.byteLength(JSON.stringify(packet),'utf8')<=1200)
 assert.equal(packet.items[0].text,'boundaries: '+boundary)
 const messages=[{role:'system',content:'Coach policy'},{role:'user',content:'Продолжим.'}]
 const delivered=withCoachContext(messages,packet)
 assert.equal(delivered.length,messages.length+2)
 assert.ok(delivered.at(-2).content.includes(boundary))
 assert.doesNotMatch(delivered.at(-2).content,/acquaintanceField/)
 assert.deepEqual(packCoachDialogueContext([...selected,recap],{prioritizePrior:true}).items,[recap,...selected.slice(1)])
})
test('an identical trailing runtime block is idempotent within its own section only',()=>{
 const sections=Object.fromEntries(COACH_LIVE_PROMPT_SECTIONS.map(row=>[row.key,[row.key+' authored text']]))
 const block='One owned instruction.\nSecond complete line.'
 sections.scenario=[block,'long protected '+'x'.repeat(13000)]
 const base=compileCoachLivePrompt(sections)
 const once=appendCoachLivePromptSection(base,'tools',block)
 assert.notEqual(once,base)
 assert.equal(appendCoachLivePromptSection(once,'tools',block),once)
 assert.ok(once.includes(sections.scenario[1]))
 assert.notEqual(appendCoachLivePromptSection(once,'tools',block+' Extra qualifier.'),once)
})

test('long values require a valid server-owned acquaintance projection tag',()=>{
 const messages=[{role:'user',content:'Continue.'}]
 const valid={kind:'preferences',sourceKind:'client_preference',acquaintanceField:'boundaries',text:'boundaries: '+'a'.repeat(300)}
 const packet=item=>({version:2,purpose:'coaching_dialogue',items:[item]})
 assert.equal(isAcquaintanceCoachContextItem(valid),true)
 assert.equal(withCoachContext(messages,packet(valid)).length,3)
 for(const patch of [{acquaintanceField:undefined},{acquaintanceField:'raw_transcript'},{acquaintanceField:'current_needs'},
  {sourceKind:'saved_life_plan'},{kind:'goals'},{text:'boundaries: '+'a'.repeat(401)},{text:'boundaries: '}]){
  const invalid={...valid,...patch}
  assert.equal(isAcquaintanceCoachContextItem(invalid),false)
  if(invalid.text.length>240)assert.equal(withCoachContext(messages,packet(invalid)),messages)
 }
 const untagged={kind:'preferences',sourceKind:'client_preference',text:'boundaries: '+'a'.repeat(100)}
 const recap={kind:'prior_session',sourceKind:'reviewed_coaching_protocol',text:'Latest reviewed recap.'}
 assert.equal(packCoachDialogueContext([untagged,recap],{prioritizePrior:true,prioritizeBoundary:true}).items[0],recap)
})
