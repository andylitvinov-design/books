import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const host=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
const panel=readFileSync(new URL('../components/native-rehearsal-protocol.jsx',import.meta.url),'utf8')
const source=readFileSync(new URL('../lib/coaching/native-rehearsal-reviewed-save.mjs',import.meta.url),'utf8')
const reviewCode=source.slice(source.indexOf('const sameProtocolAnswer='),source.indexOf('// A separate, explicit, per-attempt UI opt-in')).replace('export function','function')
const gateCode=source.slice(source.indexOf('export function nativeProtocolNavigationBlock('),source.indexOf('const nativeSaveRetryDelays=')).replace('export function','function')
const {nativeProtocolReviewState,nativeProtocolNavigationBlock}=Function(reviewCode+gateCode+'\nreturn {nativeProtocolReviewState,nativeProtocolNavigationBlock}')()
const chooseCode=host.slice(host.indexOf(' async function chooseEndAction(action,targetHref=null)'),host.indexOf(' // Stop publishes the final snapshot'))
const reviewHostCode=host.slice(host.indexOf(' function cancelSessionTypeSwitch()'),host.indexOf(' function backFromNative()'))
const deferredCode=host.slice(host.indexOf(' // Status is owned by the review panel'),host.indexOf(' useImperativeHandle(ref,()=>({start:'))
function fixture({reviewedOK=true,rawOK=true,relayClosing=null,phase='ended'}={}){
 const calls=[],view={relayClosing},accountId='account-1',row={fieldId:'exercise',label:'Exercise',status:'candidate',value:'Neutral choice'}
 const snapshot={id:'session-1',rows:[row]},active={current:null},viewRef={current:view}
 let state=null
 const status=(reviewed=[],saved=[],excluded=[])=>({...nativeProtocolReviewState(snapshot,{state:'idle',reviewed,saved,excluded}),accountId})
 let effect
 const scope={active,viewRef,phase,ongoing:false,reviewRevision:0,reviewPrompt:'',accountId,sampleProtocol:snapshot,locale:'en',ru:false,mini:false,spec:{courseSessionId:'express-relax'},personaId:'carmen',nextLessonCoachId:null,endBusyRef:{current:false},deferredSessionSwitchRef:{current:null},pendingCoachSwitchRef:{current:false},
  protocolReviewRef:{current:{getState:()=>state}},
  nativeProtocolNavigationBlock,setEndActionsOpen:()=>{},setProtocolOpen:()=>{},setSessionSwitchRetry:()=>{},setReviewPrompt:value=>calls.push(['prompt',value]),
  showNativeChat:value=>calls.push(['review-open',value]),setChatOpen:value=>calls.push(['review-closed',value]),
  setEndSaving:value=>calls.push(['saving',value]),setEndError:value=>calls.push(['error',value]),
  flushNativeReviewedScope:async()=>{calls.push('reviewed-flush');return reviewedOK},
  pendingDraftWriters:new Set(),flushPendingDraftWriter:()=>{throw Error('unexpected writer')},
  recoverNativeDraftOutbox:async()=>{calls.push('raw-flush');return {blocked:rawOK?[]:['blocked']}},
  appFetch:()=>{throw Error('unexpected fetch')},window:{location:{assign:href=>calls.push(['navigate',href])}},coachSessionHref:()=>null,expressRelaxPracticeCourseHref:()=>null,expressRelaxCompletionTarget:()=>null,
  useEffect:callback=>{effect=callback}}
 const functions=Function(...Object.keys(scope),reviewHostCode+chooseCode+deferredCode+'\nreturn {chooseEndAction,cancelSessionTypeSwitch}')(...Object.values(scope))
 return {calls,scope,row,status,assignState:value=>{state=value},effect:()=>effect(),...functions}
}
const selected='/en/coaching/sessions?coach=carmen&goalCourse=module_tarot_session_v1'
const navigation=f=>f.calls.filter(x=>Array.isArray(x)&&x[0]==='navigate')
const settled=()=>new Promise(resolve=>setImmediate(resolve))
test('ended Carmen -> Tarot opens the previously unmounted review and retains the exact destination',async()=>{
 const f=fixture()
 await f.chooseEndAction('session-type',selected)
 assert.ok(f.calls.some(x=>x[0]==='review-open'&&x[1]===true))
 assert.equal(f.scope.deferredSessionSwitchRef.current.href,selected)
 assert.deepEqual(navigation(f),[])
 f.assignState(f.status())
 f.effect();await settled()
 assert.deepEqual(navigation(f),[])
 // One explicit confirm wakes navigation, without re-selecting Tarot.
 f.assignState(f.status([f.row]))
 f.effect();await settled()
 assert.deepEqual(navigation(f),[['navigate',selected]])
 assert.ok(f.calls.includes('reviewed-flush')&&f.calls.includes('raw-flush'))
 f.effect();await settled();assert.equal(navigation(f).length,1)
})
test('explicit skip also permits switch; no synthetic confirmation or deletion',async()=>{
 const f=fixture()
 await f.chooseEndAction('session-type',selected)
 f.assignState(f.status([],[],[f.row]))
 f.effect();await settled()
 assert.deepEqual(navigation(f),[['navigate',selected]])
})
test('durable save/raw failure cannot navigate and explicit retry can use the same target',async()=>{
 for(const opts of [{reviewedOK:false},{rawOK:false}]){
  const f=fixture(opts);await f.chooseEndAction('session-type',selected)
  f.assignState(f.status([f.row]));f.effect();await settled()
  assert.deepEqual(navigation(f),[]);assert.ok(f.calls.some(x=>x[0]==='error'&&x[1]===true))
 }
 assert.match(host,/data-native-session-switch-review[\s\S]*?endError&&!endSaving&&<button[^\n]*requestSessionTypeSwitch\(sessionSwitchRetry\)/)
})
test('cancel or changed session identity prevents unintended navigation',async()=>{
 for(const cancel of ['cancel','other-view']){
  const f=fixture();await f.chooseEndAction('session-type',selected)
  if(cancel==='cancel')f.cancelSessionTypeSwitch()
  else f.scope.viewRef.current={}
  f.assignState(f.status([f.row],[f.row]));f.effect();await settled()
  assert.deepEqual(navigation(f),[])
 }
})
test('already verified answers follow normal durable path and wait for relay handshake',async()=>{
 let complete;const relayClosing=new Promise(resolve=>{complete=resolve})
 const f=fixture({relayClosing});f.assignState(f.status([f.row],[f.row]))
 const switching=f.chooseEndAction('session-type',selected);await settled()
 assert.deepEqual(navigation(f),[])
 complete();await switching;assert.deepEqual(navigation(f),[['navigate',selected]])
})
test('review child notifies the parent only after committed controller state changes',()=>{
 assert.match(panel,/useImperativeHandle\(reviewStateRef/)
 assert.match(panel,/useEffect\(\(\)=>\{if\(!running\)onReviewChange\?\.\(\)\},\[snapshot,status,running,onReviewChange\]\)/)
 assert.match(host,/reviewStateRef=\{protocolReviewRef\} onReviewChange=\{notifyReviewChange\}/)
 assert.match(host,/function reviewBeforeLeave\(requireSaved=false,sessionHref=null\)/)
})
