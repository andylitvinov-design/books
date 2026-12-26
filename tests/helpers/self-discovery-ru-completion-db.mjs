// Real canonical registry, normal assessment repository and private course
// receipts on the existing disposable PostgreSQL service. Never production.
import assert from 'node:assert/strict'
import {randomUUID,createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {actor,adminClient,rawAs,assertIsolated} from './app-db-setup.mjs'
import {SELF_DISCOVERY_RU_COMPLETION_DEFINITIONS as editions} from '../../data/assessments/self-discovery-ru-completion-v1.mjs'
import {canonicalJSON} from '../../lib/assessments/contracts.js'
import {getAssessmentDefinition} from '../../lib/assessments/definitions.js'
import {scoreAssessment} from '../../lib/assessments/scoring.js'
import {verifiedHistoryResult} from '../../lib/assessments/verified-history.js'
import {buildExplorerEntries} from '../../lib/assessments/test-explorer.js'
import {V14_COURSE_SLOTS} from '../../lib/app/personality-v14-course.mjs'
import {v14LocalizedEntries} from '../../lib/app/personality-v14-localized-entry.mjs'
import {v13LibraryHref,v13OwnedHistory} from '../../lib/app/personality-v13-journey.mjs'
import {v13ReceiptDraft,readV13Receipt,v13Progress} from '../../lib/app/personality-v13-progress.mjs'
import {createDaybookJournalRepository} from '../../lib/app/daybook-journal.js'
import {openSealed} from '../../lib/app/crypto.js'

const digest=value=>'sha256:'+createHash('sha256').update(canonicalJSON(value)).digest('hex')
const launch=(repo,who,definition)=>repo.startRun(who,{
 definitionKey:definition.key,definitionVersion:definition.version,
 instrumentLocale:definition.instrumentLocale,operationId:randomUUID(),
})

export async function verifySelfDiscoveryRuCompletion(config,repo){
 assertIsolated()
 const learner=actor(randomUUID(),randomUUID()),outsider=actor(randomUUID(),randomUUID())
 const db=await adminClient(),journal=createDaybookJournalRepository(config)
 const seed=await readFile(new URL('../../supabase/seeds/self-discovery-ru-completion-20261214.sql',import.meta.url),'utf8')
 const ids=editions.map(d=>d.id)
 assert.equal(editions.length,4)
 let corruptId=null
 try{
  // This helper is the first owner of these four new fixtures in the isolated
  // database. Existing production-source rows are never deleted or rewritten.
  assert.equal((await db.query('select id from app.assessment_versions where id=any($1::uuid[])',[ids])).rowCount,0)
  const oldSource=await db.query('select id,definition,questions,content_hash,status from app.assessment_versions order by id')
  const oldSourceDigest=digest(oldSource.rows)
  for(const who of [learner,outsider]){
   await db.query('insert into auth.users(id,email) values($1,$2)',[who.id,who.id+'@example.invalid'])
   await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[who.claims.session_id,who.id])
   await repo.ensureAccount(who)
   await repo.onboarding(who,{adult:true,necessary:true,marketing:false,displayName:'Synthetic Self Discovery RU',uiLocale:'ru',timezone:'UTC',goal:'explore'})
  }
  assert.ok(!(await repo.bootstrap(learner)).localizedAssessmentIds.some(id=>ids.includes(id)))
  await assert.rejects(launch(repo,learner,editions[0]),{code:'INSTRUMENT_UNAVAILABLE'})

  // Deliberately corrupt only a new, unreferenced fixture row. This exercises
  // real PostgreSQL/RLS reads and the actual runtime checksum check, without
  // disabling immutable-version triggers or using a mocked query result.
  const first=editions[0],badHash='sha256:'+'f'.repeat(64)
  assert.notEqual(first.contentHash,badHash)
  await db.query(`insert into app.assessment_versions
   (id,definition_key,definition_version,instrument_locale,translation_version,definition,questions,
    answer_schema,scoring_key,scoring_version,result_schema,timeframe,source_metadata,content_hash,status)
   select $1,$2,$3,'ru',$4,$5,$6,answer_schema,scoring_key,scoring_version,result_schema,timeframe,$7,$8,'published'
   from app.assessment_versions where id=$9`,[
   first.id,first.key,first.version,first.translationVersion,first,JSON.stringify(first.questions),first.source,badHash,first.source.translationSourceDefinitionId,
  ])
  corruptId=first.id
  await assert.rejects(launch(repo,learner,first),{code:'INSTRUMENT_UNAVAILABLE'})
  assert.ok(!(await repo.bootstrap(learner)).localizedAssessmentIds.includes(first.id))
  await assert.rejects(db.query(seed),'Registration must reject conflicting canonical bytes')
  await db.query('rollback')
  assert.equal((await db.query('select id from app.assessment_runs where assessment_version_id=$1',[first.id])).rowCount,0)
  assert.equal((await db.query('delete from app.assessment_versions where id=$1 and content_hash=$2',[first.id,badHash])).rowCount,1)
  corruptId=null
  assert.equal(digest((await db.query('select id,definition,questions,content_hash,status from app.assessment_versions order by id')).rows),oldSourceDigest)

  await db.query(seed)
  const canonicalRows=(await db.query('select * from app.assessment_versions where id=any($1::uuid[]) order by id',[ids])).rows
  assert.equal(canonicalRows.length,4)
  for(const d of editions){
   const row=canonicalRows.find(r=>r.id===d.id)
   const source=(await db.query('select * from app.assessment_versions where id=$1',[d.source.translationSourceDefinitionId])).rows[0]
   const {contentHash,...payload}=d
   assert.equal(digest(payload),contentHash)
   assert.equal(row.status,'published')
   assert.equal(row.definition_key,d.key)
   assert.equal(row.definition_version,d.version)
   assert.equal(row.instrument_locale,'ru')
   assert.equal(row.translation_version,d.translationVersion)
   assert.equal(row.content_hash,d.contentHash)
   assert.deepEqual(row.definition,d)
   assert.deepEqual(row.questions,d.questions)
   assert.deepEqual(row.source_metadata,d.source)
   assert.equal(source.content_hash,d.source.translationSourceContentHash)
   for(const field of ['scoring_key','scoring_version','timeframe'])assert.equal(row[field],source[field])
   for(const field of ['answer_schema','result_schema'])assert.deepEqual(row[field],source[field])
  }
  await db.query(seed)
  assert.deepEqual((await db.query('select * from app.assessment_versions where id=any($1::uuid[]) order by id',[ids])).rows,canonicalRows,'Reapplying the exact seed is an immutable no-op')
  assert.equal(digest((await db.query('select id,definition,questions,content_hash,status from app.assessment_versions where not(id=any($1::uuid[])) order by id',[ids])).rows),oldSourceDigest)
  const bootstrap=await repo.bootstrap(learner)
  assert.ok(ids.every(id=>bootstrap.localizedAssessmentIds.includes(id)))
  const entries=v14LocalizedEntries(buildExplorerEntries({locale:'en',audience:'account'}),buildExplorerEntries({locale:'ru',audience:'account'}),'ru',bootstrap.localizedAssessmentIds,{selfDiscovery:true})

  const savedReceipts=[],savedResults=[]
  for(const d of editions){
   const en=getAssessmentDefinition(d.key,d.version,'en')
   const slot=V14_COURSE_SLOTS.find(s=>s.definitionKey===d.key),pin=slot.pins.find(p=>p.id===d.id),enPin=slot.pins.find(p=>p.id===en.id)
   assert.ok(pin&&enPin)
   assert.match(v13LibraryHref(slot,pin,'ru',entries),/^\/ru\/app\/tests\?/)
   // A prior English draft must neither hijack nor supply answers to a new
   // Russian attempt. Both use the same existing repository and remain separate.
   const english=await launch(repo,learner,en)
   const englishPartial=await repo.saveRun(learner,english.id,{answers:{[en.questions[0].id]:en.answerScale.min},context:{},progress:1,expectedRevision:english.revision,operationId:randomUUID()})
   const englishReceipt=await journal.save(learner,{...v13ReceiptDraft(slot,enPin,englishPartial,learner.id),operationId:randomUUID()})
   const run=await launch(repo,learner,d)
   assert.equal(run.definitionId,d.id)
   assert.equal(run.contentHash,d.contentHash)
   assert.equal(run.instrumentLocale,'ru')
   assert.notEqual(run.id,english.id)
   assert.deepEqual(run.answers,{})
   assert.equal((await launch(repo,learner,d)).id,run.id,'Resume the same RU draft without duplicate runs')
   const partial=await repo.saveRun(learner,run.id,{answers:{[d.questions[0].id]:d.answerScale.max},context:{},progress:1,expectedRevision:run.revision,operationId:randomUUID()})
   assert.deepEqual((await repo.getRun(learner,run.id)).answers,partial.answers)
   const receipt=await journal.save(learner,{...v13ReceiptDraft(slot,pin,partial,learner.id),operationId:randomUUID()})
   assert.equal(readV13Receipt(receipt.entry).definitionId,d.id)
   assert.equal((await journal.read(learner,run.id)).entry.text,receipt.entry.text)
   const answers=Object.fromEntries(d.questions.map((q,i)=>[q.id,d.answerScale.min+i%(d.answerScale.max-d.answerScale.min+1)]))
   const saved=await repo.saveRun(learner,run.id,{answers,context:{},progress:d.questions.length,expectedRevision:partial.revision,operationId:randomUUID()})
   const result=await repo.submitRun(learner,run.id,{expectedRevision:saved.revision})
   assert.equal(result.definitionId,d.id)
   assert.equal(result.instrumentLocale,'ru')
   assert.equal(result.contentHash,d.contentHash)
   assert.equal(verifiedHistoryResult(result),true)
   assert.deepEqual(result.dimensions,scoreAssessment(d,answers).dimensions)
   assert.deepEqual(result.dimensions,scoreAssessment(en,answers).dimensions)
   assert.equal((await repo.getResult(learner,result.id)).definitionId,d.id)
   const stillEnglish=await repo.getRun(learner,english.id)
   assert.equal(stillEnglish.revision,englishPartial.revision)
   assert.deepEqual(stillEnglish.answers,englishPartial.answers)
   const finishedEnglish=await repo.saveRun(learner,english.id,{answers,context:{},progress:en.questions.length,expectedRevision:englishPartial.revision,operationId:randomUUID()})
   const englishResult=await repo.submitRun(learner,english.id,{expectedRevision:finishedEnglish.revision})
   assert.equal(englishResult.definitionId,en.id)
   assert.deepEqual(englishResult.dimensions,result.dimensions)
   assert.notEqual(englishResult.id,result.id)
   savedReceipts.push(receipt.entry,englishReceipt.entry)
   savedResults.push(result,englishResult)
   const progress=v13Progress(savedReceipts,savedResults,[],learner.id,verifiedHistoryResult).get(slot.slotId)
   assert.equal(progress.measured.length,2)
   assert.deepEqual(new Set(progress.measured.map(r=>r.instrumentLocale)),new Set(['en','ru']))
   assert.equal(v13OwnedHistory([slot],[englishResult],learner.id,verifiedHistoryResult).length,1,'An existing English completion remains reusable, not relabeled Russian')
   assert.equal(v13Progress(savedReceipts,savedResults,[],outsider.id,verifiedHistoryResult).get(slot.slotId).measured.length,0)
   for(const id of [run.id,english.id]){
    await assert.rejects(repo.getRun(outsider,id),{code:'NOT_FOUND'})
    await assert.rejects(journal.read(outsider,id),{code:'NOT_FOUND'})
   }
   await assert.rejects(repo.getResult(outsider,result.id),{code:'NOT_FOUND'})
   assert.equal((await rawAs(outsider,'hh_app_backend',client=>client.query('select id from app.assessment_results where id=$1',[result.id]))).rowCount,0)
   const storedReceipt=(await db.query('select payload_ciphertext from app_private.daybook_entries where account_id=$1 and id=$2',[learner.id,run.id])).rows[0]
   assert.ok(storedReceipt?.payload_ciphertext)
   const envelope=JSON.parse(storedReceipt.payload_ciphertext)
   assert.deepEqual(Object.keys(envelope).sort(),['data','iv','kid','tag','v'])
   assert.equal(envelope.v,1)
   assert.equal(envelope.kid,config.encryptionKeyId)
   assert.equal(Buffer.from(envelope.iv,'base64').length,12)
   assert.equal(Buffer.from(envelope.tag,'base64').length,16)
   const encryptionContext={accountId:learner.id,recordId:run.id,field:'daybook.entry'}
   const decrypted=openSealed(storedReceipt.payload_ciphertext,encryptionContext,config)
   assert.equal(decrypted.text,receipt.entry.text)
   assert.equal(decrypted.locale,'ru')
   assert.ok(!storedReceipt.payload_ciphertext.includes(receipt.entry.text),'Complete private receipt must not be stored as plaintext')
   assert.throws(()=>openSealed(storedReceipt.payload_ciphertext,{...encryptionContext,accountId:outsider.id},config),{code:'PRIVATE_DATA_UNAVAILABLE'})

   // A retired form is still readable through a prior owned run under RLS.
   // It must not admit a fresh run merely because its bytes remain correct.
   await db.query("update app.assessment_versions set status='retired' where id=$1",[d.id])
   try{
    assert.ok(!(await repo.bootstrap(learner)).localizedAssessmentIds.includes(d.id))
    await assert.rejects(launch(repo,learner,d),{code:'INSTRUMENT_UNAVAILABLE'})
    assert.equal((await repo.getResult(learner,result.id)).contentHash,d.contentHash,'Historical result remains readable')
   }finally{
    await db.query("update app.assessment_versions set status='published' where id=$1",[d.id])
   }
  }
  assert.equal((await repo.bootstrap(learner)).results.filter(result=>ids.includes(result.definitionId)).length,4)
  assert.equal(digest((await db.query('select id,definition,questions,content_hash,status from app.assessment_versions where not(id=any($1::uuid[])) order by id',[ids])).rows),oldSourceDigest)
  return {definitions:4,englishRuns:4,russianRuns:4,canonicalResults:8,receipts:8,wrongOwnerRejected:true,retiredAdmissionRejected:true,checksumMismatchRejected:true}
 }finally{
  try{
   await db.query('rollback')
   if(corruptId)await db.query('delete from app.assessment_versions where id=$1 and content_hash=$2',[corruptId,'sha256:'+'f'.repeat(64)])
   await db.query('delete from app.accounts where id=any($1::uuid[])',[[learner.id,outsider.id]])
   await db.query('delete from auth.sessions where user_id=any($1::uuid[])',[[learner.id,outsider.id]])
   await db.query('delete from auth.users where id=any($1::uuid[])',[[learner.id,outsider.id]])
  }finally{await db.end()}
 }
}
