import test from 'node:test'
import assert from 'node:assert/strict'
import {NATIVE_SEMANTIC_NAVIGATION,NATIVE_NAVIGATION_TOOL,nativeNavigationDeclaration,nativeSemanticNavigationEnabled,readNativeNavigationCall,proposeNativeNavigation,completeNativeNavigation,nativeNavigationResponse,nativeSemanticNavigationCue,nativeSemanticNavigationAcknowledgement} from '../lib/coaching/native-semantic-navigation.mjs'
import {geminiOwnerPracticeSetup} from '../lib/coaching/gemini-live-transport.mjs'

const socket={}
const ctx={pending:true,humanSpeech:true,allowContinue:true,ready:true,socket,generation:1}
const call=action=>({functionCalls:[{id:'call-1',name:NATIVE_NAVIGATION_TOOL,args:{action}}]})
const row=text=>({role:'client',text})
test('native model owns meaning; no phrase dictionary is required for the final microphone row',()=>{
 for(const [action,phrase] of [['restart','Я же уже сказал, давай заново.'],['restart','Давайте оставим то, что было, и откроем чистую страницу.'],['continue','Вернёмся туда, на чём оборвался разговор.'],['restart','Forget the earlier attempt; a clean slate would be better.']]){
  const parsed=readNativeNavigationCall(call(action))
  const candidate=proposeNativeNavigation(parsed,ctx)
  assert.equal(completeNativeNavigation(candidate,row(phrase),ctx),action)
  assert.equal(completeNativeNavigation(candidate,row(phrase),{...ctx,humanSpeech:false}),null)
  assert.equal(completeNativeNavigation(candidate,{...row(phrase),rejected:true},ctx),null)
  assert.equal(completeNativeNavigation(candidate,row(phrase),{...ctx,generation:2}),null)
  assert.equal(completeNativeNavigation(candidate,row(phrase),{...ctx,socket:{}}),null)
  assert.equal(completeNativeNavigation(candidate,{role:'coach',text:phrase},ctx),null)
  assert.equal(completeNativeNavigation(candidate,row(''),ctx),null)
 }
})
test('a tool call is neither microphone evidence nor authorization to start a practice',()=>{
 const parsed=readNativeNavigationCall(call('continue'))
 for(const patch of [{pending:false},{humanSpeech:false},{ready:false},{parked:true},{resolving:true},{prior:parsed},{allowContinue:false}])assert.equal(proposeNativeNavigation(parsed,{...ctx,...patch}),null)
 assert.equal(proposeNativeNavigation(parsed,{...ctx,socket:null}),null)
 assert.equal(readNativeNavigationCall(call('practice')),null)
 assert.equal(readNativeNavigationCall({functionCalls:[...call('continue').functionCalls,...call('restart').functionCalls]}),null)
 assert.equal(readNativeNavigationCall({functionCalls:[{id:'1',name:NATIVE_NAVIGATION_TOOL,args:{action:'restart',consent:true}}]}),null)
 assert.equal(nativeNavigationResponse(parsed,true).toolResponse.functionResponses[0].response.result.status,'received_pending_verification')
 assert.equal(nativeNavigationResponse(parsed,false).toolResponse.functionResponses[0].response.result.status,'not_available')
})
test('tool-free handshake stays default; negotiated pilot has just one navigation tool',()=>{
 assert.equal(nativeSemanticNavigationEnabled(undefined),false)
 const args=['gemini-3.1-flash-live-preview','Kore','ru','clarity','clarity_day_1',null,null,'merlin']
 assert.equal(geminiOwnerPracticeSetup(...args).setup.tools,undefined)
 assert.deepEqual(geminiOwnerPracticeSetup(...args,NATIVE_SEMANTIC_NAVIGATION).setup.tools,[{functionDeclarations:[nativeNavigationDeclaration()]}])
 assert.throws(()=>geminiOwnerPracticeSetup(...args,'unknown'))
 const mixed=[...args];mixed[6]='legacy'
 assert.throws(()=>geminiOwnerPracticeSetup(...mixed,NATIVE_SEMANTIC_NAVIGATION))
})
test('the initial cue has no fixed confirmation phrase; the acknowledgement asks no question',()=>{
 const recovery={kind:'resume',entry:{id:'private-id',revision:2},cursor:'f0'}
 const preview={id:'private-id',revision:2,fields:[{id:'a'}],rows:[{fieldId:'a',status:'candidate',value:'PRIVATE'}]}
 const cue=nativeSemanticNavigationCue('ru','merlin',true,false,null,recovery,preview).clientContent.turns[0].parts[0].text
 assert.match(cue,/no prescribed words or repeated confirmation/)
 assert.doesNotMatch(cue,/PRIVATE|private-id|Хотите продолжить/)
 assert.match(nativeSemanticNavigationAcknowledgement('ru','restart').clientContent.turns[0].parts[0].text,/Do not ask a question/)
})
