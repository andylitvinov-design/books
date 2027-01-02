import {coachPrivateMemoryRecipient} from '../lib/coaching/coach-staged-memory.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {runInNewContext} from 'node:vm'
import * as recall from '../lib/coaching/coach-private-recall.mjs'

const reviewed={
  provenance:'client_reviewed_dialogue',completedAt:'2026-11-25T11:00:00Z',
  goal:'Synthetic focus',clientSummary:'Synthetic conclusion',clientNextStep:'Try the cedar exercise',
  turns:[{role:'user',content:'Synthetic raw transcript'}],
}

test('private entry projects one reviewed anchor and localizes its follow-up',()=>{
  assert.equal(typeof recall.projectCoachEntryContext,'function')
  const entry=recall.projectCoachEntryContext(reviewed,false)
  assert.deepEqual(entry,{kind:'next_step',value:'Try the cedar exercise'})
  for(const language of ['en','ru','es']){
    const text=recall.privateCoachEntryText(entry,language)
    assert.ok(text.includes('Try the cedar exercise'))
    assert.equal(text.match(/\?/g)?.length,1)
    assert.doesNotMatch(text,/Synthetic raw transcript|Synthetic conclusion|Synthetic focus/)
  }
  assert.deepEqual(recall.projectCoachEntryContext({...reviewed,clientNextStep:''},false),{kind:'topic',value:'Synthetic focus'})
})

test('private entry distinguishes unfinished and unavailable context without quoting a draft',()=>{
  assert.equal(typeof recall.projectCoachEntryContext,'function')
  assert.deepEqual(recall.projectCoachEntryContext(reviewed,true),{kind:'unfinished'})
  assert.deepEqual(recall.projectCoachEntryContext({...reviewed,provenance:'client_autosaved_unreviewed_draft'},false),{kind:'none'})
  assert.equal(recall.privateCoachEntryText({kind:'none'},'en'),'')
  assert.match(recall.privateCoachEntryText({kind:'unavailable'},'en'),/could not/i)
  assert.doesNotMatch(recall.privateCoachEntryText({kind:'unfinished'},'en'),/cedar|confirmed/i)
})

