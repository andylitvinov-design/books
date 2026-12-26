import assert from 'node:assert/strict'
import {randomUUID,createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {actor,adminClient,rawAs,assertIsolated} from './app-db-setup.mjs'
import {NATIVE_COURSE_COMPLETION_DEFINITIONS as definitions,NATIVE_COURSE_COMPLETION_PINS} from '../../data/assessments/native-course-completion-v1.mjs'
import {buildNativeCourseRegistrationSql} from '../../scripts/export-native-course-registration.mjs'
import {canonicalJSON} from '../../lib/assessments/contracts.js'
import {scoreAssessment} from '../../lib/assessments/scoring.js'
import {verifiedHistoryResult} from '../../lib/assessments/verified-history.js'
import {V14_COURSE_SLOTS} from '../../lib/app/personality-v14-course.mjs'
import {v13ReceiptDraft,readV13Receipt,v13Progress} from '../../lib/app/personality-v13-progress.mjs'
import {v13JournalEditionAllowed} from '../../lib/app/personality-v13-journal-admission.mjs'
import {createDaybookJournalRepository} from '../../lib/app/daybook-journal.js'
import {openSealed} from '../../lib/app/crypto.js'

const digest=value=>'sha256:'+createHash('sha256').update(canonicalJSON(value)).digest('hex')
const values=(d,high)=>Object.fromEntries(d.questions.map((q,i)=>{
 const min=q.min??d.answerScale.min,max=q.max??d.answerScale.max
 // Published PVQ Self-direction portraits are 1 and 11. Extremes relative to
 // the other 19 portraits exercise signed/fractional canonical persistence.
 if(d.key==='pvq-21')return [q.id,([0,10].includes(i)===high)?min:max]
 const reversed=d.key==='bscs-13'&&d.scoring.dimensions[0].reverseItems.includes(q.id)
 return [q.id,(high!==reversed)?max:min]
}))

export async function verifyNativeCourseCompletion(config,repo){
 assertIsolated()
 const db=await adminClient(),learner=actor(randomUUID(),randomUUID()),outsider=actor(randomUUID(),randomUUID())
 const journal=createDaybookJournalRepository(config),ids=definitions.map(d=>d.id)
 const seed=await readFile(new URL('../../supabase/seeds/native-course-completion-20261214.sql',import.meta.url),'utf8')
 const launch=(d,who=learner)=>repo.startRun(who,{definitionKey:d.key,definitionVersion:d.version,instrumentLocale:d.instrumentLocale,operationId:randomUUID()})
 assert.equal(seed,buildNativeCourseRegistrationSql(),'Versioned SQL must be generated from the exact admitted definitions')
 assert.ok(definitions.length>=6&&definitions.length%2===0)
 let completed=0
 try{
  assert.equal((await db.query('select id from app.assessment_versions where id=any($1::uuid[])',[ids])).rowCount,0)
  const existing=digest((await db.query('select id,definition,questions,content_hash,status from app.assessment_versions order by id')).rows)
  for(const who of [learner,outsider]){
   await db.query('insert into auth.users(id,email) values($1,$2)',[who.id,who.id+'@example.invalid'])
   await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[who.claims.session_id,who.id])
   await repo.ensureAccount(who)
   await repo.onboarding(who,{adult:true,necessary:true,marketing:false,displayName:'Synthetic course completion',uiLocale:'ru',timezone:'UTC',goal:'explore'})
  }
  const before=(await repo.bootstrap(learner)).localizedAssessmentIds
  for(const d of definitions){
   assert.ok(!before.includes(d.id))
   await assert.rejects(launch(d),{code:'INSTRUMENT_UNAVAILABLE'})
  }
  // An altered static seed fails even against an empty new-method registry.
  const first=definitions[0],tampered=seed.replace(first.questions[0].text,'Altered source question')
  assert.notEqual(tampered,seed)
  await assert.rejects(db.query(tampered),/NATIVE_COURSE_INVALID_PAYLOAD/)
  await db.query('rollback')
  assert.equal((await db.query('select id from app.assessment_versions where id=any($1::uuid[])',[ids])).rowCount,0)
  await db.query(seed)
  const registered=(await db.query('select * from app.assessment_versions where id=any($1::uuid[]) order by id',[ids])).rows
  assert.equal(registered.length,definitions.length)
  await db.query(seed)
  assert.deepEqual((await db.query('select * from app.assessment_versions where id=any($1::uuid[]) order by id',[ids])).rows,registered)
  const available=(await repo.bootstrap(learner)).localizedAssessmentIds
  assert.ok(ids.every(id=>available.includes(id)))
  const results=[],receipts=[]
  for(const d of definitions){
   const row=registered.find(x=>x.id===d.id),{contentHash,...body}=d
   assert.equal(digest(body),contentHash)
   assert.deepEqual(row.definition,d)
   assert.deepEqual(row.questions,d.questions)
   assert.deepEqual(row.source_metadata,d.source)
   assert.equal(row.content_hash,contentHash)
   assert.equal(row.instrument_locale,d.instrumentLocale)
   assert.equal(row.status,'published')
   const slot=V14_COURSE_SLOTS.find(s=>s.definitionKey===d.key),pin=NATIVE_COURSE_COMPLETION_PINS[d.key][d.instrumentLocale]
   assert.ok(slot?.pins.some(p=>p.id===d.id))
   assert.equal(await v13JournalEditionAllowed(db,slot,pin),true)
   let run=await launch(d)
   assert.equal(run.definitionId,d.id)
   assert.equal((await launch(d)).id,run.id,'Unfinished attempt resumes instead of duplicating')
   const min=values(d,false),max=values(d,true),q=d.questions[0]
   run=await repo.saveRun(learner,run.id,{answers:{[q.id]:min[q.id]},context:{},progress:1,expectedRevision:run.revision,operationId:randomUUID()})
   assert.deepEqual((await repo.getRun(learner,run.id)).answers,run.answers)
   const receipt=await journal.save(learner,{...v13ReceiptDraft(slot,pin,run,learner.id),operationId:randomUUID()})
   assert.equal(readV13Receipt(receipt.entry).definitionId,d.id)
   receipts.push(receipt.entry)
   const encrypted=(await db.query('select payload_ciphertext from app_private.daybook_entries where account_id=$1 and id=$2',[learner.id,run.id])).rows[0].payload_ciphertext
   const context={accountId:learner.id,recordId:run.id,field:'daybook.entry'}
   assert.equal(openSealed(encrypted,context,config).text,receipt.entry.text)
   assert.throws(()=>openSealed(encrypted,{...context,accountId:outsider.id},config),{code:'PRIVATE_DATA_UNAVAILABLE'})
   for(const [index,answers] of [min,max].entries()){
    if(index===1){
     run=await launch(d)
     const repeat=await journal.save(learner,{...v13ReceiptDraft(slot,pin,run,learner.id),operationId:randomUUID()})
     receipts.push(repeat.entry)
    }
    run=await repo.saveRun(learner,run.id,{answers,context:{},progress:d.questions.length,expectedRevision:run.revision,operationId:randomUUID()})
    const result=await repo.submitRun(learner,run.id,{expectedRevision:run.revision})
    assert.equal(result.definitionId,d.id)
    assert.equal(result.instrumentLocale,d.instrumentLocale)
    assert.equal(verifiedHistoryResult(result),true)
    assert.deepEqual(result.dimensions,scoreAssessment(d,answers).dimensions)
    if(d.key==='bscs-13')assert.equal(result.dimensions[0].value,index===0?13:65)
    if(d.key==='pvq-21'){
     const own=d.scoring.dimensions.find(x=>x.items.includes(d.questions[0].id)&&x.items.includes(d.questions[10].id))
     assert.equal(result.dimensions.find(x=>x.key===own.key).value,index===0?-4.52:4.52)
     assert.ok(result.dimensions.some(x=>x.value<0)&&result.dimensions.some(x=>x.value>0))
    }
    assert.deepEqual((await repo.getResult(learner,result.id)).dimensions,result.dimensions)
    await assert.rejects(repo.getResult(outsider,result.id),{code:'NOT_FOUND'})
    assert.equal((await rawAs(outsider,'hh_app_backend',client=>client.query('select id from app.assessment_results where id=$1',[result.id]))).rowCount,0)
    results.push(result);completed++
   }
   await assert.rejects(journal.read(outsider,receipt.entry.id),{code:'NOT_FOUND'})
   await db.query("update app.assessment_versions set status='retired' where id=$1",[d.id])
   try{
    await assert.rejects(launch(d),{code:'INSTRUMENT_UNAVAILABLE'})
    assert.ok(!(await repo.bootstrap(learner)).localizedAssessmentIds.includes(d.id))
    assert.equal((await repo.getResult(learner,results.at(-1).id)).contentHash,d.contentHash)
    await assert.rejects(db.query(seed),/NATIVE_COURSE_REGISTRATION_CONFLICT|NATIVE_COURSE_ENGLISH_SOURCE_MISMATCH/)
    await db.query('rollback')
   }finally{await db.query("update app.assessment_versions set status='published' where id=$1",[d.id])}
  }
  for(const en of definitions.filter(d=>d.instrumentLocale==='en')){
   await db.query("update app.assessment_versions set status='retired' where id=$1",[en.id])
   try{
    for(const d of definitions.filter(x=>x.key===en.key))await assert.rejects(launch(d),{code:'INSTRUMENT_UNAVAILABLE'})
   }finally{await db.query("update app.assessment_versions set status='published' where id=$1",[en.id])}
   const slot=V14_COURSE_SLOTS.find(s=>s.definitionKey===en.key)
   const progress=v13Progress(receipts,results,[],learner.id,verifiedHistoryResult).get(slot.slotId)
   assert.equal(progress.measured.length,4)
   assert.equal(v13Progress(receipts,results,[],outsider.id,verifiedHistoryResult).get(slot.slotId).measured.length,0)
  }
  assert.equal(completed,definitions.length*2)
  assert.equal(digest((await db.query('select id,definition,questions,content_hash,status from app.assessment_versions where not(id=any($1::uuid[])) order by id',[ids])).rows),existing)
  return {definitions:definitions.length,results:completed,receipts:receipts.length,realPostgres:true,ownerIsolation:true,sourceRetirementRejected:true}
 }finally{
  await db.query('rollback')
  await db.query('delete from app.accounts where id=any($1::uuid[])',[[learner.id,outsider.id]])
  await db.query('delete from auth.sessions where user_id=any($1::uuid[])',[[learner.id,outsider.id]])
  await db.query('delete from auth.users where id=any($1::uuid[])',[[learner.id,outsider.id]])
  await db.end()
 }
}
