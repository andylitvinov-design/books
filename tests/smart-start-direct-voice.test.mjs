import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {prepareSmartStartPlayback} from '../lib/coaching/smart-start-playback-grant.mjs'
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
function harness({live=true,allow=true}={}){
 const calls=[],review={current:null}
 const playback={release:()=>calls.push('release')}
 const context={voice:true,directVoice:c=>c.id==='express-relax',closing:false,closure:{current:null},
    speech:{current:{hasLiveSession:()=>live,finishAcquaintance:()=>{calls.push('close');return true}}},deadlineAt:1000,
    onPick:c=>calls.push('review '+c.id),onStartChoice:(row,event,hand)=>{calls.push(['start',row.id,event?.isTrusted??false,hand===playback]);return allow},
    review,prepareSmartStartPlayback:ev=>ev.isTrusted?playback:null,window:{AudioContext:Audio},setProblem:p=>calls.push(p),
    w:{failed:'failed',unverified:'unverified'},alive:{current:true},admission:{current:true},setClosing(){},setSpeaking(){},
    setConsent(){},setDeadlineAt(){},onVoicePhase(){},setSuggestion(){}}
 const choiceFn=part(source,' function reviewChoice(',' const describes=')
 const closeFn=part(source,'  onClose:receipt=>{','\n }\n // A recommendation')
 assert.ok(closeFn.includes('terminalVerified'))
 const f=runInNewContext(choiceFn+'\nconst handlers={'+closeFn+'};({reviewChoice,close:handlers.onClose})',context)
 return {...f,calls}
}
const express={id:'express-relax'}, click={nativeEvent:physical}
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
 second.reviewChoice({id:'other'},click)
 assert.deepEqual(second.calls,['review express-relax','review other'])
})