test('account-bound entry projection is awaited before Play and kept out of provider setup and history',()=>{
  const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
  const route=readFileSync(new URL('../app/api/app/my-coach/protocol/route.js',import.meta.url),'utf8')
  const storage=readFileSync(new URL('../lib/app/personal-coaching.js',import.meta.url),'utf8')
  const bootstrap=ui.slice(ui.indexOf("appFetch('bootstrap?view=portrait'"),ui.indexOf("view=capabilities"))
  assert.match(bootstrap,/view=greeting-identity&includeContext=true/)
  assert.match(bootstrap,/accountId:id/)
  assert.match(bootstrap,/setGreetingIdentity\(\{status:'ready',[\s\S]*entryContext:value.entryContext/)
  assert.match(route,/readMyCoachGreetingIdentity\(config,actor,\{includeContext\}\)/)
  assert.match(storage,/const blocked=protocol&&!hasNewerDraft&&protocolMemoryBlocked\(await readProtocolMemoryBarriers\(db,actor,\[protocol\.id\]\),protocol\.id\)/)
  assert.match(storage,/includeContext\?\{entryContext:blocked\?\{kind:'correction_pending'\}:projectCoachEntryContext\(protocol,hasNewerDraft\)/)
  const enter=ui.slice(ui.indexOf('function enterCoachingFromGreeting'),ui.indexOf('const motionPhase'))
  assert.match(enter,/if\(greetingIdentity.status==='loading'(?:\|\|entryMemoryGrant\?\.status==='loading')?(?:\|\|courseRunId)?\)return/)
  assert.doesNotMatch(enter,/loadPrivateRecall|captureBasicIntroduction/)
  const portrait=ui.slice(ui.indexOf('function startSessionFromPortrait'),ui.indexOf('function ensureCoachMethodSession'))
  assert.doesNotMatch(portrait,/captureBasicIntroduction/)
  const relay=ui.slice(ui.indexOf('function acceptClarityRelayClock'),ui.indexOf('function queuePrivateDraft'))
  assert.doesNotMatch(relay,/loadPrivateRecall/)
  assert.equal(ui.match(/greetingIdentity\.entryContext/g)?.length,1)
  assert.match(ui,/greetingIdentity.owner===protocolOwnerRef.current/)
  assert.match(ui,/data-coach-private-entry-context/)
})

function simulateGreetingReads(){
  const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
  const start=ui.indexOf('  useEffect(()=>{\n    let active=true\n    const controller=new AbortController()')
  const nextEffect=ui.indexOf('\n  useEffect(',start+12)
  const pending=[],timers=new Set(),states=[],ready=[],recoveryResets=[],draftChanges=[]
  const owner={current:null},emotionReleaseRef={current:{sessionId:'old-visit'}},visualResets=[]
  let cleanup
  const geminiAvailabilityInFlightRef={current:null}
  const beginCheck=()=>{
    const controller=new AbortController()
    geminiAvailabilityInFlightRef.current={controller,owner:owner.current,protocol:'old-protocol'}
    return controller
  }
  const oldCheck=beginCheck()
  const retire=ui.match(/  function retireGeminiAvailabilityCheck\(\)\{[\s\S]*?\n  \}/)?.[0]
  assert.ok(retire,'use the actual capability retirement helper')
  runInNewContext(retire+'\n'+ui.slice(start,nextEffect),{
    AbortController,greetingIdentityAttempt:0,writtenChatEntry:true,geminiAvailabilityInFlightRef,
    setDraft:value=>draftChanges.push(value),
    useEffect:startEffect=>{cleanup=startEffect()},
    setTimeout:callback=>{timers.add(callback);return callback},
    clearTimeout:callback=>timers.delete(callback),
    turnsRef:{current:[]},protocolStartedRef:{current:null},protocolOwnerRef:owner,
    directRecovery:{current:{reset:()=>recoveryResets.push(owner.current)}},
    namePreferenceVersion:{current:null},emotionReleaseRef,
    setEmotionRelease:value=>visualResets.push(['release',value]),setEmotionDecision:value=>visualResets.push(['decision',value]),setEmotionSuspended:value=>visualResets.push(['suspended',value]),
    setGreetingIdentity:value=>states.push(value),
    setProtocolOwnerReady:value=>ready.push(value),
    appFetch:(path,body,method,{accountId,signal})=>new Promise((resolve,reject)=>{
      signal.addEventListener('abort',()=>reject(signal.reason),{once:true})
      pending.push({path,accountId,signal,resolve,reject})
    }),
  })
  return {pending,timers,states,ready,owner,cleanup,recoveryResets,emotionReleaseRef,visualResets,draftChanges,oldCheck,beginCheck,geminiAvailabilityInFlightRef}
}

const ownerId='10000000-0000-4000-8000-000000000001'
const nextRead=()=>new Promise(resolve=>setImmediate(resolve))

test('an incomplete Cabinet registration never starts account memory or advertises saving',async()=>{
  for(const onboardingState of ['new','deletion_requested',undefined]){
    const state=simulateGreetingReads()
    state.pending[0].resolve({account:{id:ownerId,onboardingState}})
    await nextRead()
    assert.equal(state.pending.length,1)
    assert.equal(state.owner.current,null)
    assert.deepEqual(state.draftChanges,[])
    assert.deepEqual(state.ready,[false])
    assert.equal(state.oldCheck.signal.aborted,true)
    assert.equal(state.geminiAvailabilityInFlightRef.current,null)
    assert.equal(state.states.at(-1).status,'ready')
    assert.equal(state.timers.size,0)
  }
})

test('slow account verification and memory loading each get their own bounded timeout and retry',async()=>{
  const state=simulateGreetingReads()
  ;[...state.timers][0]()
  await nextRead()
  assert.equal(state.pending.length,2)
  assert.equal(state.pending[0].signal.aborted,true)
  state.pending[1].resolve({account:{id:ownerId,onboardingState:'active'}})
  await nextRead()
  assert.equal(state.pending[2].accountId,ownerId)
  assert.equal(state.oldCheck.signal.aborted,true)
  assert.equal(state.geminiAvailabilityInFlightRef.current,null)
  assert.equal(state.emotionReleaseRef.current,null)
  assert.deepEqual(state.visualResets,[['release',null],['decision',null],['suspended',false]])
  ;[...state.timers][0]()
  await nextRead()
  assert.equal(state.pending.length,4)
  assert.equal(state.pending[3].accountId,ownerId)
  state.pending[3].resolve({entryContext:{kind:'unfinished'},hasPreviousProtocol:true})
  await nextRead()
  assert.equal(state.states.at(-1).entryContext.kind,'unfinished')
  assert.deepEqual(state.ready,[true])
  assert.equal(state.timers.size,0)
})

test('greeting memory stops on account mismatch or unmount',async()=>{
  const changed=simulateGreetingReads()
  changed.pending[0].resolve({account:{id:ownerId,onboardingState:'active'}})
  await nextRead()
  const currentCheck=changed.beginCheck()
  changed.pending[1].reject(Object.assign(Error('ACCOUNT_CHANGED'),{status:409}))
  await nextRead()
  assert.equal(changed.pending.length,2)
  assert.equal(changed.owner.current,null)
  assert.deepEqual(changed.ready,[true,false])
  assert.equal(currentCheck.signal.aborted,true)
  assert.equal(changed.geminiAvailabilityInFlightRef.current,null)
  assert.deepEqual(changed.recoveryResets,[null,ownerId])
  assert.deepEqual(changed.draftChanges,['',''])
  assert.equal(changed.states.at(-1).name,'')
  const closed=simulateGreetingReads()
  closed.cleanup()
  await nextRead()
  assert.equal(closed.pending.length,1)
  assert.equal(closed.pending[0].signal.aborted,true)
  assert.equal(closed.states.length,0)
})

test('entry consent binds the approved provider, blocks Gemini Free, and discards a withdrawn request',async()=>{
  const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
  const start=ui.indexOf('  async function approveEntryMemory(')
  const end=ui.indexOf('\n  }',start)+4
  let finish
  const requests=[],states=[],owner='synthetic-owner'
  const makeApprove=provider=>runInNewContext(ui.slice(start,end)+'\napproveEntryMemory',{
    AbortController,setTimeout,clearTimeout,
    entryMemoryRequest:{current:null},protocolOwnerRef:{current:owner},memoryProvider:provider,coachPrivateMemoryRecipient,entryContextTopic:'',contextSession:null,
    setContextPaused:()=>{},
    setEntryMemoryGrant:value=>states.push(value),
    appFetch:(path,body,method,opts)=>{
      requests.push(JSON.parse(JSON.stringify({path,body,method,accountId:opts.accountId})))
      return new Promise(resolve=>{finish=resolve})
    },
  })
  await makeApprove('gemini_free')(true)
  assert.equal(requests.length,0)
  const approve=makeApprove('groq')
  const enabling=approve(true)
  await approve(false)
  finish({schema:'hh-my-coach-staged-memory-v1',stage:'identity',stageToken:'synthetic'})
  await enabling
  assert.equal(states.at(-1),null)
  assert.deepEqual(requests,[{path:'my-coach/staged-memory',method:'POST',accountId:owner,
    body:{stage:'identity',provider:'groq',entry:true,consent:{
      sessionAccepted:true,priorSessions:true,providerSharing:true,
    }},
  }])
})

test('corrected memory shows a private notice without exposing old or corrected content in any locale',()=>{
  const blocked={kind:'correction_pending',value:'Synthetic previous step',topic:'Synthetic focus',conclusions:'Synthetic conclusion',nextStep:'Synthetic next step'}
  const notices=[]
  for(const locale of ['en','ru','es']){
    const notice=recall.privateCoachEntryText(blocked,locale)
    assert.ok(notice.length>20)
    assert.doesNotMatch(notice,/Synthetic/)
    assert.equal(recall.privateCoachRecallText(blocked,locale),notice)
    assert.equal(recall.coachReturningEntryRecall({
      identity:{owner:'synthetic-owner',status:'ready',entryMemoryEnabled:true,entryContext:blocked},
      grant:{owner:'synthetic-owner',status:'ready',provider:'groq',reviewedEntry:{provenance:'client_reviewed_dialogue',date:'2026-11-25T00:00:00Z',topic:'Synthetic focus',clientNextStep:'Synthetic next step'}},
      owner:'synthetic-owner',provider:'groq',
    },locale),'')
    notices.push(notice)
  }
  assert.equal(new Set(notices).size,3)
})

test('a reviewed conclusion alone is a private anchor and requires matching permission to speak',()=>{
 const owner='synthetic',provider='gemini_paid'
 const entryContext=recall.projectCoachEntryContext({...reviewed,goal:'',clientNextStep:''},false)
 assert.deepEqual(entryContext,{kind:'summary',value:reviewed.clientSummary})
 const identity={status:'ready',owner,entryMemoryEnabled:true,entryContext}
 const reviewedEntry={provenance:reviewed.provenance,date:reviewed.completedAt,clientConclusions:reviewed.clientSummary}
 const grant={owner,status:'ready',provider,reviewedEntry}
 for(const locale of ['ru','en','es']){
  const text=recall.privateCoachEntryText(entryContext,locale)
  assert.ok(text.includes(reviewed.clientSummary))
  assert.ok(!text.includes('Synthetic raw transcript'))
  const spoken=recall.coachReturningEntryRecall({owner,identity,grant,provider},locale)
  assert.ok(spoken.includes(reviewed.clientSummary))
  assert.doesNotMatch(spoken,/\?/)
  for(const change of [{grant:null},{owner:'other'},{provider:'gemini_free'},{paused:true},
    {grant:{...grant,reviewedEntry:{...reviewedEntry,clientConclusions:'other'}}}]){
   assert.equal(recall.coachReturningEntryRecall({owner,identity,grant,provider,...change},locale),'')
  }
 }
})
