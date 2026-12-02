import {readTrustedFreeCoachingAllowance} from '../../lib/app/coaching-free-day-quota.js'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {NextRequest,NextResponse} from 'next/server.js'
import {createRequestAuth} from '../../lib/app/session.js'
import {seal} from '../../lib/app/crypto.js'
import {readMyCoachProtocol} from '../../lib/app/personal-coaching.js'
import {listCoachDrafts} from '../../lib/app/my-coach-protocol-drafts.js'
import {clarityRunStorageEnabled,reserveClarityRunCredential} from '../../lib/app/clarity-course-runs.js'
import {advanceClarityRun,createClarityRun} from '../../lib/coaching/clarity-course-runs.mjs'
import {coachGreetingIntent,projectClarityCard} from '../../lib/coach-course-session-progress.mjs'
import {adminClient} from './app-db-setup.mjs'

// Node runs the same GET and first-party imports that Next bundles in production.
async function loadRunsRoute(){
  const source=await readFile(new URL('../../app/api/app/clarity-course/runs/route.js',import.meta.url),'utf8')
  const resolved=source.replace("from 'next/server'",`from '${import.meta.resolve('next/server.js')}'`)
    .replace(/from '@\/(.*?)'/g,(_,name)=>`from '${new URL('../../'+name+(/\.m?js$/.test(name)?'':'.js'),import.meta.url)}'`)
  return import('data:text/javascript;base64,'+Buffer.from(resolved).toString('base64'))
}

function dayTwoRun(){
  const protocolIds=Array.from({length:3},()=>randomUUID())
  let run=createClarityRun({id:randomUUID(),ordinal:1,access:'free',createdAt:0,protocolIds})
  const segmentId=randomUUID(),connectionId=randomUUID(),coachId='mira',protocolId=protocolIds[0]
  function event(type,atMs){
    run=advanceClarityRun(run,{type,day:1,atMs,courseRunId:run.id,expectedRevision:run.clock.revision,
      protocolId,segmentId,connectionId,coachId,...(type==='begin'
        ?{consent:{kind:'explicit_client_session_consent',decision:'start',turnId:'synthetic-consent',protocolId,coachId,connectionId,atMs}}
        :{evidence:'server_observed_connected'})})
  }
  event('begin',0)
  for(let elapsed=10000;elapsed<=1200000;elapsed+=10000)event('observe',elapsed)
  // Verify that encrypted enrollments predating release tracking remain readable.
  delete run.dialogueRelease
  return run
}

