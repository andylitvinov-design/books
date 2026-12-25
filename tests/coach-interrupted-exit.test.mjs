import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const host=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
const modal=readFileSync(new URL('../components/my-coach-early-exit.jsx',import.meta.url),'utf8')
const start=host.indexOf(' async function chooseEndAction(action,targetHref=null)')
const end=host.indexOf(' // Stop publishes the final snapshot',start)
assert.ok(start>=0&&end>start)
const actual=host.slice(start,end)
function fixture({phase='error',activeWindow=null,reviewBlocked=false,saveOK=true,rawBlocked=false,relayClosing=null,busy=false}={}){
 const calls=[],currentView={relayClosing},active={current:activeWindow},viewRef={current:currentView}
 const scope={phase,active,viewRef,endBusyRef:{current:busy},pendingCoachSwitchRef:{current:false},nativeWindow:activeWindow,
 locale:'ru',mini:false,spec:{courseSessionId:'module_tarot_session_v1'},personaId:'dion',accountId:'synthetic-account',sampleProtocol:{id:'synthetic-protocol'},nextLessonCoachId:null,
 setReviewPrompt:()=>{},setEndActionsOpen:()=>{},setProtocolOpen:()=>{},showNativeChat:()=>{},setSessionSwitchRetry:()=>{},
 reviewBeforeLeave:()=>{calls.push('review');return reviewBlocked},cancelSessionTypeSwitch:()=>{},deferredSessionSwitchRef:{current:null},
 setEndSaving:value=>calls.push(['saving',value]),setEndError:value=>calls.push(['error',value]),
 flushNativeReviewedScope:async()=>{calls.push('reviewed-save');return saveOK},
 pendingDraftWriters:new Set(),flushPendingDraftWriter:()=>{throw Error('unexpected writer')},
 recoverNativeDraftOutbox:async()=>{calls.push('raw-save');return {blocked:rawBlocked?['pending']:[]}},appFetch:()=>{throw Error('unexpected direct request')},
 window:{location:{assign:href=>calls.push(['navigate',href])}},
 stop:()=>{throw Error('must not stop/finalize again')},expressRelaxPracticeCourseHref:()=>null,
 coachSessionHref:()=>null,expressRelaxCompletionTarget:()=>null}
 const choose=Function(...Object.keys(scope),actual+'\nreturn chooseEndAction;')(...Object.values(scope))
 return {calls,choose,active}
}
const nav=calls=>calls.filter(x=>Array.isArray(x)&&x[0]==='navigate')
test('interrupted modal exposes honest exit and switch, not successful completion',()=>{
 assert.match(modal,/nativeInterrupted&&<><button[^>]*onClick=\{\(\)=>onChoice\('switch'\)\} data-native-interrupted-switch/)
 assert.match(modal,/onClick=\{\(\)=>onChoice\('exit'\)\} data-native-interrupted-exit/)
 assert.match(modal,/data-completion=\{canContinue\?undefined:"true"\}/)
 assert.match(modal,/nativePaused&&<button[^>]*onClick=\{onFinish\} data-native-finish-paused/)
})
test('interrupted user can leave or choose coach after existing verified-save path',async()=>{
 for(const [action,href] of [['switch','/ru/my-coach'],['exit','/ru']]){
  const f=fixture();await f.choose(action)
  assert.deepEqual(nav(f.calls),[['navigate',href]])
  assert.ok(f.calls.includes('reviewed-save'));assert.ok(f.calls.includes('raw-save'))
 }
})
test('active window, unsupported action, and busy state never leave interrupted route',async()=>{
 for(const [action,options] of [['switch',{activeWindow:{}}],['results',{}],['next-lesson',{}],['exit',{busy:true}]]){
  const f=fixture(options);await f.choose(action);assert.deepEqual(f.calls,[])
 }
})
test('review check, save failure and raw outbox block navigation',async()=>{
 for(const options of [{reviewBlocked:true},{saveOK:false},{rawBlocked:true}]){
  const f=fixture(options);await f.choose('exit');assert.deepEqual(nav(f.calls),[])
 }
})
test('existing close handshake remains a fence; no new connection is requested',async()=>{
 let resolve;const relayClosing=new Promise(r=>{resolve=r});const f=fixture({relayClosing})
 const task=f.choose('switch');await new Promise(r=>setImmediate(r));assert.deepEqual(nav(f.calls),[])
 resolve(false);await task;assert.deepEqual(nav(f.calls),[['navigate','/ru/my-coach']])
 // Failed provider settlement does not grant new admission: this is navigation only.
 assert.match(host,/nativeVoiceWaitSeconds\(waitRef\.current,performance\.now\(\)\)>0\)\)return/)
})
test('normal completed exit continues to use the same reviewed navigation',async()=>{
 const f=fixture({phase:'ended'});await f.choose('exit');assert.deepEqual(nav(f.calls),[['navigate','/ru']])
})
