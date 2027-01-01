import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {validTensionRating} from '../lib/coaching/relax-tension-rating.mjs'
const source=readFileSync(new URL('../components/express-relax-tension.jsx',import.meta.url),'utf8')
const start=source.indexOf(' const voiceScope=assessment?'),end=source.indexOf(' const voiceScopeRef=useRef',start)
assert.ok(start>=0&&end>start)
const render=new Function('accountId','snapshot','spec','assessment','voiceDraft','validTensionRating',source.slice(start,end)+';return {voiceScope,scopedVoiceDraft}')
const spec={releaseId:'fixture-release',coachId:'mira',locale:'ru'},snapshot={id:'fixture-session'},base={scope:{attemptId:'attempt-1',revision:1},sequence:5,when:'before',target:'focus:chair',topic:'general',skipOnly:false}
const view=(assessment,draft,patch={})=>render(patch.accountId??'owner-fixture',patch.snapshot??snapshot,patch.spec??spec,assessment,draft,validTensionRating)
test('recognized private number is confirmable only in its exact offer, even before effect cleanup',()=>{
 const scope=view(base,null).voiceScope
 for(const value of [0,7,10])assert.equal(view(base,{scope,value}).scopedVoiceDraft,value)
 for(const changed of [
  {...base,scope:{...base.scope,attemptId:'attempt-2'}},
  {...base,scope:{...base.scope,revision:2}},
  {...base,sequence:6},{...base,when:'after'},{...base,target:'focus:breath'},
  {...base,topic:'body'},{...base,skipOnly:true},null
 ])assert.equal(view(changed,{scope,value:7}).scopedVoiceDraft,null)
 for(const patch of [{accountId:'other-owner'},{snapshot:{id:'another-session'}},{spec:{...spec,coachId:'max'}},{spec:{...spec,locale:'en'}},{spec:{...spec,releaseId:'other-release'}}])assert.equal(view(base,{scope,value:7},patch).scopedVoiceDraft,null)
 for(const value of [-1,11,'7',undefined])assert.equal(view(base,{scope,value}).scopedVoiceDraft,null)
})
test('the private input effect retires stale local state and exact-scope checks gate recognition and confirmation',()=>{
 assert.match(source,/setVoiceDraft\(null\);setVoiceState\('idle'\)\s*setHasLocalVoice/)
 assert.match(source,/\[liveCompact,voiceScope\]/)
 assert.match(source,/const current=\(\)=>voiceGeneration\.current===generation&&voiceScopeRef\.current===voiceScope/)
 assert.match(source,/onDraft:value=>\{if\(current\(\)\)setVoiceDraft\(\{scope:voiceScope,value\}\)\}/)
 assert.match(source,/scopedVoiceDraft!==null&&voiceState==='confirm'&&<button/)
 assert.match(source,/if\(voiceScopeRef\.current===voiceScope\)submit\(when,scopedVoiceDraft\)/)
 assert.doesNotMatch(source,/submit\(when,voiceDraft\)/)
})
test('a new offer fences a late callback before React effect cleanup and the actual effect clears the old draft',()=>{
 const scope=view(base,null).voiceScope,next={...base,scope:{...base.scope,attemptId:'replacement'}},replacement=view(next,null).voiceScope
 const predicate=source.match(/const current=\(\)=>([^\n]+)/)?.[1]
 assert.ok(predicate)
 const current=new Function('voiceGeneration','generation','voiceScopeRef','voiceScope','localVoiceReadyRef','isAssessmentCurrent','return '+predicate)
 const generation={current:4},scopeRef={current:scope}
 assert.equal(current(generation,4,scopeRef,scope,{current:true},()=>true),true)
 scopeRef.current=replacement
 assert.equal(current(generation,4,scopeRef,scope,{current:true},()=>true),false)
 const a=source.indexOf(" useEffect(()=>{\n  setVoiceDraft(null);setVoiceState('idle')")
 const b=source.indexOf('\n const id=snapshot?.id',a);assert.ok(a>=0&&b>a)
 let cleanup,oldDraft={scope,value:7},state='confirm',resets=0
 const effect=new Function('useEffect','setHasLocalVoice','liveCompact','localTensionRecognition','window','voiceGeneration','voiceAbort','voiceCleanup','voiceScope','setVoiceDraft','setVoiceState',source.slice(a,b))
 effect(f=>{cleanup=f()},()=>{},true,()=>true,{},generation,{current:{abort:()=>resets++}},{current:()=>resets++},replacement,v=>oldDraft=v,v=>state=v)
 assert.equal(oldDraft,null);assert.equal(state,'idle');cleanup()
 assert.equal(generation.current,5);assert.equal(resets,2)
})
