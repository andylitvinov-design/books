
import test from 'node:test'
import assert from 'node:assert/strict'
import {createPracticeAttempt,restorePracticeAttempt,appendPracticeEvent,practiceAttemptOutcome,practicePreferenceEvidence} from '../lib/coaching/practice-attempt.mjs'
const scope={"ownerId":"synthetic-owner","courseId":"express-relax","sessionId":"express_relax_mira","coachId":"mira","sessionAttemptId":"synthetic-session","locale":"en","mode":"live-neutral"}
const resource={"practiceId":"express_relax_mira","resourceId":"express_relax_mira","version":"hh-express-relax-v2","courseIds":["express-relax"],"coachIds":["mira"],"languages":["en","ru","es"],"durationSeconds":40,"maxDurationSeconds":45}
const ctx={scope,eligibleResource:resource,accessVerified:true,safetyVerified:true}
const pick={"attemptId":"attempt-1","decisionId":"decision-1","eventId":"e0","practiceId":"express_relax_mira","resourceId":"express_relax_mira","resourceVersion":"hh-express-relax-v2","targetId":"self-reported-tension","maxDurationSeconds":45}
const start=(extra={})=>createPracticeAttempt(ctx,{...pick,...extra})
const push=(r,e,expectedRevision=r.revision,s=scope)=>appendPracticeEvent(r,e,{scope:s,expectedRevision})
test('owner and resource/version scope, no consent inferred, reject unknown fields and stale revisions',()=>{
 const r=start()
 assert.equal(r.revision,1);assert.equal(practiceAttemptOutcome(r,scope).status,'recommended')
 assert.throws(()=>createPracticeAttempt({...ctx,accessVerified:false},pick),/SCOPE/)
 assert.throws(()=>createPracticeAttempt({...ctx,safetyVerified:false},pick),/SCOPE/)
 assert.throws(()=>start({resourceVersion:'wrong'}),/RESOURCE/)
 assert.throws(()=>start({maxDurationSeconds:46}),/DURATION/)
 assert.throws(()=>push(r,{id:'e1',type:'started'}),/TRANSITION/)
 assert.throws(()=>push(r,{id:'e1',type:'accepted',privateText:'not allowed'}),/EVENT/)
 assert.throws(()=>push(r,{id:'e1',type:'accepted'},0),/REVISION_CONFLICT/)
 assert.throws(()=>push(r,{id:'e1',type:'accepted'},1,{...scope,ownerId:'other'}),/SCOPE/)
 const next=push(r,{id:'e1',type:'accepted'})
 assert.equal(push(next,{id:'e1',type:'accepted'},1).revision,2)
 assert.throws(()=>push(next,{id:'e1',type:'declined'}),/EVENT_CONFLICT/)
})
test('interruption restores the same attempt but requires fresh consent, preserves zero and target, bounds actual duration',()=>{
 let r=start()
 for(const e of [{id:'e1',type:'before',targetId:pick.targetId,rating:0},{id:'e2',type:'accepted'},{id:'e3',type:'started'},{id:'e4',type:'adapted',adaptation:'eyes-open'},{id:'e5',type:'interrupted',elapsedSeconds:15}])r=push(r,e)
 assert.equal(practiceAttemptOutcome(r,scope).requiresFreshPermission,true)
 assert.throws(()=>push(r,{id:'e6',type:'started'}),/TRANSITION/)
 r=restorePracticeAttempt(JSON.parse(JSON.stringify(r)),scope)
 r=push(r,{id:'e6',type:'resumed'})
 assert.throws(()=>push(r,{id:'e7',type:'started'}),/TRANSITION/)
 r=push(r,{id:'e7',type:'accepted'});r=push(r,{id:'e8',type:'started'})
 assert.throws(()=>push(r,{id:'e9',type:'completed',elapsedSeconds:31}),/TRANSITION/)
 r=push(r,{id:'e9',type:'completed',elapsedSeconds:20})
 assert.throws(()=>push(r,{id:'e10',type:'after',targetId:'different',rating:3}),/RATING/)
 r=push(r,{id:'e10',type:'after',targetId:pick.targetId,rating:3})
 r=push(r,{id:'e11',type:'feedback',comfort:'comfortable',useful:true,repeat:true})
 const result=practiceAttemptOutcome(r,scope)
 assert.equal(result.actualDurationSeconds,35);assert.equal(result.before,0);assert.equal(result.after,3);assert.equal(result.delta,3)
 assert.equal(result.terminal,true);assert.equal(result.awardsCourseCredit,false);assert.deepEqual(result.adaptations,['eyes-open'])
 assert.throws(()=>restorePracticeAttempt({...r,revision:1},scope),/SCOPE/)
})
test('preference evidence deduplicates revisions, excludes discomfort and does not invent scores or automatic recommendations on partial history',()=>{
 let a=start()
 const partial=a
 for(const e of [{id:'a1',type:'accepted'},{id:'a2',type:'started'},{id:'a3',type:'completed',elapsedSeconds:15},{id:'a4',type:'feedback',comfort:'comfortable',useful:true,repeat:true}])a=push(a,e)
 const options={ownerId:scope.ownerId,complete:true}
 const good=practicePreferenceEvidence([partial,a,a],options).items[0]
 assert.equal(good.attempts,1);assert.equal(good.completed,1);assert.equal(good.preferRepeat,true);assert.equal(good.paired,0)
 assert.equal(practicePreferenceEvidence([a],{...options,complete:false}).items[0].preferRepeat,false)
 assert.throws(()=>practicePreferenceEvidence([a],{...options,ownerId:'other'}),/SCOPE/)
 let b=start({attemptId:'second',decisionId:'second'})
 for(const e of [{id:'b1',type:'accepted'},{id:'b2',type:'started'},{id:'b3',type:'stopped',elapsedSeconds:2},{id:'b4',type:'feedback',comfort:'uncomfortable',useful:false,repeat:false}])b=push(b,e)
 const both=practicePreferenceEvidence([a,b],options).items[0]
 assert.equal(both.excludeAutomaticRepeat,true);assert.equal(both.preferRepeat,false);assert.equal(practiceAttemptOutcome(b,scope).delta,null)
 let c=start({attemptId:'third'});c=push(c,{id:'c1',type:'declined'})
 assert.equal(practiceAttemptOutcome(c,scope).attempted,false)
 assert.throws(()=>push(c,{id:'c2',type:'started'}),/TRANSITION/)
 const divergent=push(start(),{id:'other',type:'skipped'})
 assert.throws(()=>practicePreferenceEvidence([a,divergent],options),/ATTEMPT_CONFLICT/)
})

