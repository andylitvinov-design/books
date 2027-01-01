import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {BRS_NATIVE_DEFINITIONS,BRS_NATIVE_PINS} from '../../data/assessments/brs-native-v1.mjs'
import {getAppConfig} from '../../lib/app/config.js'
import {createAppRepository} from '../../lib/app/repository.js'
import {scoreAssessment} from '../../lib/assessments/scoring.js'
import {V14_COURSE_SLOTS} from '../../lib/app/personality-v14-course.mjs'
import {v13JournalEditionAllowed} from '../../lib/app/personality-v13-journal-admission.mjs'
import {actor,adminClient} from './app-db-setup.mjs'

const migration=new URL('../../supabase/migrations/20261214215000_hh_brs_native_v1.sql',import.meta.url)
export async function verifyBrsNativeDatabase(){
 const db=await adminClient() // fails closed outside the existing isolated loopback fixture
 const config=getAppConfig(),repo=createAppRepository(config)
 const sql=await readFile(migration,'utf8')
 const slot=V14_COURSE_SLOTS.find(s=>s.definitionKey==='brs')
 const user=actor(randomUUID(),randomUUID()),outsider=actor(randomUUID(),randomUUID())
 const start=(d,who=user)=>repo.startRun(who,{definitionKey:d.key,definitionVersion:d.version,instrumentLocale:d.instrumentLocale,operationId:randomUUID()})
 try{
  for(const who of [user,outsider]){
   await db.query('insert into auth.users(id,email) values($1,$2)',[who.id,'brs-'+who.id+'@example.invalid'])
   await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[who.claims.session_id,who.id])
   await repo.ensureAccount(who)
   await repo.onboarding(who,{adult:true,necessary:true,marketing:false,displayName:'Synthetic BRS',uiLocale:'en',timezone:'UTC',goal:'explore'})
  }
  const initial=(await db.query("select id from app.assessment_versions where definition_key='brs'")).rows
  if(initial.length===0)for(const d of BRS_NATIVE_DEFINITIONS)await assert.rejects(()=>start(d),{code:'INSTRUMENT_UNAVAILABLE'})
  await db.query(sql)
  await db.query(sql)
  for(const d of BRS_NATIVE_DEFINITIONS){
   const stored=(await db.query('select * from app.assessment_versions where id=$1',[d.id])).rows
   assert.equal(stored.length,1)
   assert.equal(stored[0].status,'published')
   assert.equal(stored[0].content_hash,d.contentHash)
   assert.deepEqual(stored[0].definition,d)
   assert.deepEqual(stored[0].questions,d.questions)
   assert.equal(stored[0].instrument_locale,d.instrumentLocale)
   assert.equal(await v13JournalEditionAllowed(db,slot,BRS_NATIVE_PINS[d.instrumentLocale]),true)
  }
  const en=BRS_NATIVE_DEFINITIONS[0]
  for(const altered of [sql.replaceAll(en.id,randomUUID()),sql.replaceAll(en.contentHash,'sha256:'+'f'.repeat(64)),sql.replace(en.questions[0].text,'Spoofed item with unchanged hash')]){
   await assert.rejects(()=>db.query(altered),/Conflicting BRS version|Conflicting or inactive BRS definition|BRS English source mismatch/)
   await db.query('rollback')
  }
  // Retired rows cannot be made published by rerunning registration, even inside a transaction.
  await db.query('begin')
  await db.query("update app.assessment_versions set status='retired' where id=$1",[en.id])
  const body=sql.replace('\nBEGIN;\n','\n').replace(/\nCOMMIT;\n$/,'\n')
  await assert.rejects(()=>db.query(body),/Conflicting or inactive BRS definition/)
  await db.query('rollback')
  const registered=(await repo.bootstrap(user)).localizedAssessmentIds
  assert.ok(BRS_NATIVE_DEFINITIONS.every(d=>registered.includes(d.id)))
  const fixtures=[[[1,5,1,5,1,5],1],[[5,1,5,1,5,1],5],[[3,3,3,3,3,3],3],[[2,3,4,5,1,2],2.5]]
  let resultCount=0
  for(const d of BRS_NATIVE_DEFINITIONS){
   for(const [values,expected] of fixtures){
    let run=await start(d)
    const answers=Object.fromEntries(d.questions.map((q,i)=>[q.id,values[i]]))
    run=await repo.saveRun(user,run.id,{answers,context:{},progress:6,expectedRevision:run.revision,operationId:randomUUID()})
    const result=await repo.submitRun(user,run.id,{expectedRevision:run.revision})
    assert.equal(result.definitionId,d.id)
    assert.equal(result.instrumentLocale,d.instrumentLocale)
    assert.equal(result.contentHash,d.contentHash)
    assert.deepEqual(result.dimensions,scoreAssessment(d,answers).dimensions)
    assert.equal(result.dimensions[0].value,expected)
    const readback=await repo.getResult(user,result.id)
    assert.deepEqual(readback.dimensions,result.dimensions)
    await assert.rejects(()=>repo.getResult(outsider,result.id),{code:'NOT_FOUND'})
    resultCount++
   }
  }
  // The direct-key API must reject an unpublished source as the picker and receipt do.
  await db.query("update app.assessment_versions set status='retired' where id=$1",[en.id])
  try{
   for(const d of BRS_NATIVE_DEFINITIONS){
    await assert.rejects(()=>start(d),{code:'INSTRUMENT_UNAVAILABLE'})
    assert.equal(await v13JournalEditionAllowed(db,slot,BRS_NATIVE_PINS[d.instrumentLocale]),false)
   }
  }finally{await db.query("update app.assessment_versions set status='published' where id=$1",[en.id])}
  assert.equal(resultCount,12)
  assert.equal((await db.query("select count(*)::int as n from app.assessment_versions where definition_key='brs'")).rows[0].n,3)
  return {definitions:3,results:resultCount,locales:['en','ru','es'],crossOwnerDenied:resultCount,registration:'idempotent-exact',retiredSourceRejected:true}
 }finally{await db.query('rollback');await db.end()}
}
