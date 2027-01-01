import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {prepareSmartStartPlayback} from '../lib/coaching/smart-start-playback-grant.mjs'
import {makeSmartStartReview,confirmSmartStartReview,resolveSmartStartReview} from '../lib/coaching/smart-start-local-review.mjs'
class Audio {
 static instances=0
 state='running'
 constructor(){Audio.instances++}
 resume(){return Promise.resolve()}
 close(){this.state='closed';return Promise.resolve()}
}
const physical={isTrusted:true}
test('can only prime on a real gesture, without obtaining any microphone',()=>{
 const before=Audio.instances
 assert.equal(prepareSmartStartPlayback({isTrusted:false},{Audio}),null)
 assert.equal(Audio.instances,before)
 const grant=prepareSmartStartPlayback(physical,{Audio})
 const result=grant.take()
 assert.ok(result.context instanceof Audio)
 assert.equal(grant.take(),null)
 grant.release()
 assert.equal(result.context.state,'running','ownership was transferred to destination')
})
test('release and expiry close unused playback without returning a reusable grant',()=>{
 let t=4000
 const first=prepareSmartStartPlayback(physical,{Audio,now:()=>t})
 t+=15000
 assert.equal(first.take(),null)
 const second=prepareSmartStartPlayback(physical,{Audio,now:()=>t})
 second.release()
 assert.equal(second.take(),null)
})
const source=readFileSync(new URL('../components/my-coach-smart-guide.jsx',import.meta.url),'utf8')
const part=(s,start,end)=>s.slice(s.indexOf(start),s.indexOf(end,s.indexOf(start)))
const express={id:'express-relax',sessionId:'anti_stress_mini',href:'/en/express',credits:0}, other={id:'other',href:'/en/other',credits:0}, click={nativeEvent:physical}
function harness({live=true,allow=true}={}){
 const calls=[],review={current:null}
 const playback={release:()=>calls.push('release')}
 const optionsRef={current:[express,other]},reviewScopeRef={current:'fixture-scope'}
 const context={voice:true,directVoice:c=>c.id==='express-relax',closing:false,closure:{current:null},optionsRef,reviewScopeRef,resolveSmartStartReview,
    speech:{current:{hasLiveSession:()=>live,finishAcquaintance:()=>{calls.push('close');return true}}},deadlineAt:1000,
    onPick:c=>calls.push('review '+c.id),onStartChoice:(row,event,hand)=>{calls.push(['start',row.id,event?.isTrusted??false,hand===playback]);return allow},
    review,prepareSmartStartPlayback:ev=>ev.isTrusted?playback:null,window:{AudioContext:Audio},setProblem:p=>calls.push(p),
    w:{failed:'failed',unverified:'unverified'},alive:{current:true},admission:{current:true},setClosing(){},setSpeaking(){},
    setConsent(){},setDeadlineAt(){},onVoicePhase(){},setSuggestion(){},clearPreview(){},liveChoiceKey:{current:null},phaseRef:{current:'listening'}}
 const choiceFn=part(source,' function reviewChoice(',' const describes=')
 const closeFn=part(source,'  onClose:receipt=>{','\n }\n // A recommendation')
 assert.ok(closeFn.includes('terminalVerified'))
 const f=runInNewContext(choiceFn+'\nconst handlers={'+closeFn+'};({reviewChoice,close:handlers.onClose})',context)
 return {...f,calls,optionsRef,reviewScopeRef}
}
test('a disclosed Express tap closes Smart Start before starting the new call',()=>{
 const h=harness();h.reviewChoice(express,click)
 assert.deepEqual(h.calls,['close'])
 h.close({terminalVerified:true})
 assert.deepEqual(h.calls,['close',['start','express-relax',false,true],'release'])
})
test('unverified prior close releases playback without starting a second call',()=>{
 const h=harness();h.reviewChoice(express,click);h.close({terminalVerified:false})
 assert.deepEqual(h.calls,['close','release','unverified'])
})
test('idle guide starts Express on same tap but model-only suggestions or other formats do not launch',()=>{
 const first=harness({live:false});first.reviewChoice(express,click)
 assert.deepEqual(first.calls,[['start','express-relax',true,false]])
 const second=harness({live:false});second.reviewChoice(express)
 second.reviewChoice(other,click)
 assert.deepEqual(second.calls,['review other'])
})

