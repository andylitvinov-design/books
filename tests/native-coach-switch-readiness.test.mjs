import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readNativeVoiceAfterRelayClose} from '../lib/coaching/native-voice-window.mjs'
const busy={available:true,voiceWindow:{busy:true,retryAfterSeconds:227}}
const free={available:true,voiceWindow:{busy:false,retryAfterSeconds:0}}
test('changing coach after lost relay acknowledgment reads actual closure once more',async()=>{
 let reads=0
 const result=await readNativeVoiceAfterRelayClose(async()=>++reads===1?busy:free,Promise.resolve(false),new AbortController().signal,1)
 assert.equal(result,free)
 assert.equal(reads,2)
})
test('ambiguous relay close retains a real reservation and direct starts do not get a fabricated release',async()=>{
 for(const [close,count] of [[Promise.resolve(false),2],[Promise.resolve(true),2],[null,1]]){
  let reads=0
  const result=await readNativeVoiceAfterRelayClose(async()=>{reads++;return busy},close,new AbortController().signal,1)
  assert.equal(result,busy)
  assert.equal(reads,count)
 }
})
test('abort from unmounted coach prevents a follow-up readiness call',async()=>{
 for(const receipt of [false,true]){
  let reads=0
  const ctrl=new AbortController()
  const result=readNativeVoiceAfterRelayClose(async()=>{reads++;return busy},Promise.resolve(receipt),ctrl.signal,5000)
  setTimeout(()=>ctrl.abort(),10)
  assert.equal(await result,busy)
  assert.equal(reads,1)
 }
})
test('a known-complete previous runtime stops; unfinished previous conversations retain an explicit end option',()=>{
 const src=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(src,/function offerPrevious\(r\)\{\s*if\(!canEndPreviousNativeWindow\(r,nativeWindow,accountId\)\)return\s*if\(r\.earlyCompleted\|\|r\.completionGate\?\.confirmed\(\)\)\{r\.stop\(\);return\}\s*switchRef\.current=r/)
 assert.equal((src.match(/readNativeVoiceAfterRelayClose\(\(\)=>readNativeVoiceReadiness/g)||[]).length,2)
})

test('confirmed release with one stale busy read rechecks rather than presenting a long reservation',async()=>{
 let reads=0
 const result=await readNativeVoiceAfterRelayClose(async()=>++reads===1?busy:free,Promise.resolve(true),new AbortController().signal,1)
 assert.equal(result,free);assert.equal(reads,2)
 reads=0;assert.equal(await readNativeVoiceAfterRelayClose(async()=>{reads++;return free},Promise.resolve(true),new AbortController().signal,1),free);assert.equal(reads,1)
})

test('completed call actions and explicit review take precedence over next-window availability',()=>{
 const src=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const a=src.indexOf(' const firstScreenHint='),b=src.indexOf(' const recoveryPresentation=',a)
 assert.ok(a>=0&&b>a)
 function hint(overrides={}){
  const scope={deferredSessionSwitchRef:{current:null},reviewPrompt:'',switchOpen:false,ongoing:false,unavailable:false,checkingWindow:false,waitSeconds:420,notice:'',safeError:()=> 'busy',t:{},sessionSwitchRetry:null,choice:null,phase:'ended',endActionsOpen:true,...overrides}
  return new Function(...Object.keys(scope),src.slice(a,b)+';return firstScreenHint')(...Object.values(scope))
 }
 assert.equal(hint(),null);assert.equal(hint({checkingWindow:true}),null)
 assert.equal(hint({endActionsOpen:false}),'window');assert.equal(hint({phase:'idle',endActionsOpen:false}),'window')
 assert.equal(hint({reviewPrompt:'Review'}),'review');assert.equal(hint({sessionSwitchRetry:{href:'/next'},endActionsOpen:false}),'retry')
 assert.equal(hint({switchOpen:true}),'switch');assert.equal(hint({ongoing:true,phase:'listening',choice:{id:'choice'}}),'choice')
})