export async function verifyClarityGreetingReads(t,config,owner,other){
  assert.equal(config.test,true)
  assert.equal(clarityRunStorageEnabled(),false,'exercise production-disabled writers')
  const origin=config.origins[0],url=origin+'/api/app/clarity-course/runs'
  const identities=new Map()
  // Double only the external auth provider. The app still verifies each SDK
  // cookie, owner header, server-side session and live account in PostgreSQL.
  t.mock.method(globalThis,'fetch',async(path,options)=>{
    assert.equal(String(path),config.supabaseUrl+'/auth/v1/user')
    const user=identities.get(new Headers(options.headers).get('authorization'))
    return user?Response.json(user):new Response(null,{status:401})
  })
  async function cookie(actor){
    const header=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url')
    const claims=Buffer.from(JSON.stringify(actor.claims)).toString('base64url')
    const token=header+'.'+claims+'.c3ludGhldGlj'
    identities.set('Bearer '+token,{id:actor.id,aud:'authenticated',email:actor.email,user_metadata:{}})
    const auth=createRequestAuth(new NextRequest(url),config)
    const {error}=await auth.client.auth.setSession({access_token:token,refresh_token:'synthetic-refresh'})
    assert.equal(error,null)
    return auth.apply(NextResponse.json({})).cookies.getAll().map(c=>c.name+'='+encodeURIComponent(c.value)).join('; ')
  }
  const ownerCookie=await cookie(owner),otherCookie=await cookie(other)
  const route=await loadRunsRoute()
  assert.equal(route.POST,undefined)
  async function get(query='',session=ownerCookie,account=owner.id){
    const request=new NextRequest(url+query,{headers:{host:new URL(origin).host,cookie:session,'x-hh-account-id':account}})
    const response=await route.GET(request)
    assert.match(response.headers.get('cache-control'),/private, no-store/)
    return {status:response.status,body:await response.json()}
  }
  const intent=(page,program='clarity')=>coachGreetingIntent({program,accountSaving:true,
    lookup:{status:page.status===200?'ready':'error',card:page.status===200?projectClarityCard(page.body):null}})
  let savedRunId
  const archiveIds=[]
  const db=await adminClient()
  const migration=async name=>db.query(await readFile(new URL('../../supabase/migrations/'+name,import.meta.url),'utf8'))
  async function storeArchive(protocol){
    const encrypted=seal(protocol,{accountId:owner.id,recordId:protocol.id,field:'my_coach.protocol'},config)
    await db.query('insert into app_private.my_coach_protocol_records(account_id,protocol_id,protocol_ciphertext) values($1,$2,$3)',[owner.id,protocol.id,encrypted])
    archiveIds.push(protocol.id)
  }
  try{
    await migration('20261122133522_hh_my_coach_durable_protocol_archive_v1_20261122.sql')
    const archived={id:randomUUID(),courseSessionId:'acquaintance',provenance:'client_reviewed_dialogue',turns:[{role:'user',content:'Synthetic private conversation'}]}
    await storeArchive(archived)
    const oldArchive=await readMyCoachProtocol(config,owner,archived.id)
    const missing=await get()
    assert.equal(missing.status,503,'missing versioned schema must never manufacture a fresh account')
    assert.equal(intent(missing).kind,'lookup')
    await migration('20261128124824_hh_coaching_bound_run_storage_v1_20261128.sql')
    const empty=await get()
    assert.deepEqual(empty,{status:200,body:{runs:[],hasMore:false,nextCursor:null}},'a verified owner with no enrollment must receive the empty read catalog with writers disabled')
    assert.equal(intent(empty).topic,'clarity_day_1')
    assert.equal(intent(empty,'acquaintance').entryKind,'acquaintance')
    assert.equal((await get('','')).status,401)
    assert.equal((await get('',ownerCookie,other.id)).status,409)
    const run=dayTwoRun()
    const ciphertext=seal(run,{accountId:owner.id,recordId:run.id,field:'clarity.course.run'},config)
    await db.query('insert into app_private.clarity_course_runs(account_id,id,ordinal,access,revision,payload_ciphertext) values($1,$2,1,\'free\',$3,$4)',[
      owner.id,run.id,run.clock.revision,ciphertext])
    savedRunId=run.id
    for(const [index,id] of run.protocolIds.entries()){
      await db.query('insert into app_private.clarity_course_run_sessions(account_id,course_run_id,course_day,protocol_id) values($1,$2,$3,$4)',[owner.id,run.id,index+1,id])
    }
    await migration('20261125144854_hh_my_coach_private_protocol_drafts_20261125.sql')
    await storeArchive({...archived,id:run.protocolIds[0],courseSessionId:'clarity_day_1'})
    const listed=await get(),exact=await get('?id='+run.id)
    assert.equal(listed.status,200)
    assert.equal(exact.status,200)
    assert.deepEqual(exact.body,{run:listed.body.runs[0]})
    assert.deepEqual(projectClarityCard(exact.body,run.id),{runId:run.id,protocolId:run.protocolIds[1],progress:{session:2,percent:0,complete:false}})
    assert.equal(intent(listed).topic,'clarity_day_2')
    const daybook=await get('?id='+run.id+'&day=2&locale=ru')
    assert.deepEqual(daybook,{status:200,body:{courseRunId:run.id,day:2,protocolId:run.protocolIds[1],transcript:null,sessionProtocol:null,result:null}})
    const scope={view:'summary',courseRunId:run.id,courseSessionId:'clarity_day_2'}
    const draftPage=await listCoachDrafts(config,owner,scope)
    assert.deepEqual(draftPage.boundStart,{courseRunId:run.id,day:2,protocolId:run.protocolIds[1]})
    assert.deepEqual(draftPage.drafts,[])
    const leaseId=randomUUID()
    await assert.rejects(()=>reserveClarityRunCredential(config,owner,{runId:run.id,day:2,protocolId:run.protocolIds[1]}),{code:'CLARITY_RUN_UNAVAILABLE'})
    await migration('20261130161515_hh_coaching_shared_free_allowance.sql')
    assert.deepEqual((await listCoachDrafts(config,owner,scope)).boundStart,draftPage.boundStart)
    const allowance=await readTrustedFreeCoachingAllowance(config,owner)
    assert.equal(allowance.remainingSeconds,2700)
    await db.query(`insert into app_private.coaching_free_allowance_leases
      (account_id,operation_id,protocol_id,calendar_day,started_at,expires_at,reserved_seconds,verified_seconds)
      values ($1,$2,$3,(now() at time zone $4)::date,now(),now()+interval '45 minutes',2700,2700)`,[owner.id,leaseId,run.protocolIds[1],allowance.timezone])
    try{
      assert.equal((await readTrustedFreeCoachingAllowance(config,owner)).remainingSeconds,0)
      const readState=async()=>({
        leases:(await db.query('select * from app_private.coaching_free_allowance_leases where account_id=$1 order by operation_id',[owner.id])).rows,
        counts:(await db.query(`select
          (select count(*) from app_private.clarity_course_runs where account_id=$1) as runs,
          (select count(*) from app_private.clarity_course_run_sessions where account_id=$1) as sessions,
          (select count(*) from app_private.my_coach_protocol_drafts where account_id=$1) as drafts,
          (select count(*) from app_private.my_coach_protocol_records where account_id=$1) as archives`,[owner.id])).rows,
      })
      const beforeRead=await readState()
      const exhausted=await listCoachDrafts(config,owner,scope)
      // Reuse the existing owner catalog at Free exhaustion. This read grants
      // neither a Gemini Free connection nor the separately gated private relay.
      assert.deepEqual(exhausted.boundStart,draftPage.boundStart,'Gemini Free exhaustion cannot hide an owner-bound private/text entry')
      assert.deepEqual(exhausted.drafts,[])
      assert.deepEqual(await get('?id='+run.id),exact)
      assert.equal((await readTrustedFreeCoachingAllowance(config,owner)).remainingSeconds,0)
      await assert.rejects(()=>reserveClarityRunCredential(config,owner,{runId:run.id,day:2,protocolId:run.protocolIds[1]}),{code:'CLARITY_RUN_UNAVAILABLE'})
      assert.deepEqual(await readState(),beforeRead,'Catalog reads and denied private admission must not mutate allowance or create owner records')
    }finally{await db.query('delete from app_private.coaching_free_allowance_leases where account_id=$1 and operation_id=$2',[owner.id,leaseId])}
    await assert.rejects(()=>listCoachDrafts(config,other,scope),{status:404})
    assert.doesNotMatch(JSON.stringify(listed.body),/Synthetic private conversation|segments|consentTurnId|ciphertext/)
    assert.deepEqual((await get('',otherCookie,other.id)).body,empty.body)
    assert.equal((await get('?id='+run.id,otherCookie,other.id)).status,404)
    assert.equal((await get('?id='+randomUUID())).status,404)
    assert.deepEqual(await readMyCoachProtocol(config,owner,archived.id),oldArchive)
    await assert.rejects(()=>readMyCoachProtocol(config,other,archived.id),{status:404})
    await assert.rejects(()=>reserveClarityRunCredential(config,owner,{runId:run.id,day:2,protocolId:run.protocolIds[1]}),{code:'CLARITY_RUN_UNAVAILABLE'})
    const stored=(await db.query('select revision,payload_ciphertext from app_private.clarity_course_runs')).rows
    assert.deepEqual(stored,[{revision:String(run.clock.revision),payload_ciphertext:ciphertext}])
    // A damaged private row is an error for its owner. Neither caller gets a
    // fallback to another owner, old dialogue or a fabricated first day.
    await db.query("update app_private.clarity_course_runs set payload_ciphertext='damaged' where account_id=$1 and id=$2",[owner.id,run.id])
    const damaged=await get()
    assert.equal(damaged.status,503)
    assert.equal(intent(damaged).kind,'lookup')
    assert.deepEqual(await get('',otherCookie,other.id),empty)
  }finally{
    try{
      if(savedRunId)await db.query('delete from app_private.clarity_course_runs where account_id=$1 and id=$2',[owner.id,savedRunId])
      if(archiveIds.length)await db.query('delete from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=any($2::uuid[])',[owner.id,archiveIds])
    }finally{await db.end()}
  }
}
