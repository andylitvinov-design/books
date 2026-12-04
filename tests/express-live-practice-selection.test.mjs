import test from 'node:test'
import assert from 'node:assert/strict'
import {PRACTICE_REGISTRY,choosePractice,registeredPractice} from '../lib/coaching/practice-intelligence.mjs'
import {relaxChatPreferenceSpec} from '../lib/coaching/relax-chat-preferences.mjs'
import {expressPracticeView} from '../lib/app/intelligent-daybook-express.mjs'
import {resolveExpressLiveSelection,makeExpressLiveCue,createExpressLivePracticeGate,loadExpressLivePracticeMemory} from '../lib/coaching/express-live-practice-selection.mjs'
import {createFreeTurnDirector,FREE_TURN_DIRECTOR_TOOL} from '../lib/coaching/free-coach-turn-director.mjs'
const memory={complete:true,discomfortPracticeIds:[]}
function fixture(coachId,locale,variant,focus){
 const spec=relaxChatPreferenceSpec({program:'anti-stress',courseSessionId:'anti_stress_mini',locale},coachId)
 const rows=['start_permission','support_focus','neutral_anchor','practice_permission'].map(fieldId=>{const f=spec.fields.find(r=>r.id===fieldId);return {fieldId,label:f.label,status:'candidate',value:f.options[fieldId==='neutral_anchor'?variant:fieldId==='support_focus'?focus:0].value}})
 const snapshot={...spec,id:'synthetic-attempt',rows}
 return {spec,snapshot,memory,elapsedSeconds:90,remainingSeconds:90,canPractice:true,resolveResource:registeredPractice,select:choosePractice,practiceView:expressPracticeView}
}
test('all 126 coach/voice language/variant/goal cases; no private history in cue',()=>{
 for(const r of PRACTICE_REGISTRY)for(const locale of ['en','ru'])for(let variant=0;variant<3;variant++)for(let focus=0;focus<3;focus++){
  const input=fixture(r.coachIds[0],locale,variant,focus),selected=resolveExpressLiveSelection(input)
  assert.equal(selected.practiceId,r.practiceId);assert.equal(selected.version,r.version);assert.equal(selected.variant,variant)
  assert.equal(selected.steps[1],expressPracticeView({coachId:r.coachIds[0],version:1,variant},locale).steps[1])
  const cue=makeExpressLiveCue(selected).realtimeInput.text
  assert.match(cue,/APPLICATION VERIFIED PRACTICE START/);assert.ok(cue.includes(selected.steps[1]))
  for(const secret of ['synthetic-attempt','discomfortPracticeIds','ownerId','support_focus'])assert.ok(!cue.includes(secret))
  for(const patch of [{memory:null},{memory:{complete:false,discomfortPracticeIds:[]}},{memory:{complete:true,discomfortPracticeIds:[r.practiceId]}},{canPractice:false},{remainingSeconds:44},{elapsedSeconds:121},{snapshot:{...input.snapshot,rows:input.snapshot.rows.filter(x=>x.fieldId!=='practice_permission')}},{snapshot:{...input.snapshot,coachId:'caesar'}}])assert.equal(resolveExpressLiveSelection({...input,...patch}),null)
 }
})
test('controlled Director requires exact issued cue and blocks pacing on denied selection',()=>{
 const raw={realtimeInput:{text:'[APPLICATION VERIFIED PRACTICE START — fixture]'}}
 const input=fixture('mira','en',0,2)
 const capture={snapshot:()=>input.snapshot,canPractice:()=>true,planHumanReply:()=>({instruction:'wait',awaitVerification:'practice_permission',holdAudio:true}),verifiedContinuation:()=>raw}
 const call=id=>({functionCalls:[{id,name:FREE_TURN_DIRECTOR_TOOL}]})
 for(const history of [null,{complete:true,discomfortPracticeIds:['express_relax_mira']},memory]){
  const director=createFreeTurnDirector({capture,practiceGate:createExpressLivePracticeGate({spec:input.spec,capture,memory:history})})
  assert.throws(()=>director.appTurn(raw),/BOUNDARY/)
  director.humanTurn();director.toolCall(call('once'));director.complete()
  const cue=director.nextContinuation({elapsedSeconds:90,remainingSeconds:90})
  assert.equal(director.allowPacing(),false)
  if(history===memory){assert.match(cue.realtimeInput.text,/VERIFIED PRACTICE START/);assert.throws(()=>director.appTurn(raw),/BOUNDARY/)}
  else assert.match(cue.realtimeInput.text,/Close warmly without an exercise/)
  director.appTurn(cue);assert.equal(director.allowPacing(),history===memory);director.complete()
  director.humanTurn();assert.equal(director.allowPacing(),false)
 }
})
test('history load uses owner scoped existing reader; cancellation and invalid results fail closed',async()=>{
 const accountId='00000000-0000-4000-8000-000000000001',signal=new AbortController().signal
 let calls=0
 const read=async(path,body,method,opts)=>{calls++;assert.equal(path,'daybook-journal?limit=50');assert.equal(method,'GET');assert.equal(opts.accountId,accountId);assert.equal(opts.signal,signal);return {entries:[],nextCursor:null}}
 assert.deepEqual(await loadExpressLivePracticeMemory({fetcher:read,accountId,signal,isCurrent:()=>true}),memory)
 assert.equal(calls,1)
 assert.equal(await loadExpressLivePracticeMemory({fetcher:read,accountId,signal,isCurrent:()=>false}),null)
 assert.equal(await loadExpressLivePracticeMemory({fetcher:async()=>({entries:[],nextCursor:'bad'}),accountId,signal,isCurrent:()=>true}),null)
})
