import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { EventEmitter } from 'node:events'
import { closeDatabase } from '../../lib/app/database.js'
import { updateClientMemoryConsent } from '../../lib/app/client-memory-store.js'
import * as encounter from '../../lib/app/my-coach-acquaintance.js'
import {readSavedMyCoachMini,writeTrustedMyCoachMini} from '../../lib/app/personal-coaching.js'
import {antiStressMiniScenario} from '../../lib/coaching/anti-stress-course.mjs'
import {antiStressBatchReviewEcho,antiStressReviewEcho} from '../../lib/coaching/anti-stress-observed-review.mjs'
import { PUBLIC_COACH_PERSONA_IDS } from '../../lib/coaching/persona-registry.mjs'
import { acquaintanceQuestion } from '../../lib/coaching/coach-acquaintance.mjs'
import { readDirectCoachDraftDecision,resumeCoachDraft,saveCoachDraft,stepCoachProfileDraft,stepCoachCourseGate,stepCoachDraftClock } from '../../lib/app/my-coach-protocol-drafts.js'
import {readTrustedFreeCoachingAllowance} from '../../lib/app/coaching-free-day-quota.js'
import {myCoachGenerativeTurn,myCoachGenerativeStreamTurn} from '../../lib/app/coaching-brain.js'

// Called only by the existing empty, disposable client-memory PostgreSQL fixture.
// The Gemini Live socket below is synthetic. Roles, consent, encryption,
// storage, provider request generation and review run through the production code.
export async function verifyAcquaintance(t, admin, databaseUrl) {
  const config = { databaseUrl, test: true, encryptionKey: randomBytes(32), encryptionKeyId: 'synthetic' }
  const env = {
    HH_COACH_ACQUAINTANCE_ENABLED: 'true',
    HH_MY_COACH_GEMINI_LIVE_ENABLED: 'true',
    HH_MY_COACH_GEMINI_PAID_PRIVACY_APPROVED: 'true',
    HH_MY_COACH_GEMINI_SPEND_APPROVED: 'true',
    HH_MY_COACH_GEMINI_DIRECTOR_BRIDGE_VERIFIED: 'true',
    HH_MY_COACH_GEMINI_MODEL: 'gemini-3.1-flash-live-preview',
    HH_GEMINI_API_KEY: 'AIza' + 'synthetic'.repeat(4),
  }
  const actor = () => { const id = randomUUID(); return {id, claims: {sub: id}} }
  const first = actor(), second = actor()
  // The parent fixture already applied these migrations.
  await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active'),($2,'active','active')", [first.id, second.id])
  t.after(closeDatabase)
  await t.test('direct text and stream check S00 before processing while retaining local urgent help',async()=>{
    let checks=0
    const options={config,actor:first,env:{},requireRecovery:()=>{checks++;throw Error('COACH_RECOVERY_REQUIRED')},
      fetcher:()=>assert.fail('S00 rejection called provider'),reserveModelCall:()=>assert.fail('S00 rejection used quota')}
    const body={personaId:'mira',locale:'en',consent:true,message:'I would like to explore a new direction',turns:[]}
    await assert.rejects(myCoachGenerativeTurn(body,options),/COACH_RECOVERY_REQUIRED/)
    await assert.rejects(myCoachGenerativeStreamTurn(body,options),/COACH_RECOVERY_REQUIRED/)
    assert.equal(checks,2)
    const urgent={...body,message:'I want to kill myself.'}
    assert.equal((await myCoachGenerativeTurn(urgent,options)).mode,'safety')
    const response=await new Response(await myCoachGenerativeStreamTurn(urgent,options)).text()
    assert.match(response,/"mode":"safety"/)
    assert.equal(checks,2)
  })
  await t.test('generic timed Brain paths require an active server clock after intake and never call a provider at its limit',async()=>{
    const body={personaId:'mira',locale:'en',consent:true,courseSessionId:'goal_motivation',message:'I want calmer evenings after work.',
      openingHistory:['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes'],turns:[]}
    for(const status of ['unknown','not_started','paused','time_limit','unavailable']){
      const options={env:{HH_COACHING_BRAIN_ENABLED:'true'},requireRecovery:async()=>({logicalTime:{status,historyKnown:false,elapsedSeconds:null}}),
        fetcher:()=>assert.fail('held clock called provider'),reserveModelCall:()=>assert.fail('held clock reserved quota')}
      await assert.rejects(myCoachGenerativeTurn(body,options),{status:409})
      await assert.rejects(myCoachGenerativeStreamTurn(body,options),{status:409})
      assert.equal((await myCoachGenerativeTurn({...body,message:'I want to kill myself.'},options)).mode,'safety')
      if(['unknown','not_started'].includes(status))assert.equal((await myCoachGenerativeTurn({...body,message:'Yes',openingHistory:[]},options)).stage,'opening')
    }
  })
  await t.test('a consent change invalidates a prepared draft choice, its acknowledged retry and transport access',async t=>{
    const priorFlag=process.env.HH_CLIENT_MEMORY_ENABLED
    process.env.HH_CLIENT_MEMORY_ENABLED='true'
    t.after(()=>{if(priorFlag===undefined)delete process.env.HH_CLIENT_MEMORY_ENABLED;else process.env.HH_CLIENT_MEMORY_ENABLED=priorFlag})
    const id=randomUUID(),accountId=randomUUID(),owner={id:accountId,claims:{sub:accountId,session_id:randomUUID()}}
    await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')",[accountId])
    const courseSessionId='introductory'
    const protocol={id,courseSessionId,personaId:'mira',locale:'en',startedAt:'2026-11-25T12:00:00.000Z',
      completedAt:'2026-11-25T12:01:00.000Z',durationSeconds:60,turns:[{role:'user',content:'A synthetic goal'},{role:'assistant',content:'What matters most?'}]}
    await saveCoachDraft(config,owner,{consent:true,revision:1,value:{courseSessionId,protocol}})
    const input={id,revision:1,coachId:'max'}
    const prepare=async()=> (await resumeCoachDraft(config,owner,{...input,action:'prepare-resume'})).recovery
    const choose=proof=>resumeCoachDraft(config,owner,{...input,action:'resume',confirmed:true,recoveryMode:'continue',recoveryProof:proof})
    const consent=(expectedRevision,enabled)=>updateClientMemoryConsent(config,owner,{operationId:randomUUID(),expectedRevision,values:{memory_enabled:enabled}})
    const initial=await prepare()
    assert.equal(initial.consentRevision,0)
    await consent(0,true)
    await assert.rejects(choose(initial.proof),{status:409})
    const optedIn=await prepare()
    assert.equal(optedIn.consentRevision,1)
    await choose(optedIn.proof)
    const scope={draftId:id,mode:'continue',personaId:'max',courseSessionId}
    assert.ok(await readDirectCoachDraftDecision(config,owner,scope))
    await consent(1,false)
    await assert.rejects(choose(optedIn.proof),{status:409})
    await assert.rejects(readDirectCoachDraftDecision(config,owner,scope),{status:409})
    const fresh=await resumeCoachDraft(config,owner,{...input,revision:2,action:'prepare-resume'})
    assert.equal(fresh.recovery.consentRevision,2)
  })
  await t.test('ordinary draft S00 authorizes only the chosen owner, draft revision and coach',async()=>{
    const owner={...first,claims:{...first.claims,session_id:randomUUID()}}
    const id=randomUUID(), courseSessionId='introductory'
    const startedAt='2026-11-25T12:00:00.000Z', completedAt='2026-11-25T12:01:00.000Z'
    const protocol={id,courseSessionId,personaId:'mira',locale:'en',startedAt,completedAt,durationSeconds:60,
      turns:[{role:'user',content:'Private past statement'},{role:'assistant',content:'What matters most to you?'}]}
    await saveCoachDraft(config,owner,{consent:true,revision:1,value:{courseSessionId,protocol}})
    const input={id,revision:1,coachId:'max'}
    await assert.rejects(resumeCoachDraft(config,owner,{...input,action:'resume',confirmed:true}),{status:409})
    const {recovery}=await resumeCoachDraft(config,owner,{...input,action:'prepare-resume'})
    assert.deepEqual(recovery.modes,['continue','restart'])
    assert.equal(recovery.previousCoach,'mira')
    assert.equal(recovery.elapsedSeconds,60)
    assert.equal(recovery.pendingQuestion,'What matters most to you?')
    assert.doesNotMatch(JSON.stringify(recovery),/Private past statement/)
    const choice={...input,action:'resume',confirmed:true,recoveryMode:'continue',recoveryProof:recovery.proof}
    await assert.rejects(resumeCoachDraft(config,second,choice),{status:409})
    await assert.rejects(resumeCoachDraft(config,owner,{...choice,coachId:'caesar'}),{status:409})
    const restored=await resumeCoachDraft(config,owner,choice)
    assert.equal(restored.draft.id,id)
    assert.equal(restored.draft.privateCoachId,'max')
    assert.equal(restored.draft.revision,2)
    assert.equal(restored.draft.protocol.turns[0].content,'Private past statement')
    assert.equal(restored.continuity.mode,'continue')
    assert.deepEqual(await resumeCoachDraft(config,owner,choice),restored)
    const scope={draftId:id,mode:'continue',personaId:'max',courseSessionId}
    const decision=await readDirectCoachDraftDecision(config,owner,scope)
    assert.match(decision,/^[a-f0-9]{64}$/)
    assert.equal(await readDirectCoachDraftDecision(config,owner,{...scope,protocolId:id}),decision)
    await assert.rejects(readDirectCoachDraftDecision(config,owner,{...scope,protocolId:randomUUID()}),{status:409})
    const history=await readDirectCoachDraftDecision(config,owner,scope,{includeMethodHistory:true})
    assert.equal(history.decision,decision)
    assert.equal(history.personaId,'mira')
    assert.equal(history.locale,'en')
    assert.equal(history.turns[0].content,'Private past statement')
    await assert.rejects(readDirectCoachDraftDecision(config,second,scope,{includeMethodHistory:true}),{status:409})
    await assert.rejects(readDirectCoachDraftDecision(config,{...owner,claims:{...owner.claims,session_id:randomUUID()}},scope),{status:409})
    await assert.rejects(readDirectCoachDraftDecision(config,owner,{...scope,courseSessionId:'life_direction'}),{status:409})
    await assert.rejects(resumeCoachDraft(config,owner,{...choice,recoveryMode:'restart'}),{status:409})
    const {recovery:restart}=await resumeCoachDraft(config,owner,{...input,revision:2,action:'prepare-resume'})
    const restarted=await resumeCoachDraft(config,owner,{...choice,revision:2,recoveryMode:'restart',recoveryProof:restart.proof})
    await assert.rejects(readDirectCoachDraftDecision(config,owner,scope),{status:409})
    const restartScope={...scope,mode:'restart',protocolId:id}
    const empty=await readDirectCoachDraftDecision(config,owner,restartScope,{includeMethodHistory:true})
    assert.match(empty.decision,/^[a-f0-9]{64}$/)
    assert.deepEqual(empty.turns,[])
    assert.equal(restarted.draft.courseSessionId,courseSessionId)
    assert.equal(restarted.draft.protocol.startedAt,startedAt)
    assert.equal(restarted.draft.id,id)
    assert.equal(restarted.draft.traversal.startTurnIndex,protocol.turns.length)
    assert.deepEqual(restarted.draft.protocol.turns,restored.draft.protocol.turns)
    assert.deepEqual(await resumeCoachDraft(config,owner,{...choice,revision:2,recoveryMode:'restart',recoveryProof:restart.proof}),restarted)
    await assert.rejects(readDirectCoachDraftDecision(config,owner,{...restartScope,protocolId:randomUUID()}),{status:409})
    const {recovery:preserved}=await resumeCoachDraft(config,owner,{...input,revision:3,action:'prepare-resume'})
    assert.equal(preserved.elapsedSeconds,60)
    assert.equal(preserved.pendingQuestion,null)
    const updated={...protocol,durationSeconds:65,turnLayout:'chronological',
      turns:[...restarted.draft.protocol.turns,{role:'assistant',coachId:'max',content:'Would you like to begin again?'}]}
    const write=(actor,p)=>saveCoachDraft(config,actor,{consent:true,revision:4,value:{courseSessionId,protocol:p}})
    await assert.rejects(write({...owner,claims:{...owner.claims,session_id:randomUUID()}},updated),{status:409})
    await assert.rejects(write(owner,{...updated,durationSeconds:0}),{status:409})
    await assert.rejects(write(owner,{...updated,turns:[...protocol.turns,{...updated.turns.at(-1),coachId:'mira'}]}),{status:409})
    assert.equal((await write(owner,updated)).id,id)
    const next={...input,revision:4,action:'prepare-resume'}
    const {recovery:nextOffer}=await resumeCoachDraft(config,owner,next)
    assert.equal(nextOffer.pendingQuestion,'Would you like to begin again?')
    await resumeCoachDraft(config,owner,{...choice,revision:4,recoveryProof:nextOffer.proof})
    const active=await readDirectCoachDraftDecision(config,owner,{...scope,protocolId:id},{includeMethodHistory:true})
    assert.deepEqual(active.turns,[updated.turns.at(-1)])
    await assert.rejects(readDirectCoachDraftDecision(config,owner,restartScope),{status:409})

  })
  await t.test('structured course and private profile gates require the exact S00 and remain revision bound',async()=>{
    const {coachOpeningProgress,coachOpeningProtocolSnapshot}=await import('../../lib/coaching/coach-opening-protocol.mjs')
    const {prepareDirectCoachRecovery,confirmDirectCoachRecovery}=await import('../../lib/coaching/coach-session-recovery.mjs')
    const owner={...first,claims:{...first.claims,session_id:randomUUID()}}
    const personaId='mira',locale='en',time='2026-11-25T12:00:00.000Z'
    for(const profile of [false,true]){
      const courseSessionId=profile?'introductory':'goal_result',id=randomUUID()
      const history=profile?['Yes','Alice','Personal profile','I feel calm','Yes']:
        ['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes']
      const opening=coachOpeningProtocolSnapshot(coachOpeningProgress({turns:history,locale,personaId}))
      const turns=history.flatMap(content=>[{role:'user',content},{role:'assistant',content:'I am listening.'}])
      const protocol={id,personaId,locale,courseSessionId,turns,opening,startedAt:time,completedAt:time}
      const draft={consent:true,revision:1,value:{courseSessionId,protocol}}
      const headersFor=(overrides={},decision=null)=>{
        const scope={personaId,courseSessionId,sessionId:randomUUID(),protocolId:id,...overrides}
        const context={key:config.encryptionKey,actor:owner,confirmed:true,decision}
        const {challenge}=prepareDirectCoachRecovery(scope,context)
        const proof=confirmDirectCoachRecovery(scope,challenge,context)
        return new Headers({'X-HH-Coach-Session-ID':scope.sessionId,'X-HH-Coach-Recovery':proof,
          ...(scope.protocolId?{'X-HH-Coach-Protocol-ID':scope.protocolId}:{}),
          ...(scope.draftId?{'X-HH-Coach-Draft-ID':scope.draftId,'X-HH-Coach-Recovery-Mode':scope.mode}:{})})
      }
      const headers=headersFor(),step=profile?stepCoachProfileDraft:stepCoachCourseGate
      const start={action:profile?'profile-start':'course-gate-start',id,revision:1,consent:true,
        ...(profile?{}:{requestId:randomUUID()})}
      await assert.rejects(saveCoachDraft(config,owner,draft,{headers:headersFor({protocolId:randomUUID()})}),{code:'COACH_RECOVERY_REQUIRED'})
      await saveCoachDraft(config,owner,draft,{headers})
      await assert.rejects(step(config,owner,start),{code:'COACH_RECOVERY_REQUIRED'})
      await assert.rejects(step(config,owner,start,{headers:headersFor()}),{code:'COACH_RECOVERY_REQUIRED'})
      await assert.rejects(step(config,{...owner,claims:{...owner.claims,session_id:randomUUID()}},start,{headers}),{code:'COACH_RECOVERY_REQUIRED'})
      const result=await step(config,owner,start,{headers})
      const clock=!profile?await stepCoachDraftClock(config,owner,{action:'clock',id,operation:'start',operationId:randomUUID(),expectedClockRevision:0,confirmed:true},{headers}):null
      assert.equal(result.draft.revision,2)
      assert.ok(profile?result.draft.profileStep.pending:result.draft.courseGateStep.prompt)
      assert.equal(result.draft.entryRecoverySessionId,undefined)
      assert.equal(result.draft.recoveryDecision,undefined)
      const prepareChoice={action:'prepare-resume',id,revision:2,coachId:personaId}
      const {recovery:protectedGate}=await resumeCoachDraft(config,owner,prepareChoice)
      assert.deepEqual(protectedGate.modes,['continue','restart'])
      await assert.rejects(resumeCoachDraft(config,owner,{...prepareChoice,action:'resume',confirmed:true,
        recoveryMode:'restart',recoveryProof:protectedGate.proof.slice(0,-1)+'x'}),{status:409})
      assert.equal((await resumeCoachDraft(config,owner,prepareChoice)).recovery.pendingQuestion,protectedGate.pendingQuestion)
      if(!profile){
        const q=result.draft.courseGateStep.prompt
        const reply={action:'course-gate-answer',id,revision:2,consent:true,requestId:randomUUID(),promptId:q.id,content:'Work keeps me busy; Desired result / goal: I want more free time'}
        await assert.rejects(step(config,owner,reply),{code:'COACH_RECOVERY_REQUIRED'})
        const advanced=await step(config,owner,reply,{headers})
        assert.equal(advanced.draft.revision,3)
        const pending=advanced.draft.courseGateStep.prompt
        await stepCoachDraftClock(config,owner,{action:'clock',id,operation:'pause',operationId:randomUUID(),expectedClockRevision:clock.logicalTime.revision,leaseId:clock.leaseId},{headers})
        const selection={id,revision:3,coachId:personaId}
        const {recovery}=await resumeCoachDraft(config,owner,{...selection,action:'prepare-resume'})
        const resumed=await resumeCoachDraft(config,owner,{...selection,action:'resume',confirmed:true,
          recoveryMode:'continue',recoveryProof:recovery.proof})
        assert.deepEqual(recovery.modes,['continue','restart'])
        assert.deepEqual(resumed.draft.courseGateStep.prompt,pending)
        const scope={personaId,courseSessionId,draftId:id,mode:'continue',protocolId:null}
        const continuedHeaders=headersFor(scope,await readDirectCoachDraftDecision(config,owner,scope))
        const next={...reply,revision:resumed.draft.revision,requestId:randomUUID(),promptId:pending.id,content:'yes'}
        await assert.rejects(step(config,owner,next,{headers}),{code:'COACH_RECOVERY_REQUIRED'})
        const accepted=await step(config,owner,next,{headers:continuedHeaders})
        assert.equal(accepted.draft.revision,5)
        const proposed=accepted.draft.courseGateStep.volunteeredAnswer
        assert.equal(proposed.quote,'I want more free time')
        assert.equal(accepted.draft.protocol.turns[proposed.sourceTurnIndex].content,reply.content)
        assert.equal(accepted.draft.courseGateStep.acceptedCount,1)
        const repeated=await step(config,owner,{...next,revision:5,requestId:randomUUID(),
          promptId:accepted.draft.courseGateStep.prompt.id,content:proposed.quote},{headers:continuedHeaders})
        assert.equal(repeated.draft.courseGateStep.prompt.kind,'confirm')
        assert.equal(repeated.draft.courseGateStep.acceptedCount,1)
      }else{
        const pending=result.draft.profileStep.pending
        const answer={action:'profile-answer',id,revision:2,consent:true,requestId:randomUUID(),
          questionId:pending.id,questionTurnId:pending.turnId,content:'5'}
        const answered=await step(config,owner,answer,{headers})
        assert.equal(answered.requestId,answer.requestId)
        assert.deepEqual(await step(config,owner,answer),answered,'lost response is an owner readback without another profile step')
        await assert.rejects(step(config,owner,{...answer,content:'9'},{headers}),{code:'MY_COACH_DRAFT_CONFLICT'})
        await assert.rejects(step(config,{...second,claims:{...second.claims,session_id:randomUUID()}},answer,{headers}),{code:'MY_COACH_DRAFT_CONFLICT'})
        assert.ok(answered.draft.protocol.lifeBalanceCheckin?.receipt)
        assert.equal(answered.draft.profileDraftReceipts,undefined)
        const choice={action:'prepare-resume',id,revision:3,coachId:personaId}
        const prepared=await resumeCoachDraft(config,owner,choice)
        const selected={...choice,action:'resume',confirmed:true,recoveryMode:'restart',recoveryProof:prepared.recovery.proof}
        const restarted=await resumeCoachDraft(config,owner,selected)
        assert.equal(restarted.draft.protocol.id,id)
        assert.equal(restarted.draft.privateProfileV3Requested,true)
        assert.equal(restarted.draft.profileStep,undefined)
        assert.equal(restarted.draft.protocol.lifeBalanceCheckin,undefined)
        assert.equal(restarted.draft.traversal.reopenedProfileFields.length,17)
        assert.deepEqual(restarted.draft.protocol.turns,answered.draft.protocol.turns)
        assert.equal((await resumeCoachDraft(config,owner,selected)).draft.revision,4)
        const oldAction=await step(config,owner,answer)
        assert.equal(oldAction.requestId,answer.requestId)
        assert.equal(oldAction.draft.revision,4)
        assert.equal(oldAction.draft.profileStep,undefined,'an old receipt cannot restart an earlier Director')
        assert.deepEqual(oldAction.draft.protocol.turns,answered.draft.protocol.turns)
        const {openSealed}=await import('../../lib/app/crypto.js')
        const {verifyCoachProfileArchiveProof}=await import('../../lib/app/my-coach-profile-proof.js')
        const encrypted=(await admin.query('select payload_ciphertext from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2',[owner.id,id])).rows[0]
        const stored=openSealed(encrypted.payload_ciphertext,{accountId:owner.id,recordId:id,field:'my_coach.draft'},config)
        assert.equal(stored.profileDraftReceipts.length,1)
        assert.equal(stored.profileDraftReceipts[0].id,answer.requestId)
        assert.deepEqual(stored.traversalHistory[0].lifeBalanceCheckin,answered.draft.protocol.lifeBalanceCheckin)
        assert.equal(verifyCoachProfileArchiveProof(config,owner,stored.protocol,stored.traversalHistory[0].lifeBalanceCheckin),true)
        const recoveryScope={personaId,courseSessionId,protocolId:id,draftId:id,mode:'restart'}
        const reopenedHeaders=headersFor(recoveryScope,await readDirectCoachDraftDecision(config,owner,recoveryScope))
        await assert.rejects(step(config,owner,{...start,revision:4},{headers:reopenedHeaders}),{status:400})
        const freshOpening=turns.map(row=>row.role==='assistant'?{...row,coachId:personaId}:row)
        await saveCoachDraft(config,owner,{consent:true,revision:5,value:{courseSessionId,privateProfileV3Requested:true,
          protocol:{...restarted.draft.protocol,opening,turnLayout:'chronological',turns:[...restarted.draft.protocol.turns,...freshOpening]}}})
        const reopened=await step(config,owner,{...start,revision:5},{headers:reopenedHeaders})
        assert.equal(reopened.draft.profileStep.pending.axis,pending.axis)
        assert.equal(reopened.draft.profileStep.pending.slot,'current')
        assert.equal(reopened.draft.protocol.lifeBalanceCheckin,undefined)
        assert.equal((await step(config,owner,answer)).draft.revision,6,'receipt survives an ordinary checkpoint and a later legacy step')
        const legacyId=randomUUID()
        await saveCoachDraft(config,owner,{...draft,value:{...draft.value,protocol:{...protocol,id:legacyId}}})
        await assert.rejects(step(config,owner,{...start,id:legacyId},
          {headers:headersFor({protocolId:legacyId})}),{code:'COACH_RECOVERY_REQUIRED'})
      }

      // A typed writer may enter a restarted ordinary draft only once the
      // current traversal has its own opening, and must preserve the boundary.
      const another=randomUUID(),fork={...protocol,id:another}
      await saveCoachDraft(config,owner,{...draft,value:{courseSessionId,protocol:fork}})
      const scope={personaId,courseSessionId,protocolId:another,draftId:another,mode:'restart'}
      const choose={action:'prepare-resume',id:another,revision:1,coachId:personaId}
      const prepared=await resumeCoachDraft(config,owner,choose)
      const restart=await resumeCoachDraft(config,owner,{...choose,action:'resume',confirmed:true,recoveryMode:'restart',recoveryProof:prepared.recovery.proof})
      const restoredHeaders=headersFor(scope,await readDirectCoachDraftDecision(config,owner,scope))
      const typed={...start,id:another,revision:2}
      await assert.rejects(step(config,owner,typed,{headers:restoredHeaders}),{status:profile?400:409})
      const newTurns=turns.map(row=>row.role==='assistant'?{...row,coachId:personaId}:row)
      await saveCoachDraft(config,owner,{consent:true,revision:3,value:{courseSessionId,protocol:{
        ...fork,turnLayout:'chronological',turns:[...turns,...newTurns]}}})
      if(!profile)await stepCoachDraftClock(config,owner,{action:'clock',id:another,operation:'start',operationId:randomUUID(),expectedClockRevision:0,confirmed:true},{headers:restoredHeaders})
      const typedResult=await step(config,owner,{...typed,revision:3},{headers:restoredHeaders})
      assert.deepEqual(typedResult.draft.traversal,restart.draft.traversal)
      assert.equal(typedResult.draft.traversal.startTurnIndex,turns.length)
      assert.ok(profile?typedResult.draft.profileStep.pending:typedResult.draft.courseGateStep.prompt)
    }
  })
  const grant = (owner, expectedRevision, values) => updateClientMemoryConsent(config, owner, { expectedRevision, values, operationId: randomUUID() })

  async function revokeDuringVoiceReservation(owner, entry, providerEnv) {
    let connections = 0
    const request = { action:'voice_open', encounterId:entry.id, revision:entry.revision, operationId:randomUUID() }
    const transport = {
      env:providerEnv, country:'CA',
      reserveModelCall:()=>grant(owner, 0, {memory_enabled:false}),
      connectGemini:()=>{ connections++; throw new Error('unexpected provider connection') },
    }
    await assert.rejects(encounter.openMyCoachAcquaintanceVoice(config, owner, request, transport), {status:403})
    assert.equal(connections, 0)
  }
  const allow = { memory_enabled: true, sensitive_enabled: true, third_party_inference_enabled: true }
  await t.test('Mini uses encrypted owner storage across reconnect and consent revocation', async child => {
    const owner=actor(),other=actor()
    await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active'),($2,'active','active')",[owner.id,other.id])
    const identity={runId:randomUUID(),protocolId:randomUUID()}
    const storageConsent={memory_enabled:true,sensitive_enabled:true}
    const start={...identity,action:'start',locale:'en',personaId:'mira',consent:'explicit_client_session_consent'}
    await assert.rejects(()=>writeTrustedMyCoachMini(config,owner,start),{status:403})
    await grant(owner,0,storageConsent);await grant(other,0,storageConsent)
    await assert.rejects(()=>writeTrustedMyCoachMini(config,owner,{...start,consent:'synthetic_trial_only'}),{status:409})
    let at=Date.now()
    child.mock.method(Date,'now',()=>at)
    let view=await writeTrustedMyCoachMini(config,owner,start)
    const deadline=view.deadlineAt
    const write=async (action,fields={})=>{
      view=await writeTrustedMyCoachMini(config,owner,{...identity,action,expectedRevision:view.revision,...fields})
      return view
    }
    await write('connect',{connectionId:'postgres-first'})
    at+=22000
    const question=antiStressMiniScenario('en').fields.find(field=>field.id==='stress_before').question
    for(const [index,text] of [question,'6',antiStressReviewEcho('6'),'Yes'].entries()){
      await write('turn',{connectionId:'postgres-first',turnId:'synthetic-turn-'+index,role:index%2?'client':'coach',
        proof:'server_observed_final_turn',text})
      at+=100
    }
    await write('disconnect',{connectionId:'postgres-first'})
    await closeDatabase()
    at+=30000
    assert.equal((await readSavedMyCoachMini(config,owner,identity)).deadlineAt,deadline)
    assert.equal(await readSavedMyCoachMini(config,other,identity),null)
    await write('connect',{connectionId:'postgres-second'})
    assert.equal(view.progress.remainingMs,deadline-at)
    await assert.rejects(()=>write('disconnect',{connectionId:'postgres-first'}),{status:409})
    await write('close')
    const saved=await readSavedMyCoachMini(config,owner,identity)
    assert.equal(saved.daybook.result.stress.before,6)
    assert.equal(saved.progress.activeStage,null)
    const {rows}=await admin.query('select payload_ciphertext from app_private.personal_coaching_sessions where account_id=$1',[owner.id])
    assert.equal(rows.length,1)
    assert.doesNotMatch(rows[0].payload_ciphertext,/synthetic-turn|myCoachMiniCiphertexts/)
    await grant(owner,1,{memory_enabled:false})
    assert.equal(await readSavedMyCoachMini(config,owner,identity),null)
    await grant(owner,2,storageConsent)
    assert.equal(await readSavedMyCoachMini(config,owner,identity),null,'a new consent revision cannot reopen the old session')
  })
  const read = owner => encounter.readMyCoachAcquaintance(config, owner, env)
  const policyVersion = encounter.myCoachAcquaintanceAvailability(env).policy.version
  async function confirmEntry(owner, body, providerEnv=env, country=null, mode, native=false) {
    const {personaId,locale,reuseProfile,policyVersion}=body
    const {recovery}=await encounter.prepareMyCoachAcquaintance(config,owner,
      {action:'prepare',personaId,locale,reuseProfile,policyVersion},providerEnv,country,{native,text:body.action==='start-text'})
    return {...body,recoveryProof:recovery.proof,recoveryMode:mode||recovery.modes[0]}
  }
  async function launch(owner, personaId, locale = 'en', operationId = randomUUID(), reuseProfile = true) {
    const body=await confirmEntry(owner,{ action: 'start', personaId, locale, operationId, reuseProfile, accepted: true, privateSave: true, policyVersion })
    return encounter.startMyCoachAcquaintance(config,owner,body,env)
  }
  await t.test('owner start, private Director and rail use the same immutable published introduction',async test=>{
    const {authoredProtocolTemplates}=await import('../../lib/coaching/protocol-template-seed.mjs')
    const {writeProtocolStudio}=await import('../../lib/app/protocol-template-registry.js')
    const {template}=authoredProtocolTemplates().find(row=>row.current&&row.template.sessionId==='acquaintance')
    const current=process.env.HH_PROTOCOL_REGISTRY_ENABLED
    process.env.HH_PROTOCOL_REGISTRY_ENABLED='true'
    test.after(()=>{if(current===undefined)delete process.env.HH_PROTOCOL_REGISTRY_ENABLED;else process.env.HH_PROTOCOL_REGISTRY_ENABLED=current})
    const owners=[actor(),actor(),actor()]
    for(const owner of owners){
      owner.claims.session_id=randomUUID()
      await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')",[owner.id])
    }
    const text=owner=>({action:'start-text',personaId:'max',locale:'en',operationId:randomUUID(),reuseProfile:true,accepted:true,privateSave:true,policyVersion:'hh-acquaintance-first-party-v1'})
    const launchText=async owner=>encounter.startMyCoachAcquaintanceText(config,owner,await confirmEntry(owner,text(owner)))
    const old=(await launchText(owners[0])).encounter
    assert.equal(old.template.templateVersion,template.templateVersion)
    const late=await confirmEntry(owners[1],text(owners[1]))
    const edit={collection:'fields',id:template.fields[0].id,property:'question',locale:'en',text:'Which name should I use for you today?'}
    const write=(action,expectedHeadRevision,expectedDraftRevision,extra={})=>writeProtocolStudio(admin,owners[0].id,
      {action,expectedHeadRevision,expectedDraftRevision,sessionId:'acquaintance',...extra})
    const archivedStage={collection:'stages',id:template.stages[0].id,property:'label',locale:'ru',text:'Сохранённая редакция знакомства'}
    const archivedLabel={collection:'fields',id:template.fields[0].id,property:'label',locale:'ru',text:'Имя в этой редакции'}
    await write('save',1,0,{edits:[edit,archivedStage,archivedLabel]})
    const published=await write('publish',1,1)
    await assert.rejects(encounter.startMyCoachAcquaintanceText(config,owners[1],late),{code:'MY_COACH_ACQUAINTANCE_RECOVERY_REQUIRED'})
    const voice=await confirmEntry(owners[1],{...text(owners[1]),action:'start',policyVersion},env,'CA','start',true)
    const opened=(await encounter.startMyCoachAcquaintanceSession(config,owners[1],voice,{env,country:'CA'})).encounter
    assert.equal(opened.template.templateVersion,published.version)
    assert.equal(opened.template.questions[0].question,edit.text)
    const authorized=await encounter.authorizeMyCoachAcquaintanceSession(config,owners[1],{encounterId:opened.id,personaId:'max',locale:'en'},{env,country:'CA'})
    assert.ok(authorized.setup.setup.systemInstruction.parts[0].text.includes(edit.text))
    const resumed=(await launchText(owners[0])).encounter
    assert.equal(resumed.id,old.id)
    assert.deepEqual(resumed.template,old.template)
    await write('rollback',2,0,{version:template.templateVersion})
    assert.equal((await launchText(owners[2])).encounter.template.templateVersion,old.template.templateVersion)
    assert.equal((await encounter.readMyCoachAcquaintance(config,owners[1],env,'CA')).encounter.template.templateVersion,published.version)
    const restart=await confirmEntry(owners[1],{...text(owners[1]),action:'start',policyVersion},env,'CA','restart',true)
    await encounter.startMyCoachAcquaintanceSession(config,owners[1],restart,{env,country:'CA'})
    const archive=await encounter.readMyCoachAcquaintance(config,owners[1],env,'CA',null,'ru')
    const previous=archive.sessions.find(session=>session.id===opened.id)
    const {acquaintanceArchiveScenario}=await import('../../lib/coaching/acquaintance-template-view.mjs')
    assert.equal(previous.protocol.templateVersion,published.version)
    assert.equal(acquaintanceArchiveScenario(previous.protocol,'ru',previous.archiveTemplate).stages[0].title,archivedStage.text)
    assert.equal(previous.archiveTemplate.questions.find(q=>q.id===template.fields[0].questionId).label,archivedLabel.text)
    assert.equal(archive.encounter.archiveTemplate.stages[0].title,template.stages[0].label.ru)
    assert.equal(acquaintanceArchiveScenario(previous.protocol,'ru',archive.encounter.archiveTemplate),null)
    assert.equal(acquaintanceArchiveScenario(previous.protocol,'es',previous.archiveTemplate),null)
    assert.equal(acquaintanceArchiveScenario(previous.protocol,'ru',null),null)
    const english=(await encounter.readMyCoachAcquaintance(config,owners[1],env,'CA',null,'en')).sessions.find(s=>s.id===opened.id)
    assert.equal(english.archiveTemplate.questions.find(q=>q.id===template.fields[0].questionId).question,edit.text)
    assert.equal((await encounter.readMyCoachAcquaintance(config,owners[0],env,'CA',null,'ru')).sessions.some(s=>s.id===opened.id),false)
    assert.equal(acquaintanceArchiveScenario({scenarioVersion:'hh-coach-acquaintance-v3'},'ru').version,'hh-coach-acquaintance-v3')
    assert.equal(acquaintanceArchiveScenario({scenarioVersion:'unknown'},'ru'),null)
  })
  await t.test('Mini Studio publication changes the next owner start and preserves encrypted pinned and legacy sessions',async child=>{
    const {seedProtocolTemplates}=await import('../../lib/coaching/protocol-template-seed.mjs')
    const {writeProtocolStudio}=await import('../../lib/app/protocol-template-registry.js')
    await seedProtocolTemplates(admin)
    let now=Date.now()
    child.mock.method(Date,'now',()=>now)
    const oldFlag=process.env.HH_PROTOCOL_REGISTRY_ENABLED
    child.after(()=>{if(oldFlag===undefined)delete process.env.HH_PROTOCOL_REGISTRY_ENABLED;else process.env.HH_PROTOCOL_REGISTRY_ENABLED=oldFlag})
    const owner=actor(),other=actor(),sessionId='anti_stress_mini'
    for(const user of [owner,other]){
      await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')",[user.id])
      await grant(user,0,{memory_enabled:true,sensitive_enabled:true})
    }
    const start=()=>writeTrustedMyCoachMini(config,owner,{action:'start',runId:randomUUID(),protocolId:randomUUID(),
      locale:'es',personaId:'mira',consent:'explicit_client_session_consent'})
    const row=view=>view.progress.groups.flatMap(stage=>stage.children).find(field=>field.fieldId==='stress_before')
    const read=(view,who=owner)=>readSavedMyCoachMini(config,who,view.selection)
    process.env.HH_PROTOCOL_REGISTRY_ENABLED='false'
    const legacy=await start()
    assert.equal(legacy.templateVersion,undefined)
    process.env.HH_PROTOCOL_REGISTRY_ENABLED='true'
    const original=await start(),originalQuestion=row(original).question
    assert.equal(original.templateVersion,antiStressMiniScenario('es').version)
    const edit={collection:'fields',id:'stress_before',property:'question',locale:'es',text:'¿Cuánta tensión sientes ahora, de cero a diez?'}
    const studio=(action,expectedHeadRevision,expectedDraftRevision,extra={})=>writeProtocolStudio(admin,owner.id,
      {sessionId,action,expectedHeadRevision,expectedDraftRevision,...extra})
    await studio('save',1,0,{edits:[edit]})
    const published=await studio('publish',1,1)
    let updated=await start()
    assert.equal(updated.templateVersion,published.version)
    assert.equal(row(updated).question,edit.text)
    assert.notEqual(edit.text,originalQuestion)
    assert.equal(row(await read(legacy)).question,originalQuestion)
    assert.equal(row(await read(original)).question,originalQuestion)
    const write=(action,rest={})=>writeTrustedMyCoachMini(config,owner,{...updated.selection,action,expectedRevision:updated.revision,...rest})
    const connectionId='mini-studio-probe'
    updated=await write('connect',{connectionId})
    now+=22000
    for(const [index,text] of [edit.text,'6',antiStressReviewEcho('6','es'),'Sí'].entries()){
      updated=await write('turn',{connectionId,turnId:'edited-'+index,role:index%2?'client':'coach',proof:'server_observed_final_turn',text})
    }
    now+=51000
    const resourceFields=antiStressMiniScenario('es').fields.filter(f=>['ground_anchor','resource_selected','resource_phrase'].includes(f.id))
    const quotes=['Noto los pies en la alfombra','Prefiero el apoyo de la silla','Elijo mi propia frase tranquila']
    const echo=antiStressBatchReviewEcho(resourceFields.map((field,i)=>({label:field.label,quote:quotes[i]})),'es')
    for(const [i,text] of [resourceFields[0].question,quotes.join('; '),echo].entries()){
      updated=await write('turn',{connectionId,turnId:'mixed-mini-'+i,role:i===1?'client':'coach',proof:'server_observed_final_turn',text})
    }
    assert.deepEqual(updated.pendingReview.fields.map(f=>f.fieldId),resourceFields.map(f=>f.id))
    const pendingBatch=updated.pendingReview
    updated=await write('turn',{connectionId,turnId:'unrelated-turn',role:'client',proof:'server_observed_final_turn',text:'Un momento, por favor'})
    assert.deepEqual(updated.pendingReview,pendingBatch)
    const batch={...updated.selection,action:'owner_review',expectedRevision:updated.revision,eventId:randomUUID(),batchId:updated.pendingReview.batchId,
      decisions:resourceFields.map((field,i)=>({fieldId:field.id,decision:['confirm','correct','skip'][i],...(i===1?{value:'Prefiero apoyar los pies'}:{})}))}
    await assert.rejects(()=>writeTrustedMyCoachMini(config,other,batch),{status:409})
    await assert.rejects(()=>writeTrustedMyCoachMini(config,owner,{...batch,expectedRevision:batch.expectedRevision-1}),{status:409})
    await assert.rejects(()=>writeTrustedMyCoachMini(config,owner,{...batch,decisions:[{fieldId:'practice_consent',decision:'confirm'},...batch.decisions.slice(1)]}),{status:409})
    updated=await writeTrustedMyCoachMini(config,owner,batch)
    assert.equal(updated.revision,batch.expectedRevision+1)
    assert.deepEqual(await writeTrustedMyCoachMini(config,owner,batch),updated)
    const resourceRows=view=>resourceFields.map(field=>view.progress.groups.flatMap(group=>group.children).find(row=>row.fieldId===field.id))
    assert.deepEqual(resourceRows(updated).map(row=>[row.status,row.value]),[['confirmed',quotes[0]],['confirmed','Prefiero apoyar los pies'],['skipped',null]])
    updated=await write('close')
    assert.deepEqual(resourceRows(await read(updated)),resourceRows(updated))
    assert.equal((await read(updated)).daybook.result.stress.before,6)
    await studio('rollback',2,0,{version:original.templateVersion})
    assert.equal(row(await start()).question,originalQuestion)
    await closeDatabase()
    process.env.HH_PROTOCOL_REGISTRY_ENABLED='false'
    const restored=await read(updated)
    assert.equal(restored.templateVersion,published.version)
    assert.equal(row(restored).question,edit.text)
    assert.equal(restored.daybook.result.stress.before,6)
    assert.equal(await read(updated,other),null)
    await grant(owner,1,{memory_enabled:false})
    assert.equal(await read(updated),null)
  })
  await t.test('private native acquaintance preserves an exhausted Free Live balance and its own deadline',async()=>{
    const owner=actor()
    owner.claims.session_id=randomUUID()
    await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')",[owner.id])
    const prior=randomUUID()
    await admin.query(`insert into app_private.coaching_free_allowance_leases
      (account_id,operation_id,protocol_id,calendar_day,started_at,expires_at,reserved_seconds,verified_seconds)
      values ($1,$2,$2,(now() at time zone 'UTC')::date,now()-interval '2800 seconds',now()-interval '100 seconds',2700,2700)`,[owner.id,prior])
    const input={action:'start',personaId:'mira',locale:'en',operationId:randomUUID(),reuseProfile:false,
      accepted:true,privateSave:true,policyVersion}
    const start=await encounter.startMyCoachAcquaintanceSession(config,owner,
      await confirmEntry(owner,input,env,'CA','start',true),{env,country:'CA'})
    const first={encounterId:start.encounter.id,personaId:'mira',locale:'en',connectionId:randomUUID()}
    const nextConnection={...first,connectionId:randomUUID()}
    const before=await readTrustedFreeCoachingAllowance(config,owner)
    assert.equal(before.accountId,owner.id)
    assert.equal(before.remainingSeconds,0)
    assert.equal(before.timezone,'UTC')
    assert.match(before.resetAt,/T00:00:00\.000Z$/)
    assert.equal(before.busy,false)
    assert.equal((await readTrustedFreeCoachingAllowance(config,second)).remainingSeconds,2700)
    // Even a stale internal caller that passes the old option cannot debit Free.
    const lease=await encounter.reserveMyCoachAcquaintanceConnection(config,owner,first,{sharedAllowance:true})
    assert.equal(lease.providerDeadlineAt,start.encounter.deadlineAt)
    assert.equal(lease.dailyAllowanceDeadlineAtMs,null)
    assert.deepEqual(await readTrustedFreeCoachingAllowance(config,owner),before)
    await encounter.authorizeMyCoachAcquaintanceSession(config,owner,first,{env,country:'CA'})
    await encounter.releaseMyCoachAcquaintanceConnection(config,owner,first,{sharedAllowance:true,receipt:{elapsedMs:1}})
    const reconnect=await encounter.reserveMyCoachAcquaintanceConnection(config,owner,nextConnection)
    assert.equal(reconnect.providerDeadlineAt,lease.providerDeadlineAt)
    await encounter.releaseMyCoachAcquaintanceConnection(config,owner,nextConnection)
    assert.deepEqual(await readTrustedFreeCoachingAllowance(config,owner),before)
    const {rows}=await admin.query(`select operation_id from app_private.coaching_free_allowance_leases
      where account_id=$1 and operation_id<>$2`,[owner.id,prior])
    assert.deepEqual(rows,[])
  })
  await t.test('aged facts remain owner-visible but S00 and coaches ask for current state again', async test => {
    const owner=actor()
    await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')",[owner.id])
    const edit=async (field,value,profileRevision)=>encounter.editMyCoachAcquaintanceProfile(config,owner,{
      action:'editProfile',field,value,profileRevision,confirmed:true,operationId:randomUUID(),
    })
    const saved=await edit('priorities','I need time to rest',0)
    await edit('occupation','I teach music',saved.profileRevision)
    const entry={action:'prepare',personaId:'mira',locale:'en',reuseProfile:true,policyVersion}
    const prepare=async ()=>(await encounter.prepareMyCoachAcquaintance(config,owner,entry,env)).recovery
    const coachFacts=()=>encounter.readMyCoachAcquaintanceCoachProjection(config,owner)
    assert.ok((await prepare()).facts.some(row=>row.id==='priorities'))
    assert.ok((await coachFacts()).items.some(row=>row.text.includes('I need time to rest')))
    test.mock.method(Date,'now',()=>Date.parse(saved.profile.find(row=>row.id==='priorities').recordedAt)+86400000)
    try{
      const ownerView=await read(owner)
      assert.ok(ownerView.profile.some(row=>row.id==='priorities'&&row.value==='I need time to rest'))
      assert.equal(ownerView.topicCoverage.find(row=>row.field==='priorities').status,'stale')
      assert.equal(ownerView.topicCoverage.find(row=>row.field==='occupation').status,'confirmed')
      const recovery=await prepare()
      assert.equal(recovery.protocolId,ownerView.acquaintanceProtocolId)
      assert.deepEqual(recovery.modes,['continue','restart'])
      assert.deepEqual(recovery.topicCoverage,ownerView.topicCoverage)
      assert.deepEqual(recovery.facts.map(row=>row.id),['occupation'])
      assert.deepEqual((await coachFacts()).items.map(row=>row.text),['occupation: I teach music'])
    }finally{
      test.mock.restoreAll()
    }
  })
  await t.test('first-party text persists and resumes without provider access or third-party consent',async()=>{
    const owner=actor()
    owner.claims.session_id=randomUUID()
    await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')", [owner.id])
    await grant(owner,0,{memory_enabled:true,sensitive_enabled:true,third_party_inference_enabled:false})
    const start={action:'start-text',personaId:'max',locale:'en',operationId:randomUUID(),reuseProfile:true,accepted:true,privateSave:true,
      policyVersion:'hh-acquaintance-first-party-v1'}
    await assert.rejects(encounter.startMyCoachAcquaintanceText(config,owner,start),{status:409})
    const confirmed=await confirmEntry(owner,start,{})
    const otherSession={...owner,claims:{...owner.claims,session_id:randomUUID()}}
    await assert.rejects(encounter.startMyCoachAcquaintanceText(config,otherSession,confirmed),{status:409})
    const opened=(await encounter.startMyCoachAcquaintanceText(config,owner,confirmed)).encounter
    assert.equal(opened.transport,'first_party_text')
    assert.match(opened.turns[0].content,/Max/i)
    const request={action:'text-turn',encounterId:opened.id,revision:opened.revision,operationId:randomUUID(),
      answerTo:opened.protocol.currentQuestion.questionId,message:'Call me Nina.'}
    const options={text:true,env:{},reserveModelCall:()=>assert.fail('used model quota'),
      connectGemini:()=>assert.fail('sent first-party text to a provider')}
    await assert.rejects(encounter.turnMyCoachAcquaintance(config,second,request,options),{status:409})
    const result=await encounter.turnMyCoachAcquaintance(config,owner,request,options)
    const retry=await encounter.turnMyCoachAcquaintance(config,owner,request,options)
    assert.equal(retry.already,true)
    assert.equal(result.encounter.candidates.some(row=>row.field==='preferred_name'&&row.value==='Nina'),true)
    const resumed=(await encounter.startMyCoachAcquaintanceText(config,owner,await confirmEntry(owner,{...start,operationId:randomUUID()},{},null,'continue'))).encounter
    assert.equal(resumed.id,opened.id)
    assert.equal(resumed.deadlineAt,opened.deadlineAt)
    assert.deepEqual(resumed.turns,result.encounter.turns)
    assert.deepEqual(resumed.protocol,result.encounter.protocol)
    assert.equal((await read(owner)).profile.length,0)
    const nameCandidate=resumed.candidates.find(c=>c.field==='preferred_name')
    const privateReview=await encounter.reviewMyCoachAcquaintance(config,owner,{action:'reviewFields',operationId:randomUUID(),
      encounterId:resumed.id,revision:resumed.revision,scenarioVersion:resumed.protocol.scenarioVersion,templateVersion:resumed.protocol.templateVersion??null,
      decisions:[{field:'preferred_name',answerId:nameCandidate.turnId,decision:'confirm'}]})
    assert.equal(privateReview.encounter.protocol.answers.find(a=>a.id===nameCandidate.turnId).status,'confirmed_by_client')
    assert.equal(privateReview.topicCoverage.find(r=>r.field==='preferred_name').status,'confirmed')
    assert.notEqual(privateReview.encounter.protocol.currentQuestion?.field,'preferred_name')
    assert.deepEqual((await read(owner)).profile,[])

    const closed=await encounter.finishMyCoachAcquaintanceSession(config,owner,{encounterId:opened.id,personaId:'max',locale:'en'},{text:true})
    assert.equal(closed.encounter.protocol.activeStageId,'S06')
    const saved=await encounter.reviewMyCoachAcquaintance(config,owner,{action:'review',encounterId:opened.id,
      revision:closed.encounter.revision,profileRevision:closed.profileRevision,approvedFields:['preferred_name'],shareApproved:true})
    assert.equal(saved.profile.find(row=>row.id==='preferred_name')?.value,'Nina')
  })
  await t.test('a My Page confirmation resolves the pending topic and an exhausted introduction opens review',async()=>{
    const owner=actor()
    owner.claims.session_id=randomUUID()
    await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')",[owner.id])
    await grant(owner,0,{memory_enabled:true,sensitive_enabled:true,third_party_inference_enabled:false})
    const open=async(locale)=>{
      const input={action:'start-text',personaId:'mira',locale,reuseProfile:true,accepted:true,privateSave:true,
        policyVersion:'hh-acquaintance-first-party-v1',operationId:randomUUID()}
      return encounter.startMyCoachAcquaintanceText(config,owner,await confirmEntry(owner,input,{}))
    }
    const edit=(field,value,profileRevision)=>encounter.editMyCoachAcquaintanceProfile(config,owner,{
      action:'editProfile',field,value,profileRevision,confirmed:true,operationId:randomUUID(),
    })
    const first=await open('en')
    assert.equal(first.encounter.protocol.currentQuestion.field,'preferred_name')
    let edited=await edit('preferred_name','Robin',first.profileRevision)
    assert.notEqual(edited.encounter.protocol.currentQuestion?.field,'preferred_name')
    assert.equal(edited.encounter.turns.at(-1).questionId,edited.encounter.protocol.currentQuestion.questionId)
    const {acquaintanceV5Coverage}=await import('../../lib/coaching/acquaintance-v5-coverage.mjs')
    for(const {field} of acquaintanceV5Coverage().filter(topic=>topic.field!=='preferred_name')){
      edited=await edit(field,'My synthetic answer',edited.profileRevision)
    }
    assert.equal(edited.encounter.phase,'ended')
    assert.equal(edited.encounter.protocol.currentQuestion,null)
    for(const locale of ['en','ru','es']){
      const fresh=await open(locale)
      assert.equal(fresh.encounter.phase,'ended')
      assert.equal(fresh.encounter.protocol.currentQuestion,null)
      assert.equal(fresh.encounter.turns.length,1)
      assert.doesNotMatch(fresh.encounter.turns[0].content,/[?¿]/u)
      assert.equal(fresh.encounter.candidates.length,0)
      assert.equal(fresh.profileRevision,edited.profileRevision)
      assert.equal(fresh.topicCoverage.filter(topic=>topic.status==='confirmed').length,22)
    }
  })
  await t.test('native encounter resumes the same private protocol and rejects old audio routes', async () => {
    const owner=actor()
    owner.claims.session_id=randomUUID()
    await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')", [owner.id])
    const start={action:'start',personaId:'mira',locale:'es',operationId:randomUUID(),reuseProfile:true,accepted:true,privateSave:true,policyVersion}
    const {startMyCoachAcquaintanceSession,authorizeMyCoachAcquaintanceSession}=encounter
    assert.equal(typeof startMyCoachAcquaintanceSession,'function')
    await assert.rejects(startMyCoachAcquaintanceSession(config,owner,start,{env:{},country:'CA'}),{status:503})
    await assert.rejects(startMyCoachAcquaintanceSession(config,owner,start,{env,country:null}),{status:503})
    await assert.rejects(startMyCoachAcquaintanceSession(config,owner,start,{env,country:'CA'}),{status:409})
    const confirmed=await confirmEntry(owner,start,env,'CA','start',true)
    const first=await startMyCoachAcquaintanceSession(config,owner,confirmed,{env,country:'CA'})
    const continuation=await confirmEntry(owner,{...start,operationId:randomUUID()},env,'CA','continue',true)
    const resumed=await startMyCoachAcquaintanceSession(config,owner,continuation,{env,country:'CA'})
    assert.equal(first.encounter.id,resumed.encounter.id)
    assert.equal(first.encounter.deadlineAt,resumed.encounter.deadlineAt)
    assert.deepEqual(resumed.encounter.turns,[])
    const binding={encounterId:first.encounter.id,personaId:'mira',locale:'es'}
    const authorized=await authorizeMyCoachAcquaintanceSession(config,owner,binding,{env,country:'CA'})
    assert.equal(authorized.deadlineAt,first.encounter.deadlineAt)
    assert.equal(authorized.setup.setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Erinome')
    await assert.rejects(authorizeMyCoachAcquaintanceSession(config,owner,{...binding,personaId:'max'},{env,country:'CA'}),{status:409})
    await assert.rejects(authorizeMyCoachAcquaintanceSession(config,second,binding,{env,country:'CA'}),{status:409})
    await assert.rejects(authorizeMyCoachAcquaintanceSession(config,{...owner,claims:{...owner.claims,session_id:randomUUID()}},
      binding,{env,country:'CA'}),{status:409})
    await assert.rejects(authorizeMyCoachAcquaintanceSession(config,owner,binding,{env,country:'CA',now:()=>first.encounter.deadlineAt}),{status:409})
    const firstConnection={...binding,connectionId:randomUUID()},newConnection={...binding,connectionId:randomUUID()}
    await encounter.reserveMyCoachAcquaintanceConnection(config,owner,firstConnection)
    await authorizeMyCoachAcquaintanceSession(config,owner,firstConnection,{env,country:'CA'})
    await encounter.reserveMyCoachAcquaintanceConnection(config,owner,newConnection)
    await assert.rejects(authorizeMyCoachAcquaintanceSession(config,owner,firstConnection,{env,country:'CA'}),{status:409})
    await encounter.releaseMyCoachAcquaintanceConnection(config,owner,firstConnection)
    await authorizeMyCoachAcquaintanceSession(config,owner,newConnection,{env,country:'CA'})
    await encounter.releaseMyCoachAcquaintanceConnection(config,owner,newConnection)
    const legacy={action:'voice_open',encounterId:binding.encounterId,revision:first.encounter.revision,operationId:randomUUID()}
    const mocks={env,country:'CA',reserveModelCall:()=>assert.fail('legacy voice quota reserved')}
    await assert.rejects(encounter.openMyCoachAcquaintanceVoice(config,owner,legacy,mocks),{status:409})
    const entry={...binding,operationId:randomUUID(),revision:resumed.encounter.revision,input:'I care about getting enough sleep.',output:authorized.nextQuestion.question,
      proposals:[{field:'priorities',evidenceQuote:'getting enough sleep',normalizedValue:'getting enough sleep'},
        {field:'occupation',evidenceQuote:'astronaut',normalizedValue:'astronaut'}]}
    const {recordMyCoachAcquaintanceLiveTurn,finishMyCoachAcquaintanceSession}=encounter
    assert.equal(typeof recordMyCoachAcquaintanceLiveTurn,'function')
    const turn=await recordMyCoachAcquaintanceLiveTurn(config,owner,entry)
    const repeated=await recordMyCoachAcquaintanceLiveTurn(config,owner,entry)
    assert.equal(turn.encounter.revision,entry.revision+1)
    assert.equal(repeated.encounter.revision,entry.revision+1)
    assert.equal(turn.encounter.protocol.currentQuestion.questionId,authorized.nextQuestion.id)
    assert.deepEqual(turn.encounter.turns.map(row=>[row.role,row.content]),[['user',entry.input],['assistant',entry.output]])
    assert.deepEqual(turn.encounter.candidates.map(row=>row.field),['priorities'])
    assert.equal(turn.profile.length,0)
    const pageView=await encounter.readMyCoachAcquaintance(config,owner,env,'CA')
    const prepare=await encounter.prepareMyCoachAcquaintance(config,owner,
      {action:'prepare',personaId:'mira',locale:'es',reuseProfile:true,policyVersion},env,'CA',{native:true})
    assert.deepEqual(pageView.topicCoverage,prepare.recovery.topicCoverage)
    assert.equal(pageView.topicCoverage.length,22)
    assert.equal(pageView.topicCoverage.find(row=>row.field==='priorities').status,'pending')
    assert.equal(pageView.topicCoverage.find(row=>row.field===turn.encounter.protocol.currentQuestion.field).status,'awaiting_answer')
    assert.equal(pageView.pendingQuestion,prepare.recovery.pendingQuestion)
    assert.match(pageView.continuation.href,/^\/es\/coaching\/sessions\?coach=mira&/)
    assert.match(pageView.continuation.href,/&acquaintance=continue$/)
    assert.equal(pageView.continuation.href.includes(binding.encounterId),false)
    assert.match((await encounter.readMyCoachAcquaintance(config,owner,{},'CA')).continuation.href,/&acquaintance=continue$/)
    assert.equal((await encounter.readMyCoachAcquaintance(config,owner,{HH_COACH_ACQUAINTANCE_ENABLED:'false'},'CA')).continuationUnavailable,true)
    assert.equal((await encounter.readMyCoachAcquaintance(config,second,env,'CA')).continuation,undefined)
    await assert.rejects(recordMyCoachAcquaintanceLiveTurn(config,owner,{...entry,output:'different'}),{status:409})
    await assert.rejects(recordMyCoachAcquaintanceLiveTurn(config,owner,{...entry,operationId:randomUUID(),revision:turn.encounter.revision},
      {now:()=>first.encounter.deadlineAt}),{status:409})
    const skipped=await recordMyCoachAcquaintanceLiveTurn(config,owner,{...binding,revision:turn.encounter.revision,
      operationId:randomUUID(),input:'paso',output:'Está bien.'})
    assert.equal(skipped.encounter.protocol.currentQuestion,null)
    assert.equal(skipped.encounter.protocol.answers.at(-1).status,'skipped_by_client')
    assert.notEqual(skipped.nextQuestion?.id,authorized.nextQuestion.id)
    const ended=await finishMyCoachAcquaintanceSession(config,owner,binding,{now:()=>first.encounter.deadlineAt+12})
    assert.equal(ended.encounter.phase,'ended')
    assert.equal(ended.encounters[0].endedAt,first.encounter.deadlineAt)
    const reviewed=await encounter.reviewMyCoachAcquaintance(config,owner,{action:'review',encounterId:binding.encounterId,
      revision:ended.encounter.revision,profileRevision:ended.profileRevision,approvedFields:['priorities'],shareApproved:true})
    assert.equal(reviewed.profile[0].value,'getting enough sleep')
    assert.equal(reviewed.encounters[0].endedAt,first.encounter.deadlineAt)
    const completedPage=await encounter.readMyCoachAcquaintance(config,owner,env,'CA')
    assert.equal(completedPage.topicCoverage.find(row=>row.field==='priorities').status,'confirmed')
    assert.equal(completedPage.continuation,undefined)
    assert.equal(completedPage.pendingQuestion,null)
    assert.equal(turn.encounter.protocol.currentQuestion.field,'preferred_name')
    assert.equal(completedPage.topicCoverage.find(row=>row.field==='preferred_name').status,'skipped')
    const fresh=await confirmEntry(owner,{...start,personaId:'max',reuseProfile:false,operationId:randomUUID()},env,'CA','restart',true)
    const restarted=await startMyCoachAcquaintanceSession(config,owner,fresh,{env,country:'CA'})
    const restartBinding={encounterId:restarted.encounter.id,personaId:'max',locale:'es'}
    const restartedSession=await authorizeMyCoachAcquaintanceSession(config,owner,restartBinding,{env,country:'CA'})
    assert.ok(restartedSession.nextQuestion)
    assert.ok(!restartedSession.nextQuestion.id.startsWith('Q01.'))
    const proposed=await recordMyCoachAcquaintanceLiveTurn(config,owner,{...restartBinding,revision:restarted.encounter.revision,
      operationId:randomUUID(),input:'Mi nombre es Ada.',output:'Gracias.',
      proposals:[{field:'preferred_name',evidenceQuote:'Ada',normalizedValue:'Ada'}]})
    assert.equal(proposed.encounter.candidates.some(row=>row.field==='preferred_name'),false)
    const editName=async (value,profileRevision)=>encounter.editMyCoachAcquaintanceProfile(config,owner,{
      action:'editProfile',field:'preferred_name',value,profileRevision,confirmed:true,operationId:randomUUID(),
    })
    const explicitlyReopened=await editName('Ada',proposed.profileRevision)
    const reopened=await authorizeMyCoachAcquaintanceSession(config,owner,restartBinding,{env,country:'CA'})
    assert.match(reopened.nextQuestion.id,/^Q01\./)
    const liveConnection={...restartBinding,connectionId:randomUUID()}
    await encounter.reserveMyCoachAcquaintanceConnection(config,owner,liveConnection)
    const issued=await recordMyCoachAcquaintanceLiveTurn(config,owner,{...liveConnection,revision:explicitlyReopened.encounter.revision,
      operationId:randomUUID(),output:reopened.nextQuestion.question})
    assert.equal(issued.encounter.protocol.currentQuestion.questionId,reopened.nextQuestion.id)
    const removed=await editName(null,explicitlyReopened.profileRevision)
    assert.equal(removed.topicCoverage.find(row=>row.field==='preferred_name').status,'private')
    assert.equal(removed.pendingQuestion,null)
    assert.deepEqual(removed.encounter.turns,issued.encounter.turns)
    await assert.rejects(authorizeMyCoachAcquaintanceSession(config,owner,liveConnection,{env,country:'CA'}),{status:409})
    const protectedSession=await authorizeMyCoachAcquaintanceSession(config,owner,restartBinding,{env,country:'CA'})
    assert.doesNotMatch(protectedSession.nextQuestion.id,/^Q01\./)
    assert.deepEqual(protectedSession.history,[])
    const resume=await confirmEntry(owner,{...fresh,operationId:randomUUID()},env,'CA','continue',true)
    const resumedWithoutName=await startMyCoachAcquaintanceSession(config,owner,resume,{env,country:'CA'})
    assert.equal(resumedWithoutName.encounter.id,restarted.encounter.id)
    assert.equal(resumedWithoutName.encounter.deadlineAt,restarted.encounter.deadlineAt)
    assert.equal(resumedWithoutName.pendingQuestion,null)
    await grant(owner,0,{memory_enabled:false})
    await assert.rejects(authorizeMyCoachAcquaintanceSession(config,owner,restartBinding,{env,country:'CA'}),{status:403})
  })
  await t.test('a detached voice session continues in text with the same clock, turns and draft facts',async()=>{
    const owner=actor()
    owner.claims.session_id=randomUUID()
    await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')", [owner.id])
    const start={action:'start',personaId:'mira',locale:'en',operationId:randomUUID(),reuseProfile:true,accepted:true,privateSave:true,policyVersion}
    const {encounter:opened}=await encounter.startMyCoachAcquaintanceSession(config,owner,await confirmEntry(owner,start,env,'CA','start',true),{env,country:'CA'})
    const binding={encounterId:opened.id,personaId:'mira',locale:'en',connectionId:randomUUID()}
    await encounter.reserveMyCoachAcquaintanceConnection(config,owner,binding)
    const {encounter:voice}=await encounter.recordMyCoachAcquaintanceLiveTurn(config,owner,{...binding,operationId:randomUUID(),revision:opened.revision,
      input:'I want more time for painting.',output:'What does painting give you?',
      proposals:[{field:'priorities',evidenceQuote:'more time for painting',normalizedValue:'more time for painting'}]})
    assert.equal(voice.protocol.activeStageId,acquaintanceQuestion(voice.candidates[0].questionId,'en',voice.protocol.scenarioVersion).stageId)
    const text=await confirmEntry(owner,{...start,operationId:randomUUID(),action:'start-text',policyVersion:'hh-acquaintance-first-party-v1'})
    await assert.rejects(encounter.startMyCoachAcquaintanceText(config,owner,text),{status:409})
    await encounter.releaseMyCoachAcquaintanceConnection(config,owner,binding)
    const {encounter:switched}=await encounter.startMyCoachAcquaintanceText(config,owner,text)
    assert.equal(switched.id,voice.id)
    assert.equal(switched.deadlineAt,voice.deadlineAt)
    assert.equal(switched.transport,'first_party_text')
    assert.deepEqual(switched.turns.slice(0,voice.turns.length),voice.turns)
    assert.deepEqual(switched.candidates,voice.candidates)
    await assert.rejects(encounter.authorizeMyCoachAcquaintanceSession(config,owner,binding,{env,country:'CA'}),{status:409})
  })
  function review(owner, state, fields = [], action = 'review', operationId = randomUUID()) {
    return encounter.reviewMyCoachAcquaintance(config, owner, { action, operationId, encounterId: state.encounter.id, revision: state.encounter.revision,
      profileRevision: state.profileRevision, approvedFields: fields, shareApproved: fields.length > 0 })
  }
  async function answer(owner, state, message, normalizedValue, {remember, omit, spoken = false, additionalFacts, followUpQuestionId, checkStatus='matched', clarification='', coachReply='Thank you for sharing that with me.', beforeReply} = {}) {
    const { questionId, field } = state.encounter.protocol.currentQuestion||{}
    const audio = {mimeType:'audio/pcm;rate=16000', data:Buffer.alloc(16000,0x4c).toString('base64')}
    const request = { action: 'turn', encounterId: state.encounter.id, revision: state.encounter.revision, ...(spoken?{audio}:{message}), operationId: randomUUID() }
    let calls = 0
    const frames = []
    function connectGemini(url) {
      calls++
      const endpoint = new URL(url)
      assert.equal(endpoint.protocol, 'wss:')
      assert.equal(endpoint.hostname, 'generativelanguage.googleapis.com')
      assert.match(endpoint.pathname, /BidiGenerateContent$/)
      const socket = new EventEmitter()
      socket.readyState = 1
      socket.close = socket.terminate = () => { socket.readyState = 3 }
      const receive = frame => queueMicrotask(() => socket.emit('message', JSON.stringify(frame)))
      socket.send = raw => {
        const frame = JSON.parse(raw)
        frames.push(frame)
        if (frame.setup) receive({ setupComplete: {} })
        if (frame.realtimeInput?.text || frame.realtimeInput?.activityEnd) {
          if(spoken)receive({serverContent:{interimInputTranscription:{text:'this interim guess is not evidence'}}})
          beforeReply?.()
          if(questionId)receive({ toolCall: { functionCalls: [{ id: 'check-1', name: 'check_acquaintance_answer',
            args: { questionId, field, status: checkStatus, confidence: 'high', evidenceQuote: message, normalizedValue, clarificationQuestion: clarification, additionalFacts, followUpQuestionId } }] } })
          else if(additionalFacts)receive({toolCall:{functionCalls:[{id:'facts-1',name:'collect_acquaintance_facts',
            args:{additionalFacts,followUpQuestionId}}]}})
          receive({ serverContent: { outputTranscription: { text: coachReply }, turnComplete: true, interactionStatus:'IDLE' } })
          if(spoken)receive({serverContent:{inputTranscription:{text:message}}})
        }
      }
      queueMicrotask(() => socket.emit('open'))
      return socket
    }
    const transport = {env, reserveModelCall: async () => {}, connectGemini}
    const result = await encounter.turnMyCoachAcquaintance(config, owner, request, transport)
    assert.equal(frames[0]?.setup?.model, 'models/' + env.HH_MY_COACH_GEMINI_MODEL)
    assert.deepEqual(frames[0].setup.generationConfig.responseModalities, ['AUDIO'])
    assert.ok(frames[0].setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName)
    assert.equal(frames[0].setup.sessionResumption, undefined)
    if(questionId){
      assert.equal(frames[0].setup.tools[0].functionDeclarations[0].name,'check_acquaintance_answer')
      assert.deepEqual(frames.find(x=>x.toolResponse)?.toolResponse?.functionResponses[0]?.response,{received:true,clientConfirmed:false})
    }else if(additionalFacts){
      assert.equal(frames[0].setup.tools[0].functionDeclarations[0].name,'collect_acquaintance_facts')
      assert.deepEqual(frames.find(x=>x.toolResponse)?.toolResponse?.functionResponses[0]?.response,{received:true,clientConfirmed:false})
    }else{
      assert.deepEqual(frames[0].setup.tools,[])
      assert.equal(frames.some(x=>x.toolResponse),false)
      assert.doesNotMatch(JSON.stringify(frames[0].setup.systemInstruction),/followUpQuestionId/)
    }
    const turns = frames.map(x => x.clientContent).filter(Boolean)
    assert.equal(frames[0].setup.historyConfig.initialHistoryInClientContent,true)
    assert.ok(turns.some(x => x.turnComplete && JSON.stringify(x).includes('DIRECTOR CHECKPOINT')))
    const realtime = frames.flatMap(x=>x.realtimeInput?[x.realtimeInput]:[])
    if (spoken) {
      assert.deepEqual(realtime.at(0),{activityStart:{}})
      assert.deepEqual(realtime.at(-1),{activityEnd:{}})
      assert.equal(Buffer.concat(realtime.slice(1,-1).map(x=>Buffer.from(x.audio.data,'base64'))).toString('base64'),audio.data)
      assert.ok(!JSON.stringify(result.encounter.turns).includes(audio.data))
      assert.ok(!JSON.stringify(result.encounter).includes('interim guess'))
    } else assert.deepEqual(realtime,[{text:message}])
    if (remember) {
      assert.ok(turns.some(x => x.turnComplete && JSON.stringify(x).includes(remember)), 'approved preference reaches next coach as reference data')
      assert.ok(!JSON.stringify(frames[0].setup.systemInstruction).includes(remember), 'reference data stays outside system instructions')
    }
    if (omit) assert.ok(frames.every(x => !JSON.stringify(x).includes(omit)), 'declined or removed profile field stays off the wire')
    assert.equal(result.providerAnswered, true)
    if(field&&checkStatus==='matched')assert.equal(result.encounter.candidates.find(x => x.field === field)?.value, normalizedValue)
    const replay = await encounter.turnMyCoachAcquaintance(config, owner, request, transport)
    assert.equal(replay.encounter.revision, result.encounter.revision)
    assert.equal(calls, 1)
    return result
  }
  await t.test('one v5 native turn retains all distinct grounded topics for manual review',async()=>{
    const owner=actor()
    owner.claims.session_id=randomUUID()
    await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')",[owner.id])
    const start={action:'start',personaId:'mira',locale:'en',operationId:randomUUID(),reuseProfile:true,accepted:true,privateSave:true,policyVersion}
    const opened=await encounter.startMyCoachAcquaintanceSession(config,owner,await confirmEntry(owner,start,env,'CA','start',true),{env,country:'CA'})
    const binding={encounterId:opened.encounter.id,personaId:'mira',locale:'en'}
    const firstQuestion=await encounter.authorizeMyCoachAcquaintanceSession(config,owner,binding,{env,country:'CA'})
    assert.match(firstQuestion.nextQuestion.id,/^Q01\./)
    const previewInput={...binding,revision:opened.encounter.revision,input:'My name is Ada. I am curious.',
      proposals:[
        {field:'preferred_name',evidenceQuote:'My name is Ada',normalizedValue:'Ada'},
        {field:'self_description',evidenceQuote:'I am curious',normalizedValue:'I am curious'},
      ]}
    const cue=await encounter.selectMyCoachAcquaintanceQuestion(config,owner,previewInput)
    assert.match(cue.id,/^Q03\./)
    const forged=await encounter.selectMyCoachAcquaintanceQuestion(config,owner,{...previewInput,input:'My name is Ada.'})
    assert.match(forged.id,/^Q02\./)
    assert.equal(await encounter.selectMyCoachAcquaintanceQuestion(config,owner,previewInput,
      {now:()=>opened.encounter.deadlineAt-35000}),null)
    await assert.rejects(encounter.selectMyCoachAcquaintanceQuestion(config,owner,
      {...previewInput,revision:opened.encounter.revision+1}),{status:409})
    const afterPreview=await encounter.readMyCoachAcquaintance(config,owner,env,'CA')
    assert.deepEqual(afterPreview.encounter.candidates,[])
    assert.equal(afterPreview.encounter.revision,opened.encounter.revision)
    const statements={occupation:'I teach music',current_needs:'I need time to rest',current_feelings:'I feel hopeful',
      priorities:'My priority is sleep',values:'I value kindness'}
    const proposals=Object.entries({...statements,current_challenges:'I get lost in the city'}).map(([field,evidenceQuote])=>({field,evidenceQuote,normalizedValue:evidenceQuote}))
    const entry={...binding,operationId:randomUUID(),revision:opened.encounter.revision,
      input:Object.values(statements).join('. ')+'.',output:'Thank you for sharing.',proposals}
    const saved=await encounter.recordMyCoachAcquaintanceLiveTurn(config,owner,entry)
    assert.deepEqual(saved.encounter.candidates.map(({field})=>field),Object.keys(statements))
    assert.deepEqual(saved.profile,[])
    assert.deepEqual(new Set(saved.encounter.candidates.map(row=>row.sourceTurnId)),new Set([entry.operationId]))
    const ended=await encounter.finishMyCoachAcquaintanceSession(config,owner,binding)
    const reviewed=await review(owner,ended,['current_needs'])
    assert.deepEqual(reviewed.profile.map(({id,value})=>[id,value]),[['current_needs',statements.current_needs]])
  })
  await t.test('an ambiguous current answer keeps its question and preserves separate grounded evidence',async()=>{
    const owner=actor()
    await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')",[owner.id])
    const opened=await launch(owner,'mira')
    const {questionId}=opened.encounter.protocol.currentQuestion
    const variant=questionId.split('.')[1]
    const literal='I teach music'
    const clarify='What name would you like me to use?'
    const response=await answer(owner,opened,'I am still thinking about that. '+literal+'.',undefined,{
      checkStatus:'ambiguous',clarification:clarify,coachReply:clarify,
      additionalFacts:[{questionId:'Q04.'+variant,confidence:'high',evidenceQuote:literal,normalizedValue:literal}],
    })
    assert.equal(response.encounter.protocol.currentQuestion.questionId,questionId)
    assert.equal(response.encounter.protocol.currentQuestion.status,'needs_clarification')
    assert.deepEqual(response.encounter.candidates.map(({field,value})=>[field,value]),[['occupation',literal]])
    assert.deepEqual(response.profile,[])
  })
  await t.test('native coach handoff keeps the live encounter clock and separates speaker provenance',async()=>{
    const owner=actor()
    owner.claims.session_id=randomUUID()
    await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')",[owner.id])
    const input={action:'start',personaId:'mira',locale:'en',operationId:randomUUID(),reuseProfile:true,
      accepted:true,privateSave:true,policyVersion}
    const start=async(selection,mode)=>encounter.startMyCoachAcquaintanceSession(config,owner,
      await confirmEntry(owner,selection,env,'CA',mode,true),{env,country:'CA'})
    const first=await start(input,'start')
    const original={encounterId:first.encounter.id,personaId:'mira',locale:'en',connectionId:randomUUID()}
    await encounter.reserveMyCoachAcquaintanceConnection(config,owner,original)
    const {nextQuestion}=await encounter.authorizeMyCoachAcquaintanceSession(config,owner,original,{env,country:'CA'})
    const before=await encounter.recordMyCoachAcquaintanceLiveTurn(config,owner,{...original,revision:first.encounter.revision,
      operationId:randomUUID(),input:'I care about predictable hours.',output:nextQuestion.question,
      proposals:[{field:'priorities',evidenceQuote:'predictable hours',normalizedValue:'predictable hours'}]})
    const target={...input,personaId:'max',operationId:randomUUID()}
    const otherLocale=await encounter.prepareMyCoachAcquaintance(config,owner,{action:'prepare',personaId:'max',locale:'es',
      reuseProfile:true,policyVersion},env,'CA',{native:true})
    assert.deepEqual(otherLocale.recovery.modes,['restart'])
    const handoff=await start(target,'continue')
    assert.equal(handoff.acquaintanceProtocolId,first.acquaintanceProtocolId)
    assert.equal(handoff.encounter.id,first.encounter.id)
    assert.equal(handoff.encounter.deadlineAt,first.encounter.deadlineAt)
    assert.equal(handoff.encounter.personaId,'max')
    assert.equal(handoff.encounter.originPersonaId,'mira')
    assert.deepEqual(handoff.encounter.protocol.currentQuestion,before.encounter.protocol.currentQuestion)
    assert.equal(handoff.encounter.turns.find(row=>row.role==='assistant').coachId,'mira')
    await assert.rejects(encounter.authorizeMyCoachAcquaintanceSession(config,owner,original,{env,country:'CA'}),{status:409})
    const next={...original,personaId:'max',connectionId:randomUUID()}
    const reserved=await encounter.reserveMyCoachAcquaintanceConnection(config,owner,next)
    assert.ok(reserved.notBefore>Date.now())
    const newCoach=await encounter.authorizeMyCoachAcquaintanceSession(config,owner,next,{env,country:'CA'})
    assert.equal(newCoach.continuing,true)
    assert.equal(newCoach.nextQuestion.id,nextQuestion.id)
    assert.deepEqual(newCoach.history,[])
    const after=await encounter.recordMyCoachAcquaintanceLiveTurn(config,owner,{...next,revision:handoff.encounter.revision,
      operationId:randomUUID(),input:'I teach music.',output:'Thank you for sharing.',
      proposals:[{field:'occupation',evidenceQuote:'I teach music',normalizedValue:'I teach music'}]})
    assert.deepEqual(after.encounter.turns.filter(row=>row.role==='assistant').map(row=>row.coachId),['mira','max'])
    assert.deepEqual(after.encounter.candidates.map(row=>row.coachId),['mira','max'])
    const ended=await encounter.finishMyCoachAcquaintanceSession(config,owner,next)
    await encounter.reviewMyCoachAcquaintance(config,owner,{action:'review',encounterId:next.encounterId,
      revision:ended.encounter.revision,profileRevision:ended.profileRevision,approvedFields:['priorities','occupation'],shareApproved:true})
    const {withMyCoachAcquaintance}=await import('../../lib/app/personal-coaching.js')
    const provenance=await withMyCoachAcquaintance(config,owner,state=>['priorities','occupation'].map(field=>state.profile.fields[field].source.coachId))
    assert.deepEqual(provenance,['mira','max'])
  })
  await t.test('a private card and one disclosed introduction work without granting global AI memory', async () => {
    const owner = actor()
    await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')", [owner.id])
    async function assertNoGlobalGrants() {
      const {rows} = await admin.query(`
        select exists(select 1 from app_private.client_ai_memory_settings where account_id=$1) as settings,
               exists(select 1 from app_private.client_ai_memory_audit where account_id=$1) as audit`, [owner.id])
      assert.deepEqual(rows, [{settings:false, audit:false}])
    }
    const initial = await read(owner)
    assert.equal(initial.ownerProfileEditable, true)
    assert.equal(initial.introductionMayStart, true)
    assert.equal(initial.encounterAuthorized, false)
    assert.equal(initial.memoryChoiceRecorded, false)
    assert.equal(initial.memoryConsent.third_party_inference_enabled, false)
    assert.deepEqual(initial.profile, [])
    const edit = {action:'editProfile', field:'occupation', value:'I teach music', confirmed:true,
      profileRevision:initial.profileRevision, operationId:randomUUID()}
    await assert.rejects(encounter.editMyCoachAcquaintanceProfile(config, owner, {...edit, confirmed:false}), {status:400})
    const saved = await encounter.editMyCoachAcquaintanceProfile(config, owner, edit)
    const replay = await encounter.editMyCoachAcquaintanceProfile(config, owner, edit)
    assert.equal(replay.profileRevision, saved.profileRevision)
    await closeDatabase()
    const reopened = await read(owner)
    assert.deepEqual(reopened.profile.map(({id,value})=>[id,value]), [['occupation','I teach music']])
    assert.equal(reopened.encounterAuthorized, false)
    assert.deepEqual((await read(second)).profile, [])
    await assertNoGlobalGrants()

    const start = {action:'start', personaId:'mira', locale:'en', operationId:randomUUID(),
      accepted:true, privateSave:true, reuseProfile:false, policyVersion}
    for (const missing of ['accepted','privateSave','policyVersion']) {
      const incomplete = {...start}
      delete incomplete[missing]
      await assert.rejects(encounter.startMyCoachAcquaintance(config, owner, incomplete, env), {status:403})
    }
    const freeEnv = {...env, HH_MY_COACH_GEMINI_PAID_PRIVACY_APPROVED:'false', HH_MY_COACH_GEMINI_SPEND_APPROVED:'false'}
    assert.equal((await encounter.readMyCoachAcquaintance(config, owner, freeEnv)).privateVoiceAvailable, false)
    await assert.rejects(encounter.startMyCoachAcquaintance(config, owner, start, freeEnv), {status:403})
    assert.equal((await read(owner)).encounter, null)

    await assert.rejects(encounter.startMyCoachAcquaintance(config, owner, start, env),{code:'MY_COACH_ACQUAINTANCE_RECOVERY_REQUIRED'})
    const confirmedStart=await confirmEntry(owner,start)
    await assert.rejects(encounter.startMyCoachAcquaintance(config, second, confirmedStart, env),{code:'MY_COACH_ACQUAINTANCE_RECOVERY_REQUIRED'})
    const started = await encounter.startMyCoachAcquaintance(config, owner, confirmedStart, env)
    const repeatStart = await encounter.startMyCoachAcquaintance(config, owner, confirmedStart, env)
    assert.equal(repeatStart.encounter.id, started.encounter.id)
    assert.equal((await read(owner)).encounterAuthorized, true)
    assert.equal((await read(second)).encounter, null)
    const draft = await answer(owner, started, 'My name is Avery', 'Avery', {omit:'I teach music'})
    const confirmId = randomUUID()
    const confirmed = await review(owner, draft, ['preferred_name'], 'confirm', confirmId)
    assert.equal(confirmed.profile.find(row=>row.id==='preferred_name')?.value, 'Avery')
    assert.equal((await review(owner, draft, ['preferred_name'], 'confirm', confirmId)).profileRevision, confirmed.profileRevision)
    await assertNoGlobalGrants()

    await revokeDuringVoiceReservation(owner, confirmed.encounter, env)
    await assert.rejects(encounter.reviewMyCoachAcquaintance(config,owner,{action:'reviewFields',operationId:randomUUID(),
      encounterId:confirmed.encounter.id,revision:confirmed.encounter.revision,scenarioVersion:confirmed.encounter.protocol.scenarioVersion,
      templateVersion:confirmed.encounter.protocol.templateVersion??null,decisions:[{field:'preferred_name',answerId:'synthetic',decision:'skip'}]}),
      e=>e.status===403||e.status===409)
    const revoked = await read(owner)
    assert.equal(revoked.memoryChoiceRecorded, true)
    assert.equal(revoked.ownerProfileEditable, false)
    assert.equal(revoked.introductionMayStart, false)
    assert.equal(revoked.encounterAuthorized, false)
    assert.deepEqual(revoked.profile, [])
    await assert.rejects(launch(owner,'mira'), {status:403})
    await assert.rejects(encounter.startMyCoachAcquaintance(config, owner, start, env), {status:403})
    await assert.rejects(encounter.editMyCoachAcquaintanceProfile(config, owner, edit), {status:403})
    await assert.rejects(review(owner, draft, ['preferred_name'], 'confirm', confirmId), {status:403})
    let sends = 0
    await assert.rejects(encounter.turnMyCoachAcquaintance(config, owner, {action:'turn', encounterId:started.encounter.id,
      revision:confirmed.encounter.revision, operationId:randomUUID(), message:'Continue'}, {env,
      reserveModelCall:async()=>{sends++}, connectGemini:()=>{sends++; throw Error('unexpected transport')}}), {status:403})
    assert.equal(sends, 0)
  })
  // The first owner uses disclosed, per-encounter permission for native voice; the second has global settings.
  await grant(second, 0, allow)
  // Stale Free env flags alone do not prove an admitted authored-question voice.
  // This read has no project credential reader and must preserve first-party text only.
  const unpaid = {...env, HH_MY_COACH_GEMINI_PAID_PRIVACY_APPROVED:'false', HH_MY_COACH_GEMINI_SPEND_APPROVED:'false',
    HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED:'true',HH_MY_COACH_GEMINI_FREE_ENABLED:'true',HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',
    HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true',HH_COACHING_BRAIN_ENABLED:'true',HH_COACHING_LIVE_VOICE_ENABLED:'true',HH_COACHING_LIVE_VOICE_APPROVED:'true', HH_GEMINI_FREE_API_KEY:'AIza'+'unpaid'.repeat(7)}
  const gated = await encounter.readMyCoachAcquaintance(config, first, unpaid,'CA')
  assert.equal(gated.available,true)
  assert.equal(gated.voiceMode,'unavailable')
  assert.equal(gated.privateVoiceAvailable,false)
  assert.equal(gated.publicQuestionVoiceAvailable,false)
  assert.equal(gated.speechAvailable,false)
  assert.equal(gated.unavailableReason,'gemini_voice_unavailable')
  await assert.rejects(encounter.startMyCoachAcquaintance(config, first, { action:'start', personaId:'mira', locale:'en',
    operationId:randomUUID(), reuseProfile:true, accepted:true, privateSave:true, policyVersion }, unpaid))
  assert.equal((await read(first)).encounter,null)
  const mira = await launch(first, 'mira')
  const voiceRequest={action:'voice_open',encounterId:mira.encounter.id,revision:mira.encounter.revision,operationId:randomUUID()}
  const voicePcm=Buffer.alloc(9600)
  for(let i=0;i<voicePcm.length/2;i++)voicePcm.writeInt16LE(Math.round(120*Math.sin(i*Math.PI/60)),2*i)
  let speechCalls=0
  const voicedLines=[]
  const voiceTransport={env,reserveModelCall:async()=>{speechCalls++},connectGemini:()=>{
    const socket=new EventEmitter()
    socket.terminate=()=>{}
    const receive=frame=>queueMicrotask(()=>socket.emit('message',JSON.stringify(frame)))
    socket.send=raw=>{
      const frame=JSON.parse(raw)
      if(frame.setup)receive({setupComplete:{}})
      if(frame.clientContent){
        const [event,line]=frame.clientContent.turns[0].parts
        const text=JSON.parse(line.text.slice('Exact server-issued line to speak: '.length))
        voicedLines.push({event:event.text,text})
        receive({serverContent:{outputTranscription:{text},modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:voicePcm.toString('base64')}}]},turnComplete:true}})
      }
    }
    queueMicrotask(()=>socket.emit('open'))
    return socket
  }}
  await assert.rejects(encounter.openMyCoachAcquaintanceVoice(config,second,voiceRequest,voiceTransport),{status:409})
  await assert.rejects(encounter.openMyCoachAcquaintanceVoice(config,first,voiceRequest,{...voiceTransport,env:unpaid}),{status:503})
  await assert.rejects(encounter.openMyCoachAcquaintanceVoice(config,first,{...voiceRequest,message:'untrusted'},voiceTransport),{status:400})
  assert.equal(speechCalls,0)
  const opened=await encounter.openMyCoachAcquaintanceVoice(config,first,voiceRequest,voiceTransport)
  assert.equal(opened.audio.data,voicePcm.toString('base64'))
  assert.equal(opened.encounterId,mira.encounter.id)
  assert.equal(opened.revision,mira.encounter.revision)
  assert.equal(voicedLines[0].text,mira.encounter.turns[0].content)
  await assert.rejects(encounter.openMyCoachAcquaintanceVoice(config,first,voiceRequest,voiceTransport),{status:409})
  assert.equal(speechCalls,1)
  assert.deepEqual((await read(first)).encounter,mira.encounter)
  await encounter.openMyCoachAcquaintanceVoice(config,first,{...voiceRequest,operationId:randomUUID()},voiceTransport)
  assert.match(voicedLines[1].event,/CONTINUATION/)
  assert.ok(voicedLines[1].text.length<voicedLines[0].text.length&&voicedLines[0].text.endsWith(voicedLines[1].text))
  assert.deepEqual((await read(first)).encounter,mira.encounter)
  let unauthorizedSockets = 0
  await assert.rejects(encounter.turnMyCoachAcquaintance(config, first, {action:'turn', encounterId:mira.encounter.id,
    revision:mira.encounter.revision, operationId:randomUUID(), message:'This must remain private'},
    {env:unpaid, connectGemini:()=>{unauthorizedSockets++;throw Error('unexpected socket')}}))
  assert.equal(unauthorizedSockets,0)
  assert.equal((await read(first)).encounter.revision,mira.encounter.revision)
  await t.test('a released course voice can read public questions without sending an answer or remembered name',async()=>{
    const owner=actor()
    await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')",[owner.id])
    await encounter.editMyCoachAcquaintanceProfile(config,owner,{action:'editProfile',field:'occupation',value:'Private film archive',confirmed:true,profileRevision:0,operationId:randomUUID()})
    const base={action:'start',personaId:'mira',locale:'en',operationId:randomUUID(),reuseProfile:true,accepted:true,privateSave:true,policyVersion:gated.policy.version}
    const started=await encounter.startMyCoachAcquaintance(config,owner,await confirmEntry(owner,base,unpaid,'CA'),unpaid,'CA')
    const q=started.encounter.protocol.currentQuestion
    const audioBody={action:'voice_open',encounterId:started.encounter.id,revision:started.encounter.revision,operationId:randomUUID()}
    let authoredCalls=0
    const authored={...voiceTransport,country:'CA',reserveModelCall:async()=>{authoredCalls++}}
    for(const country of ['GB','DE','CH','RU',null]){
      const regional=await encounter.readMyCoachAcquaintance(config,owner,unpaid,country)
      assert.equal(regional.voiceMode,'unavailable')
      assert.equal(regional.available,true)
      await assert.rejects(encounter.openMyCoachAcquaintanceVoice(config,owner,audioBody,{...authored,env:unpaid,country}),{status:503})
    }
    assert.equal(authoredCalls,0)
    const safeVoice=await encounter.openMyCoachAcquaintanceVoice(config,owner,audioBody,{...authored,env:unpaid})
    assert.ok(safeVoice.audio?.data)
    assert.equal(safeVoice.voiceMode,'public_prompts')
    assert.equal(safeVoice.voiceDeadlineAt,started.encounter.deadlineAt-35000)
    assert.ok(voicedLines.at(-1).text.includes(acquaintanceQuestion(q.questionId,'en',started.encounter.scenarioVersion).question))
    assert.ok(!voicedLines.at(-1).text.includes('Private film archive'))
    const request={action:'turn',encounterId:started.encounter.id,revision:started.encounter.revision,operationId:randomUUID(),answerTo:q.questionId,message:'Call me Violet'}
    const gatedEnv={...unpaid,...env}
    const noProvider={env:gatedEnv,country:'CA',reserveModelCall:async()=>assert.fail('guided response used model quota'),connectGemini:()=>assert.fail('guided response uploaded a private answer')}
    await assert.rejects(encounter.turnMyCoachAcquaintance(config,owner,{...request,answerTo:'Q99'},noProvider),{status:409})
    const {message,...identity}=request
    await assert.rejects(encounter.turnMyCoachAcquaintance(config,owner,{...identity,audio:{mimeType:'audio/pcm;rate=16000',data:'AQA='}},noProvider),{status:503})
    const next=await encounter.turnMyCoachAcquaintance(config,owner,request,noProvider)
    assert.equal(next.mode,'guided')
    assert.equal(next.encounter.candidates[0].value,'Violet')
    assert.notEqual(next.encounter.protocol.currentQuestion.questionId,q.questionId)
    assert.equal((await encounter.turnMyCoachAcquaintance(config,owner,request,noProvider)).encounter.revision,next.encounter.revision)
    const resumed=await encounter.readMyCoachAcquaintance(config,owner,gatedEnv,'CA')
    assert.equal(resumed.voiceMode,'unavailable')
    assert.equal(resumed.publicQuestionVoiceAvailable,false)
    assert.equal(resumed.privateVoiceAvailable,false)
    assert.equal(resumed.speechAvailable,false)
    assert.equal(authoredCalls,1,'owner metadata reads do not render another public question')
    assert.equal(resumed.encounter.id,started.encounter.id)
    assert.equal(resumed.encounter.deadlineAt,started.encounter.deadlineAt)
    const question=await encounter.openMyCoachAcquaintanceVoice(config,owner,{...audioBody,operationId:randomUUID(),revision:next.encounter.revision},{...authored,env:gatedEnv})
    assert.equal(authoredCalls,2)
    assert.equal(question.voiceMode,'public_prompts')
    assert.doesNotMatch(voicedLines.at(-1).text,/Violet|Private film archive/)
    const saved=await review(owner,next,['preferred_name'],'confirm')
    assert.equal(saved.profile.find(x=>x.id==='preferred_name').value,'Violet')
    await revokeDuringVoiceReservation(owner, saved.encounter, unpaid)
  })
  await t.test('verified Free editorial playback binds the first-party question and never opens a socket on stale input or billable credentials',async()=>{
    const owner=actor()
    owner.claims.session_id=randomUUID()
    await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')",[owner.id])
    await encounter.editMyCoachAcquaintanceProfile(config,owner,{action:'editProfile',field:'preferred_name',value:'Private Canary',
      confirmed:true,profileRevision:0,operationId:randomUUID()})
    const publicEnv={...unpaid,HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID:'synthetic-not-billed',
      HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER:'123456789'}
    const project='projects/123456789'
    let billed=false,providers=0,credentialReads=0
    const access=[], renderedBefore=voicedLines.length
    const options={env:publicEnv,country:'CA',reserveModelCall:async()=>{},getAccessToken:async()=>{credentialReads++;return 'fake-test-token'},
      fetcher:async url=>{
        const u=new URL(url)
        access.push(u.hostname)
        if(u.hostname==='apikeys.googleapis.com')return Response.json({parent:project+'/locations/global',name:project+'/locations/global/keys/fixture'})
        if(u.hostname==='cloudresourcemanager.googleapis.com')return Response.json({name:project,projectId:'synthetic-not-billed',state:'ACTIVE'})
        assert.equal(u.hostname,'cloudbilling.googleapis.com')
        return Response.json({projectId:'synthetic-not-billed',name:'projects/synthetic-not-billed/billingInfo',billingEnabled:billed})
      },
      connectGemini:(...args)=>{providers++;return voiceTransport.connectGemini(...args)},
    }
    const selected={action:'prepare-text',personaId:'mira',locale:'en',reuseProfile:true,policyVersion:gated.policy.version}
    const prepare=reader=>encounter.prepareMyCoachAcquaintance(config,owner,selected,publicEnv,'CA',{text:true,getAccessToken:reader})
    assert.equal((await prepare(null)).recovery.publicQuestionVoiceAvailable,false)
    const {recovery}=await prepare(options.getAccessToken)
    assert.equal(recovery.publicQuestionVoiceAvailable,true)
    const started=await encounter.startMyCoachAcquaintanceText(config,owner,{...selected,action:'start-text',accepted:true,privateSave:true,
      operationId:randomUUID(),recoveryProof:recovery.proof,recoveryMode:recovery.modes[0]},options)
    assert.equal(started.publicQuestionVoiceAvailable,true)
    assert.equal(started.encounter.transport,'first_party_text')
    const metadata=await encounter.readMyCoachAcquaintance(config,owner,publicEnv,'CA',options.getAccessToken)
    assert.equal(metadata.available,true)
    assert.equal(metadata.voiceMode,'public_prompts')
    assert.equal(metadata.publicQuestionVoiceAvailable,true)
    assert.equal(metadata.speechAvailable,true)
    assert.equal(metadata.privateVoiceAvailable,false)
    assert.equal(metadata.encounter.id,started.encounter.id)
    assert.equal(metadata.encounter.revision,started.encounter.revision)
    assert.equal(metadata.encounter.deadlineAt,started.encounter.deadlineAt)
    assert.deepEqual(metadata.encounter.turns,started.encounter.turns,'public-question metadata does not add an owner turn')
    assert.equal(credentialReads,0,'metadata does not request project credentials')
    assert.equal(access.length,0,'metadata does not request project or billing proof over the network')
    assert.equal(providers,0,'metadata does not open a provider')
    const state=started.encounter
    const operation={action:'speak-question',operationId:randomUUID(),encounterId:state.id,
      revision:state.revision,questionId:state.protocol.currentQuestion.questionId}
    const say=(input=operation,transport=options)=>encounter.speakMyCoachAcquaintanceQuestion(config,owner,input,transport)
    await assert.rejects(say({...operation,message:'private'}),{status:400})
    await assert.rejects(say({...operation,revision:state.revision+1}),{status:409})
    await assert.rejects(say({...operation,questionId:'another checkpoint'}),{status:409})
    await assert.rejects(say(operation,{...options,country:'FR'}),{status:503})
    await assert.rejects(say(operation,{...options,getAccessToken:null}),{status:503})
    assert.equal(access.length,0)
    billed=true
    await assert.rejects(say({...operation,operationId:randomUUID()}),{status:503})
    assert.equal(providers,0)
    billed=false
    const spoken=await say()
    assert.deepEqual(access,Array(2).fill(['apikeys.googleapis.com','cloudresourcemanager.googleapis.com','cloudbilling.googleapis.com']).flat())
    assert.equal(providers,1)
    assert.equal(voicePcm.toString('base64'),spoken.audio.data)
    assert.equal(spoken.provider,'gemini_live_free')
    assert.equal(spoken.voiceMode,'public_prompts')
    assert.equal(spoken.questionId,operation.questionId)
    assert.equal(spoken.revision,state.revision)
    assert.equal(voicedLines.length,renderedBefore+1)
    assert.ok(voicedLines.at(-1).text.includes(acquaintanceQuestion(operation.questionId,'en',state.scenarioVersion).question))
    assert.doesNotMatch(voicedLines.at(-1).text,/Private Canary/)
    await assert.rejects(say(),{status:409})
    assert.equal(providers,1)
  })
  await t.test('declining private third-party inference preserves a first-party answer when private storage is authorized',async()=>{
    const owner=actor()
    await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')",[owner.id])
    await grant(owner,0,{memory_enabled:true,sensitive_enabled:true,third_party_inference_enabled:false})
    const local=await encounter.readMyCoachAcquaintance(config,owner,env,'CA')
    assert.equal(local.introductionMayStart,true)
    assert.equal(local.privateVoiceAvailable,false)
    const body={action:'start',personaId:'mira',locale:'en',operationId:randomUUID(),reuseProfile:false,accepted:true,privateSave:true,policyVersion:local.policy.version}
    await assert.rejects(encounter.startMyCoachAcquaintance(config,owner,{...body,policyVersion},env,'CA'),{status:403})
    const opened=await encounter.startMyCoachAcquaintance(config,owner,await confirmEntry(owner,body,env,'CA'),env,'CA')
    const result=await encounter.turnMyCoachAcquaintance(config,owner,{action:'turn',encounterId:opened.encounter.id,revision:0,operationId:randomUUID(),answerTo:opened.encounter.protocol.currentQuestion.questionId,message:'Tara'},{env,country:'CA'})
    assert.equal(result.encounter.candidates[0].value,'Tara')
    assert.equal(result.encounter.candidates[0].checkStatus,'self_reported')
    assert.equal((await review(owner,result,['preferred_name'],'confirm')).profile[0].value,'Tara')
  })
  await t.test('first-party v5 stores separate literal candidates in all locales without inference',async()=>{
    const scripts=[
      ['en','Name: Tara; I work as a music teacher, and I feel calm; Needs: more rest; My goal is to study; My priority is sleep; Values: kindness; Values: freedom',
       'I work as a music teacher','I feel calm','My goal is to study','My priority is sleep','Values: kindness; Values: freedom'],
      ['ru','Имя: Тара; Я работаю преподавателем музыки, и мне спокойно; Потребности: больше отдыха; Моя цель — учиться; Мой приоритет — сон; Ценности: доброта; Ценности: свобода',
       'Я работаю преподавателем музыки','мне спокойно','Моя цель — учиться','Мой приоритет — сон','Ценности: доброта; Ценности: свобода'],
      ['es','Nombre: Tara; Trabajo como profesora de música, y me siento tranquila; Necesidades: más descanso; Mi meta es estudiar; Mi prioridad es dormir; Valores: bondad; Valores: libertad',
       'Trabajo como profesora de música','me siento tranquila','Mi meta es estudiar','Mi prioridad es dormir','Valores: bondad; Valores: libertad'],
    ]
    for(const [locale,message,occupation,feelings,goal,priority,conflicted] of scripts){
      const owner=actor()
      await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')",[owner.id])
      await grant(owner,0,{memory_enabled:true,sensitive_enabled:true,third_party_inference_enabled:false})
      let editRevision=0
      for(const value of ['Owner-only old need',null]){
        const saved=await encounter.editMyCoachAcquaintanceProfile(config,owner,{action:'editProfile',field:'current_needs',value,
          profileRevision:editRevision,confirmed:true,operationId:randomUUID()})
        editRevision=saved.profileRevision
      }
      const local=await encounter.readMyCoachAcquaintance(config,owner,env,'CA')
      const body={action:'start',personaId:'mira',locale,operationId:randomUUID(),reuseProfile:false,accepted:true,privateSave:true,policyVersion:local.policy.version}
      const opened=await encounter.startMyCoachAcquaintance(config,owner,await confirmEntry(owner,body,env,'CA'),env,'CA')
      const options={env,country:'CA',reserveModelCall:()=>assert.fail('first-party answer used quota'),connectGemini:()=>assert.fail('first-party answer connected to a provider')}
      const input={action:'turn',encounterId:opened.encounter.id,revision:opened.encounter.revision,operationId:randomUUID(),
        answerTo:opened.encounter.protocol.currentQuestion.questionId,message}
      const reply=await encounter.turnMyCoachAcquaintance(config,owner,input,options)
      assert.equal(reply.mode,'guided')
      assert.deepEqual(reply.profile,[])
      assert.deepEqual(reply.encounter.candidates.map(({field,value})=>[field,value]),[
        ['preferred_name',locale==='ru'?'Тара':'Tara'],['occupation',occupation],['current_feelings',feelings],['personal_goals',goal],['priorities',priority],
      ])
      assert.deepEqual(new Set(reply.encounter.candidates.map(row=>row.sourceTurnId||row.turnId)),new Set([input.operationId]))
      assert.equal(reply.encounter.protocol.currentQuestion.field,'self_description')
      assert.equal(reply.encounter.turns.find(row=>row.role==='user').content,message)
      const ambiguous=await encounter.turnMyCoachAcquaintance(config,owner,{...input,revision:reply.encounter.revision,
        operationId:randomUUID(),answerTo:reply.encounter.protocol.currentQuestion.questionId,message:conflicted},options)
      assert.equal(ambiguous.encounter.protocol.currentQuestion.status,'needs_clarification')
      assert.equal(ambiguous.encounter.candidates.length,5)
      const reviewed=await review(owner,ambiguous,['occupation'])
      assert.deepEqual(reviewed.profile.map(({id,value})=>[id,value]),[['occupation',occupation]])
    }
  })
  await t.test('an owner edit retires the pending guided question and issues a replacement',async()=>{
    const owner=actor()
    await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')",[owner.id])
    await grant(owner,0,{memory_enabled:true,sensitive_enabled:true,third_party_inference_enabled:false})
    const edit=async (value,profileRevision)=>encounter.editMyCoachAcquaintanceProfile(config,owner,{
      action:'editProfile',field:'preferred_name',value,profileRevision,confirmed:true,operationId:randomUUID(),
    })
    const saved=await edit('Tara',0)
    const local=await encounter.readMyCoachAcquaintance(config,owner,env,'CA')
    const body={action:'start',personaId:'mira',locale:'en',operationId:randomUUID(),reuseProfile:false,
      accepted:true,privateSave:true,policyVersion:local.policy.version}
    const opened=await encounter.startMyCoachAcquaintance(config,owner,await confirmEntry(owner,body,env,'CA'),env,'CA')
    assert.equal(opened.encounter.protocol.currentQuestion.field,'preferred_name')
    const removed=await edit(null,saved.profileRevision)
    assert.equal(removed.topicCoverage.find(row=>row.field==='preferred_name').status,'private')
    assert.equal(removed.encounter.protocol.currentQuestion.field,'self_description')
    assert.equal(removed.encounter.deadlineAt,opened.encounter.deadlineAt)
    const input={action:'turn',encounterId:removed.encounter.id,revision:removed.encounter.revision,operationId:randomUUID(),message:'I enjoy painting'}
    await assert.rejects(encounter.turnMyCoachAcquaintance(config,owner,{...input,answerTo:opened.encounter.protocol.currentQuestion.questionId},{env,country:'CA'}),{status:409})
    const next=await encounter.turnMyCoachAcquaintance(config,owner,{...input,answerTo:removed.encounter.protocol.currentQuestion.questionId},{env,country:'CA'})
    assert.equal(next.encounter.candidates.at(-1).field,'self_description')
  })
  await t.test('a locale with no approved coach voice can complete and save its first-party answer',async()=>{
    const owner=actor()
    await admin.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')",[owner.id])
    const start=await launch(owner,'mira','es')
    assert.equal(start.voiceMode,'unavailable')
    const result=await encounter.turnMyCoachAcquaintance(config,owner,{action:'turn',encounterId:start.encounter.id,revision:0,operationId:randomUUID(),answerTo:start.encounter.protocol.currentQuestion.questionId,message:'Iris'},{env})
    assert.equal(result.encounter.candidates[0].value,'Iris')
    const withProviderRemoved=await encounter.readMyCoachAcquaintance(config,owner,{})
    assert.equal(withProviderRemoved.policy.version,start.encounter.policyVersion)
    assert.equal((await review(owner,result,['preferred_name'],'confirm')).profile[0].value,'Iris')
  })
  const protocolId = mira.acquaintanceProtocolId
  assert.ok(protocolId)
  assert.equal(mira.encounter.protocol.currentQuestion.field, 'preferred_name')
  const candidate = await answer(first, mira, 'My name is Rowan', 'Rowan')
  const draft = await launch(first, 'mira')
  assert.equal(draft.encounter.continuity.mode,'continue')
  assert.equal(draft.encounter.id,candidate.encounter.id)
  assert.equal(draft.encounter.deadlineAt,candidate.encounter.deadlineAt)
  assert.deepEqual(draft.encounter.protocol,candidate.encounter.protocol)
  assert.deepEqual(draft.encounter.candidates,candidate.encounter.candidates)
  await closeDatabase()
  const fromOtherTab = await read(first)
  assert.equal(fromOtherTab.encounter.id, draft.encounter.id)
  assert.equal(fromOtherTab.encounter.deadlineAt, draft.encounter.deadlineAt)
  assert.deepEqual(fromOtherTab.encounter.turns, draft.encounter.turns)
  assert.deepEqual(fromOtherTab.encounter.candidates, draft.encounter.candidates)
  assert.deepEqual(fromOtherTab.encounter.protocol, draft.encounter.protocol)
  assert.deepEqual((await read(first)).profile, [])
  await assert.rejects(review(first, draft, ['life_context'], 'confirm'), {status:400})
  await assert.rejects(review(second, draft, ['preferred_name'], 'confirm'), {status:409})
  const confirmId = randomUUID()
  const confirmed = await review(first, draft, ['preferred_name'], 'confirm', confirmId)
  const duplicate = await review(first, draft, ['preferred_name'], 'confirm', confirmId)
  assert.equal(duplicate.profileRevision, confirmed.profileRevision)
  assert.equal(confirmed.encounter.reviewed, false)
  assert.equal(confirmed.profile.find(x => x.id === 'preferred_name')?.value, 'Rowan')
  const stored = await admin.query('select payload_ciphertext from app_private.personal_coaching_sessions where account_id=$1',[first.id])
  assert.equal(stored.rowCount,1)
  assert.doesNotMatch(stored.rows[0].payload_ciphertext, /Rowan|preferred_name/)
  await closeDatabase()
  const resumed = await read(first)
  assert.equal(resumed.encounter.id, mira.encounter.id)
  assert.equal(resumed.encounter.deadlineAt, mira.encounter.deadlineAt)
  assert.deepEqual(resumed.profile, confirmed.profile)
  assert.deepEqual((await read(second)).profile, [])
  assert.equal((await read(second)).encounter, null)
  await review(first, resumed)
  await assert.rejects(encounter.openMyCoachAcquaintanceVoice(config,first,{...voiceRequest,operationId:randomUUID()},voiceTransport),{status:409})
  assert.equal(speechCalls,2)
  const max = await launch(first, 'max')
  assert.equal(max.acquaintanceProtocolId, protocolId)
  assert.match(max.encounter.turns[0].content, /Rowan/)
  assert.notEqual(max.encounter.protocol.currentQuestion.field, 'preferred_name')
  const field = max.encounter.protocol.currentQuestion.field
  const words = 'I am organized and curious'
  const next = await answer(first, max, words, words)
  await review(first, next, [field])
  let caesar = await launch(first, 'caesar')
  assert.equal(caesar.acquaintanceProtocolId, protocolId)
  assert.deepEqual(new Map(caesar.profile.map(x => [x.id,x.value])), new Map([['preferred_name','Rowan'],[field,words]]))
  assert.deepEqual(caesar.encounters.map(x => x.personaId), ['caesar','max','mira'])
  assert.notEqual(caesar.encounter.protocol.currentQuestion.field,field)
  const nextWords = 'English is my preferred language'
  caesar = await answer(first, caesar, nextWords, nextWords, {remember:words,spoken:true})
  const correction = await encounter.turnMyCoachAcquaintance(config, first, {action:'turn', encounterId:caesar.encounter.id,
    revision:caesar.encounter.revision, operationId:randomUUID(), message:'Call me River'}, {env})
  assert.match(correction.reply,/River/)
  assert.equal((await read(first)).profile.find(x=>x.id==='preferred_name').value,'Rowan')
  caesar = await review(first,correction,['preferred_name'],'confirm')
  assert.equal(caesar.profile.find(x=>x.id==='preferred_name').value,'River')
  const oldDeadline = caesar.encounter.deadlineAt
  const clock = t.mock.method(Date, 'now', () => oldDeadline - 35000)
  assert.equal((await read(first)).encounter.phase,'review')
  clock.mock.mockImplementation(() => oldDeadline)
  let reserved = 0
  const timeout = await encounter.turnMyCoachAcquaintance(config, first, {action:'turn', encounterId:caesar.encounter.id, revision:caesar.encounter.revision,
    operationId:randomUUID(), message:'Time check'}, {env,reserveModelCall: async () => { reserved++ }, connectGemini: () => {throw Error('unexpected transport')}})
  assert.equal(timeout.encounter.phase,'ended')
  assert.equal(reserved,0)
  clock.mock.restore()
  await review(first,timeout)
  const edited = value => encounter.editMyCoachAcquaintanceProfile(config,first, {action:'editProfile', confirmed:true,
    value, field:'preferred_name',profileRevision:caesar.profileRevision,operationId:randomUUID()})
  const concurrent = await Promise.allSettled([edited('Morgan'),edited('Marin')])
  assert.equal(concurrent.filter(x=>x.status==='fulfilled').length,1)
  assert.equal(concurrent.find(x=>x.status==='rejected').reason.status,409)
  const storedName = concurrent.find(x=>x.status==='fulfilled').value.profile.find(x=>x.id==='preferred_name').value
  const afterEdit = await launch(first,'mira')
  assert.ok(afterEdit.encounter.turns[0].content.includes(storedName))
  const restart={action:'start',personaId:'mira',locale:'en',operationId:randomUUID(),
    reuseProfile:true,accepted:true,privateSave:true,policyVersion}
  const staleRestart=await confirmEntry(first,restart,env,null,'restart')
  assert.deepEqual((await read(first)).encounter,afterEdit.encounter)
  await encounter.editMyCoachAcquaintanceProfile(config,first,{action:'editProfile',operationId:randomUUID(),
    field:'occupation',value:'I teach stage design',confirmed:true,profileRevision:afterEdit.profileRevision})
  await assert.rejects(encounter.startMyCoachAcquaintance(config,first,staleRestart,env),{code:'MY_COACH_ACQUAINTANCE_RECOVERY_REQUIRED'})
  const restartBody=await confirmEntry(first,restart,env,null,'restart')
  const freshTraversal=await encounter.startMyCoachAcquaintance(config,first,restartBody,env)
  assert.equal(freshTraversal.encounter.continuity.mode,'restart')
  assert.equal(freshTraversal.acquaintanceProtocolId,afterEdit.acquaintanceProtocolId)
  assert.notEqual(freshTraversal.encounter.id,afterEdit.encounter.id)
  assert.ok(freshTraversal.encounters.some(entry=>entry.id===afterEdit.encounter.id))
  assert.ok(!freshTraversal.encounter.turns[0].content.includes(storedName))
  assert.equal(freshTraversal.encounter.protocol.currentQuestion.field,'preferred_name')
  await review(first,freshTraversal)
  const privateRun = await launch(first,'max','en',randomUUID(),false)
  assert.ok(!privateRun.encounter.turns[0].content.includes(storedName))
  const privateDraft = await answer(first,privateRun,'Call me Sage','Sage',{omit:words})
  await review(first,privateDraft)
  await grant(first, 0, {memory_enabled:false})
  assert.deepEqual((await read(first)).profile, [])
  await assert.rejects(launch(first,'mira'), {status:403})
  await encounter.deleteMyCoachAcquaintance(config,first,{action:'delete',confirmed:true})
  await grant(first, 1, allow)
  assert.deepEqual((await read(first)).profile, [])
  assert.equal((await read(first)).encounter, null)
  const restarted = await launch(first,'mira')
  assert.ok(!restarted.encounter.turns[0].content.includes(storedName))
  assert.notEqual(restarted.acquaintanceProtocolId,protocolId)
  await review(first,restarted)
  const editedProfile=await encounter.editMyCoachAcquaintanceProfile(config,first,{action:'editProfile',operationId:randomUUID(),
    field:'preferred_name',value:'Cedar',confirmed:true,profileRevision:restarted.profileRevision})
  const withMemory=await launch(first,'sofia')
  assert.match(withMemory.encounter.turns[0].content,/Cedar/)
  const withoutName=await encounter.editMyCoachAcquaintanceProfile(config,first,{action:'editProfile',operationId:randomUUID(),
    field:'preferred_name',value:null,confirmed:true,profileRevision:editedProfile.profileRevision})
  const correctedHistory=await answer(first,withoutName,'I prefer direct language','I prefer direct language',{omit:'Cedar'})
  await review(first,correctedHistory)
  const quotaEncounter=await launch(first,'max')
  let budgetAttempts=0,providerAttempts=0
  const limitedTransport={env,reserveModelCall:async()=>{budgetAttempts++;throw Object.assign(new Error('RATE_LIMITED'),{status:429})},
    connectGemini:()=>{providerAttempts++;throw Error('unreachable')}}
  const limitedRequest={action:'turn',encounterId:quotaEncounter.encounter.id,revision:quotaEncounter.encounter.revision,
    operationId:randomUUID(),message:'I prefer calmer discussions'}
  const limited=await encounter.turnMyCoachAcquaintance(config,first,limitedRequest,limitedTransport)
  assert.match(limited.statusMessage,/limit/)
  assert.equal(limited.replyUnavailable,true)
  assert.equal(limited.encounter.pending,false)
  const retried=await encounter.turnMyCoachAcquaintance(config,first,limitedRequest,limitedTransport)
  assert.equal(retried.statusMessage,limited.statusMessage)
  assert.equal(budgetAttempts,1);assert.equal(providerAttempts,0)
  await review(first,limited)
  const quiet=await launch(second,'merlin')
  const reflection=await answer(second,quiet,'My name is Wren','Wren',{followUpQuestionId:''})
  assert.equal(reflection.encounter.protocol.currentQuestion,null)
  const freeVariant=quiet.encounter.protocol.currentQuestion.questionId.split('.')[1]
  const literalFacts={Q04:'I teach music',Q08:'I feel hopeful',Q11:'I need time to rest',Q12:'My priority is sleep',Q15:'I value kindness'}
  let freeText=await answer(second,reflection,Object.values(literalFacts).join('. ')+'.',null,{additionalFacts:
    Object.entries({...literalFacts,Q17:'Music always makes me happy'}).map(([id,evidenceQuote])=>({
      questionId:id+'.'+freeVariant,confidence:'high',evidenceQuote,normalizedValue:evidenceQuote,
    }))})
  const expectedFields=['occupation','current_feelings','current_needs','priorities','values']
  assert.match(freeText.encounter.protocol.currentQuestion.questionId,/^Q02\.[123]$/)
  assert.equal(freeText.encounter.turns.at(-1).questionId,freeText.encounter.protocol.currentQuestion.questionId)
  assert.deepEqual(freeText.encounter.protocol.answers.slice(reflection.encounter.protocol.answers.length).map(row=>row.field),expectedFields)
  assert.deepEqual(freeText.encounter.candidates.slice(reflection.encounter.candidates.length).map(row=>row.field),expectedFields)
  assert.equal(new Set(freeText.encounter.candidates.slice(-expectedFields.length).map(row=>row.sourceTurnId)).size,1)
  const draftBefore=freeText
  const decision=(field,decision,value)=>{
    const answerId=freeText.encounter.candidates.find(c=>c.field===field).turnId
    return {field,answerId,decision,...(value?{value}:{})}
  }
  const choices=[decision('current_needs','confirm'),decision('priorities','correct','Meeting friends matters to me'),decision('values','skip')]
  const fieldReview={action:'reviewFields',operationId:randomUUID(),encounterId:freeText.encounter.id,revision:freeText.encounter.revision,
    scenarioVersion:freeText.encounter.protocol.scenarioVersion,templateVersion:freeText.encounter.protocol.templateVersion??null,decisions:choices}
  const submit=(payload,owner=second)=>encounter.reviewMyCoachAcquaintance(config,owner,payload)
  await assert.rejects(submit({...fieldReview,templateVersion:'other'}),{status:409})
  await assert.rejects(submit({...fieldReview,revision:fieldReview.revision-1}),{status:409})
  await assert.rejects(submit(fieldReview,first),{status:409})
  await assert.rejects(submit({...fieldReview,decisions:[choices[0],{...choices[1],answerId:choices[2].answerId}]}),{status:409})
  freeText=await submit(fieldReview)
  assert.equal(freeText.encounter.protocol.revision,draftBefore.encounter.protocol.revision+1)
  assert.equal(freeText.encounter.revision,draftBefore.encounter.revision+1)
  assert.equal(freeText.profileRevision,draftBefore.profileRevision)
  assert.deepEqual(freeText.profile,draftBefore.profile)
  const reviewed=(field,record=freeText)=>record.encounter.protocol.answers.findLast(row=>row.field===field)
  assert.equal(reviewed('current_needs').status,'confirmed_by_client')
  assert.equal(reviewed('priorities').normalizedValue,choices[1].value)
  assert.equal(reviewed('values').status,'skipped_by_client')
  assert.ok(freeText.encounter.turns.some(t=>t.content===choices[1].value&&t.correctsAnswerId===choices[1].answerId))
  assert.ok(freeText.encounter.turns.some(t=>t.role==='user'&&t.content.includes(literalFacts.Q12)))
  assert.deepEqual((await submit(fieldReview)).encounter,freeText.encounter)
  await assert.rejects(submit({...fieldReview,decisions:[choices[2]]}),{status:409})
  await assert.rejects(submit({...fieldReview,operationId:randomUUID()}),{status:409})
  assert.deepEqual((await read(second)).encounter.protocol,freeText.encounter.protocol)
  // A clarification started before review arrives just after it: no further question or empty assistant turn.
  const reviewEdge=freeText.encounter.deadlineAt-35000
  const crossing=t.mock.method(Date,'now',()=>reviewEdge-500)
  const clarify='Could you clarify that preference?'
  let closing
  try{
    closing=await answer(second,freeText,'I am still thinking about that.',undefined,{checkStatus:'ambiguous',clarification:clarify,
      coachReply:clarify,beforeReply:()=>crossing.mock.mockImplementation(()=>reviewEdge+1)})
  }finally{crossing.mock.restore()}
  assert.equal(closing.encounter.phase,'ended')
  assert.equal(closing.encounter.turns.at(-1).questionId,null)
  assert.ok(closing.reply.trim())
  assert.doesNotMatch(closing.reply,/[?？]/u)
  assert.equal(closing.encounter.protocol.answers.at(-1).status,'unresolved')
  const savedFreeText=await review(second,closing,['current_needs'])
  assert.deepEqual(savedFreeText.profile.map(row=>[row.id,row.value]),[['current_needs','I need time to rest']])
  assert.equal(savedFreeText.encounter.protocol.answers.find(row=>row.field==='occupation').status,'not_shared_by_client')
  assert.equal(reviewed('values',savedFreeText).status,'skipped_by_client')
  assert.equal(reviewed('priorities',savedFreeText).status,'not_shared_by_client')
  const clearedFreeText=await encounter.editMyCoachAcquaintanceProfile(config,second,{action:'editProfile',operationId:randomUUID(),
    field:'current_needs',value:null,confirmed:true,profileRevision:savedFreeText.profileRevision})
  assert.equal(clearedFreeText.topicCoverage.find(row=>row.id==='T11').status,'private')
  // Three separately reviewable facts from one statement, plus a fabricated candidate which must never appear.
  const opening=await launch(second,'merlin')
  const sample='My name is Robin. I work as a teacher. My priority is family time.'
  const variant=opening.encounter.protocol.currentQuestion.questionId.split('.')[1]
  const question=topic=>topic+'.'+variant
  const multi=await answer(second,opening,sample,'Robin',{additionalFacts:[
    {questionId:question('Q04'),confidence:'high',evidenceQuote:'I work as a teacher',normalizedValue:'I work as a teacher'},
    {questionId:question('Q12'),confidence:'high',evidenceQuote:'My priority is family time',normalizedValue:'My priority is family time'},
    {questionId:question('Q16'),confidence:'high',evidenceQuote:'I enjoy swimming',normalizedValue:'I enjoy swimming'}],followUpQuestionId:question('Q07')})
  assert.equal(multi.encounter.protocol.currentQuestion.questionId,question('Q07'))
  assert.deepEqual(multi.encounter.candidates.map(row=>row.field),['preferred_name','occupation','priorities'])
  assert.equal(new Set(multi.encounter.candidates.map(row=>row.turnId)).size,3)
  const interim=await review(second,multi,['preferred_name'],'confirm')
  assert.deepEqual(interim.encounter.candidates.map(row=>row.field),['occupation','priorities'])
  assert.deepEqual(interim.profile.map(row=>row.id),['preferred_name'])
  await closeDatabase()
  const reloaded=await read(second)
  const request={action:'review',encounterId:reloaded.encounter.id,operationId:randomUUID(),revision:reloaded.encounter.revision,
    profileRevision:reloaded.profileRevision,approvedFields:['occupation'],shareApproved:true,corrections:{occupation:'I teach music'}}
  await assert.rejects(encounter.reviewMyCoachAcquaintance(config,second,{...request,corrections:{priorities:'other'}}),{status:400})
  const saved=await encounter.reviewMyCoachAcquaintance(config,second,request)
  const receipt=await encounter.reviewMyCoachAcquaintance(config,second,request)
  assert.equal(saved.profileRevision,receipt.profileRevision)
  await assert.rejects(encounter.reviewMyCoachAcquaintance(config,second,{...request,corrections:{occupation:'Different'}}),{status:409})
  assert.deepEqual(saved.profile.map(row=>[row.id,row.value]),[['preferred_name','Robin'],['occupation','I teach music']])
  assert.equal(saved.encounter.protocol.answers.find(row=>row.field==='occupation').normalizedValue,'I teach music')
  assert.equal(saved.encounter.protocol.answers.find(row=>row.field==='priorities').status,'not_shared_by_client')
  assert.ok(saved.encounter.turns.some(row=>row.content===sample))
  assert.ok(saved.encounter.turns.some(row=>row.content==='I teach music'&&row.role==='user'))
  await closeDatabase()
  assert.deepEqual((await read(second)).profile,saved.profile)
  for (const locale of ['en','ru','es']) for (const id of PUBLIC_COACH_PERSONA_IDS) {
    const run = await launch(second, id, locale)
    assert.equal(run.encounter.personaId,id)
    assert.equal(run.encounter.locale,locale)
    assert.equal(run.encounter.protocol.stages.length,6)
    await review(second,run)
  }
}