test('local preview preserves exact canonical choice and rejects stale or untrusted confirmation',()=>{
 const row={id:'goal',sessionId:'goal1',href:'/ru/goal',credits:0,title:'Goal'}
 const opts=[row]
 const state={trusted:true,phase:'listening',deadlineAt:2000,revision:3,scope:'attempt1',now:1000}
 const snapshot=makeSmartStartReview(opts,row,state)
 assert.ok(snapshot)
 assert.equal(confirmSmartStartReview(opts,snapshot,snapshot,state),row)
 for(const invalid of [{trusted:false},{phase:'paused'},{phase:'reconnecting'},{deadlineAt:2010},{revision:4},{now:2000},{scope:'another'},{blocked:true}]){
  assert.equal(confirmSmartStartReview(opts,snapshot,snapshot,{...state,...invalid}),null)
 }
 assert.equal(confirmSmartStartReview(opts,snapshot,{...snapshot},state),null)
 assert.equal(confirmSmartStartReview([{...row,credits:1}],snapshot,snapshot,state),null)
 assert.equal(makeSmartStartReview([row,row],row,state),null)
 assert.equal(resolveSmartStartReview(opts,{...row,href:'/ru/other'}),null)
})
test('actual preview action never ends the live session; explicit confirmed choice does once',()=>{
 const row={id:'goal',sessionId:'goal1',href:'/ru/goal',credits:0,title:'Goal'}
 const actions=[],previewRef={current:null},previewRevision={current:1},phaseRef={current:'listening'}
 const context={voice:true,directVoice:()=>false,speech:{current:{hasLiveSession:()=>true}},options:[row],deadlineAt:2000,previewScope:'attempt1',
  closing:false,review:{current:null},closure:{current:null},consent:true,previewRef,previewRevision,phaseRef,localPreview:null,
  makeSmartStartReview,confirmSmartStartReview,Date:{now:()=>1000},
  reviewChoice:choice=>actions.push(choice.id),
  setLocalPreview:snapshot=>{context.localPreview=snapshot},
  clearPreview:()=>{previewRevision.current++;previewRef.current=null;context.localPreview=null}}
 const f=runInNewContext(part(source,' function previewChoice(',' const describes=')+'\n({previewChoice,confirmPreview})',context)
 f.previewChoice(row,{nativeEvent:{isTrusted:false}});assert.equal(context.localPreview,null)
 f.previewChoice(row,click);assert.ok(context.localPreview);assert.deepEqual(actions,[])
 const stale=context.localPreview;previewRevision.current++
 f.confirmPreview(click);assert.deepEqual(actions,[])
 f.previewChoice(row,click);assert.notEqual(context.localPreview,stale)
 f.confirmPreview(click);f.confirmPreview(click);assert.deepEqual(actions,['goal'])
 assert.match(source,/onSelect:reviewChoice/)
 assert.match(source,/onClick=\{event=>previewChoice\(row,event\)\}/)
})

test('untrusted review gesture cannot close or navigate the live call',()=>{
 const h=harness();h.reviewChoice(express,{nativeEvent:{isTrusted:false}});h.reviewChoice(other);assert.deepEqual(h.calls,[])
})
test('foreign or stale option cannot close live Smart Start',()=>{
 for(const choice of [{...express,href:'/other'},{id:'missing',href:'/unknown',credits:0}]){const h=harness();h.reviewChoice(choice,click);assert.deepEqual(h.calls,[])}
 const h=harness();h.optionsRef.current=[{...express,credits:1}];h.reviewChoice(express,click);assert.deepEqual(h.calls,[])
})
test('scope or option changes during verified close cannot launch stale destination',()=>{
 for(const mutate of [h=>{h.reviewScopeRef.current='different-scope'},h=>{h.optionsRef.current=[]},h=>{h.optionsRef.current=[{...express,credits:1}] }]){const h=harness();h.reviewChoice(express,click);mutate(h);h.close({terminalVerified:true});assert.deepEqual(h.calls,['close','failed','release'])}
})