test('canonical persisted history validates bounded revisions, all events and exact session scope',()=>{
 const r=start(),a=push(r,{id:'a',type:'accepted'})
 const reordered={...a,header:Object.fromEntries(Object.entries(a.header).reverse())}
 assert.deepEqual(restorePracticeAttempt(reordered,scope),a)
 assert.equal(practicePreferenceEvidence([a,reordered],{ownerId:scope.ownerId,complete:true}).items.length,1)
 for(const changed of [{...a,revision:3},{...a,header:{...a.header,extra:true}},{...a,events:Array(2)},{...a,events:[a.events[0],a.events[0]]},{...a,events:[a.events[0],{id:'x',type:'completed',elapsedSeconds:4}]}])assert.throws(()=>restorePracticeAttempt(changed,scope),/PRACTICE_ATTEMPT_/)
 assert.throws(()=>restorePracticeAttempt(a,{...scope,sessionAttemptId:'other-session'}),/SCOPE/)
 assert.throws(()=>restorePracticeAttempt(a,{...scope,locale:'ru'}),/SCOPE/)
 assert.equal(appendPracticeEvent(a,{id:'a',type:'accepted'},{scope,expectedRevision:1}).revision,2)
})
test('a preference requires comfort and desire to repeat on the same completed attempt',()=>{
 const finish=(attemptId,comfort,repeat,useful)=>{
  let r=start({attemptId})
  for(const e of [{id:'f1',type:'accepted'},{id:'f2',type:'started'},{id:'f3',type:'completed',elapsedSeconds:15},{id:'f4',type:'feedback',comfort,repeat,useful}])r=push(r,e)
  return r
 }
 const options={ownerId:scope.ownerId,complete:true}
 const a=finish('a','comfortable',false,true),b=finish('b','neutral',true,null)
 assert.equal(practicePreferenceEvidence([a,b],options).items[0].preferRepeat,false)
 assert.equal(practicePreferenceEvidence([finish('c','comfortable',true,false)],options).items[0].preferRepeat,false)
 assert.equal(practicePreferenceEvidence([finish('d','comfortable',true,null)],options).items[0].preferRepeat,true)
})
