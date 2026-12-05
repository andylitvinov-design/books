import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { authoredProtocolTemplates } from '../lib/coaching/protocol-template-seed.mjs'
import { clarityCourseBatchPending, courseBatchCopy, courseBatchDecisions, courseBatchDecisionText } from '../lib/coaching/course-batch-review.mjs'
import { deriveClarityRelayReview } from '../lib/coaching/coach-course-protocol-schema.mjs'
import { createCoachDraftQueue } from '../lib/personal-coaching/protocol-draft-queue.mjs'
import { coachProtocolCanAppend } from '../lib/personal-coaching/protocol-capture.mjs'

const panel=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
const callbacks=panel.slice(panel.indexOf('  function clarityBatchStillBound('),panel.indexOf('  function queuePrivateDraft('))
const template=authoredProtocolTemplates().find(row=>row.current&&row.template.sessionId==='clarity_day_1').template
const fields=(template.schemaVersion==='hh-clarity-day-one-v8-measured'?['needs','why','goal']:['situation','feelings','impact']).map(id=>template.fields.find(f=>f.id===id))
const quotes=['I see changes in my schedule','I feel calmer with time','I need time to prepare']
function scenario(){
 const ref=current=>({current}),clock={accountId:'owner',runId:'run',protocolId:'archive',visitId:'visit',coachId:'mira',day:1,status:'active'}
 const common={visitId:clock.visitId,coachId:clock.coachId}
 const source=[{role:'assistant',authorPersonaId:'mira',content:fields[0].question.en,...common},
   {role:'user',content:fields.map((f,i)=>f.label.en+': '+quotes[i]).join('; '),...common}]
 const sent=[]
 let release
 const queue=createCoachDraftQueue(async(revision,value)=>{
   sent.push({revision,value})
   if(!await new Promise(resolve=>{release=resolve}))return null
   return {saved:true,id:clock.protocolId,revision}
 })
 const vm={clarityBatchRef:ref(null),turnsRef:ref(source),autoSaveQueueRef:ref(queue),
   relayClockRef:ref(clock),draftMountedRef:ref(true),autoSaveRef:ref(true),protocolSaveSnapshotRef:ref(null),
   protocolOwnerRef:ref(clock.accountId),protocolIdRef:ref(clock.protocolId),activeCourseRunId:clock.runId,personaId:'mira',
   protocolSaved:false,protocolSaving:false,protocolSaveLocked:false,clarityCourseDay:()=>1,courseReviewInvalid:false,courseGate:null,courseGateRequired:false,
   selectedCourseId:template.sessionId,selectedClarityTemplate:template,clarityPinnedVersion:template.schemaVersion,dialogueRelease:template.releaseId,
   openingProgress:{completed:true,declined:false},conversationLang:'en',effectiveCourseReview:null,clarityCourseBatchPending,
   courseBatchCopy,courseBatchDecisions,courseBatchDecisionText,coachProtocolCanAppend,
   setClarityBatch:()=>{},setTurns:()=>{},queuePrivateDraft:rows=>{queue.offer({protocol:{id:clock.protocolId,turns:rows}});return true}}
 const actual=runInNewContext(callbacks+'\n;({offerClarityBatch,submitClarityBatch})',vm)
 const finish=async(ok=true)=>{await new Promise(resolve=>setImmediate(resolve));release(ok)}
 return {vm,clock,source,sent,finish,offer:()=>actual.offerClarityBatch(source),
   submit:(action,choices)=>actual.submitClarityBatch(vm.clarityBatchRef.current,action,choices)}
}

test('Clarity offers a review only after S00 for the active, pinned, signed-in relay visit',async()=>{
 const h=scenario()
 h.vm.openingProgress.completed=false;assert.equal(h.offer(),false)
 h.vm.openingProgress.completed=true
 for(const change of [{accountId:'other'},{runId:'other'},{protocolId:'other'},{visitId:'other'},{coachId:'max'},{status:'paused'},{status:'time_limit'}]){
   h.vm.relayClockRef.current={...h.clock,...change};assert.equal(h.offer(),false)
 }
 h.vm.relayClockRef.current=h.clock
 assert.equal(h.offer(),true)
 h.vm.relayClockRef.current={...h.clock,visitId:'other'}
 await h.submit('confirm');assert.equal(h.sent.length,0)
 h.vm.relayClockRef.current={...h.clock,status:'paused'}
 await h.submit('individual')
 assert.equal(h.vm.clarityBatchRef.current,null)
 assert.equal(h.vm.turnsRef.current,h.source)
 assert.equal(h.sent.length,0)
})

test('mixed Clarity decisions wait for the same owner receipt and retry a failed checkpoint without changing the revision or transcript',async()=>{
 const h=scenario()
 assert.equal(h.offer(),true)
 const choices=fields.map((f,i)=>({fieldId:f.id,decision:['confirm','correct','skip'][i],...(i===1?{value:'I feel ready to talk'}:{})}))
 h.vm.relayClockRef.current={...h.clock,status:'paused'}
 const first=h.submit('review',choices)
 assert.equal(h.vm.turnsRef.current,h.source)
 await h.finish(false);await first
 assert.equal(h.vm.clarityBatchRef.current.error,true)
 assert.equal(h.vm.turnsRef.current,h.source)
 const retry=h.submit('retry')
 await h.finish();await retry
 assert.deepEqual(h.sent[1],h.sent[0])
 const saved=h.vm.turnsRef.current
 assert.equal(saved.length,4)
 assert.equal(saved.at(-1).visitId,h.clock.visitId)
 assert.equal(saved.at(-1).unanswered,undefined)
 const review=deriveClarityRelayReview(template.sessionId,saved,-1,template.releaseId,template)
 assert.deepEqual(review.events.map(e=>e.fieldId),fields.map(f=>f.id))
 assert.deepEqual(review.events.map(e=>e.status),['confirmed','confirmed','skipped_by_client'])
})
