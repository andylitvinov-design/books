// Install as tests/business-course-db.integration.mjs; isolated synthetic PostgreSQL only.
// Run after tests/helpers/app-db-setup.mjs using node --conditions=react-server --test.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {adminClient,assertIsolated,A,B,actor} from './helpers/app-db-setup.mjs'

const names=['20261018122353_hh_crm_owner_contacts_secure_activation_20261018.sql','20261018123830_hh_crm_contact_lifecycle.sql','20261018183403_hh_crm_followups_activity_sources_20261018.sql','20261018184529_hh_crm_phone_first_contacts_20261018.sql','20261023183700_hh_personal_coaching_sessions.sql','20261122133522_hh_my_coach_durable_protocol_archive_v1_20261122.sql','20261125144854_hh_my_coach_private_protocol_drafts_20261125.sql','20261126235950_hh_course_purchase_orders.sql']
const orderIds=['123e4567-e89b-42d3-a456-426614174100','123e4567-e89b-42d3-a456-426614174101']
const owner='246aa1a3-a371-5a83-9f4b-cd23ff027a76'
const marker='SYNTHETIC_BUSINESS_PRIVATE_TRANSCRIPT_5961'

test('verified Business orders isolate encrypted archive and independent course runs',async()=>{
 const url=new URL(assertIsolated())
 assert.equal(process.env.NODE_ENV,'development')
 assert.equal(url.username,'postgres')
 assert.equal(url.password,'synthetic-ci-admin')
 assert.equal(process.env.HH_BILLING_TEST_APPLY_PROPOSALS,'synthetic-only')
 assert.equal(process.env.HH_COURSE_CHECKOUT_SCHEMA_APPROVED,'true')
 assert.ok(!process.env.VERCEL)
 const db=await adminClient()
 try {
  for(const name of names)await db.query(await readFile(new URL('../supabase/migrations/'+name,import.meta.url),'utf8'))
  for(const id of [A,B])await db.query("insert into app.accounts(id,status,onboarding_state) values($1,'active','active') on conflict(id) do update set status='active',onboarding_state='active'",[id])
  for(let i=0;i<orderIds.length;i++)await db.query("insert into app_private.course_purchase_orders(id,account_id,owner_id,cart_hash,items,currency,total_minor,locale,notice_version,status,verified_receipt_digest,reviewed_at) values($1,$2,$3,$4,$5,'EUR',1000,'en','course-checkout-v1','paid',$6,now())",[orderIds[i],A,owner,String(i+1).repeat(64),JSON.stringify([{id:'coach-business',amountMinor:1000}]),String(i+3).repeat(64)])
  const {getAppConfig}=await import('../lib/app/config.js')
  const {businessLessonBinding,verifiedBusinessOrder,businessRepeatFingerprint}=await import('../lib/commerce/business-course-binding.mjs')
  const {readBusinessCourseLesson,listStartedBusinessCourseRuns}=await import('../lib/app/business-course-runs.js')
  const {saveMyCoachProtocol,deleteMyCoachProtocol}=await import('../lib/app/personal-coaching.js')
  const config=getAppConfig(),a=actor(),b=actor(B,'20000000-0000-4000-8000-000000000002')
  assert.deepEqual((await listStartedBusinessCourseRuns(config,a)).courses,[])
  const rows=(await db.query('select * from app_private.course_purchase_orders where id=any($1::uuid[]) order by id',[orderIds])).rows
  const first=businessLessonBinding(rows[0],A,1),second=businessLessonBinding(rows[1],A,1)
  assert.notEqual(first.protocolId,second.protocolId)
  assert.notEqual(businessRepeatFingerprint(rows[0],A),businessRepeatFingerprint(rows[1],A))
  for(let lesson=1;lesson<=8;lesson++){
   const result=await readBusinessCourseLesson(config,a,orderIds[0],lesson,false)
   assert.equal(result.binding.courseSessionId,`business_daybook_${lesson}`)
   assert.equal(result.binding.runId,orderIds[0])
   assert.equal(result.binding.protocolId,businessLessonBinding(rows[0],A,lesson).protocolId)
  }
  await assert.rejects(readBusinessCourseLesson(config,b,orderIds[0],1,false))
  await assert.rejects(verifiedBusinessOrder({query:async()=>({rows:[]})},a,orderIds[0]))
  const now=new Date().toISOString(),protocol={id:first.protocolId,personaId:'mira',locale:'en',startedAt:now,completedAt:now,durationSeconds:0,courseSessionId:first.courseSessionId,courseScenarioVersion:first.courseScenarioVersion,turns:[{role:'user',content:marker},{role:'assistant',content:'Synthetic response.'}]}
  // Two simultaneous autosaves of one paid lesson retain the same signed S00 identity.
  const paid=businessLessonBinding(rows[1],A,3)
  const {prepareDirectCoachRecovery,confirmDirectCoachRecovery}=await import('../lib/coaching/coach-session-recovery.mjs')
  const {saveCoachDraft}=await import('../lib/app/my-coach-protocol-drafts.js')
  const scope={sessionId:'123e4567-e89b-42d3-a456-426614174333',personaId:'mira',
   courseSessionId:paid.courseSessionId,courseScenarioVersion:paid.courseScenarioVersion,protocolId:paid.protocolId}
  const context={key:config.encryptionKey,actor:a,confirmed:true}
  const {challenge}=prepareDirectCoachRecovery(scope,context)
  const proof=confirmDirectCoachRecovery(scope,challenge,context)
  const headers=new Headers({'X-HH-Coach-Session-ID':scope.sessionId,'X-HH-Coach-Protocol-ID':paid.protocolId,'X-HH-Coach-Recovery':proof})
  const input={consent:true,revision:1,value:{courseSessionId:paid.courseSessionId,
   protocol:{...protocol,id:paid.protocolId,courseSessionId:paid.courseSessionId,courseScenarioVersion:paid.courseScenarioVersion}}}
  const starts=await Promise.all([saveCoachDraft(config,a,input,{headers}),saveCoachDraft(config,a,input,{headers})])
  assert.deepEqual(starts.map(result=>[result.id,result.revision]),[[paid.protocolId,1],[paid.protocolId,1]])
  const state=await readBusinessCourseLesson(config,a,orderIds[1],3,false)
  assert.equal(state.draft.id,paid.protocolId)
  assert.equal((await readBusinessCourseLesson(config,a,orderIds[0],3,false)).draft,null)
  const other=businessLessonBinding(rows[0],A,3),different={...input,value:{...input.value,protocol:{...input.value.protocol,id:other.protocolId}}}
  await assert.rejects(saveCoachDraft(config,a,different,{headers}),error=>error.code==='COACH_RECOVERY_REQUIRED')
  await assert.rejects(saveCoachDraft(config,b,input,{headers}),error=>error.code==='BUSINESS_COURSE_PURCHASE_UNAVAILABLE')
  const saved=await saveMyCoachProtocol(config,a,{consent:true,protocol})
  assert.equal(saved.saved,true)
  const again=await saveMyCoachProtocol(config,a,{consent:true,protocol})
  assert.equal(again.alreadySaved,true)
  const cipher=(await db.query('select protocol_ciphertext from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=$2',[A,first.protocolId])).rows[0]?.protocol_ciphertext
  assert.ok(cipher&&!cipher.includes(marker))
  const report=await readBusinessCourseLesson(config,a,orderIds[0],1,true)
  assert.equal(report.protocol.id,first.protocolId)
  assert.equal(report.protocol.turns[0].content,marker)
  assert.equal((await readBusinessCourseLesson(config,a,orderIds[1],1,true)).protocol,null)
  const enrollment=await listStartedBusinessCourseRuns(config,a)
  assert.deepEqual(enrollment.courses.map(c=>[c.id,c.kind,c.done,c.total,c.day,c.percent]),[[orderIds[1],'business-coaching',0,8,3,0],[orderIds[0],'business-coaching',1,8,2,12]])
  assert.deepEqual((await listStartedBusinessCourseRuns(config,b)).courses,[])
  assert.ok(!JSON.stringify(enrollment).includes(marker))
  assert.ok(!JSON.stringify(enrollment).includes(rows[0].cart_hash))
  // Erasure closes this paid lesson: retries or a forged new id cannot reopen it.
  const erasedBinding=businessLessonBinding(rows[0],A,8)
  const erased={...protocol,id:erasedBinding.protocolId,courseSessionId:erasedBinding.courseSessionId}
  await saveMyCoachProtocol(config,a,{consent:true,protocol:erased})
  await deleteMyCoachProtocol(config,a,{confirmed:true,id:erased.id})
  const erasedState=await readBusinessCourseLesson(config,a,orderIds[0],8,false)
  assert.equal(erasedState.completed,true)
  const visible=(await listStartedBusinessCourseRuns(config,a)).courses.find(course=>course.id===orderIds[0])
  assert.equal(visible.lessons[7].state,'closed')
  assert.equal(visible.done,1)
  await assert.rejects(saveMyCoachProtocol(config,a,{consent:true,protocol:erased}))
  await assert.rejects(saveMyCoachProtocol(config,a,{consent:true,protocol:{...erased,id:'123e4567-e89b-42d3-a456-426614174999'}}))
  assert.equal((await readBusinessCourseLesson(config,a,orderIds[1],8,false)).completed,false)
  await assert.rejects(saveMyCoachProtocol(config,a,{consent:true,protocol:{...protocol,courseScenarioVersion:'invalid'}}))
  await db.query("update app_private.course_purchase_orders set status='refunded' where id=$1",[orderIds[0]])
  await assert.rejects(readBusinessCourseLesson(config,a,orderIds[0],1,true))
  assert.deepEqual((await listStartedBusinessCourseRuns(config,a)).courses.map(course=>course.id),[orderIds[1]])
  await db.query("update app_private.course_purchase_orders set status='paid' where id=$1",[orderIds[0]])
 } finally { await db.end() }
})
