import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=f=>readFileSync(new URL('../components/'+f+'.jsx',import.meta.url),'utf8')
const gate=read('my-coach-greeting-gate'),guide=read('my-coach-smart-guide')
test('one disclosed trusted Chat tap mounts and starts Smart Start without a second Play',()=>{
 const entry=gate.slice(gate.indexOf(' function openSmartStart('),gate.indexOf(' function dismissSmartStart('))
 for(const [trusted,allowed,visible] of [[true,true,true],[true,true,false],[true,false,true],[false,true,true]]){
  const actions=[],notice={},visit={current:null}
  const scope={smartStartAllowed:true,entryPending:false,entryRecoveryVisible:false,gate:{busy:false},chosen:{current:false},switching:{current:false},
   nativeOwnerPending:false,accessError:false,shortGreetingReveal:{current:null},clearTimeout:()=>{},audioRun:{current:0},detachAudio:{current:()=>{}},player:{current:null},
   smartStartKey:'scope',smartStartVisit:visit,setAudioActive:()=>{},setPhase:()=>{},smartStartVoiceAllowed:allowed,
   document:{getElementById:id=>id==='hh-profile-smart-start-voice'?notice:null},
   standardVoiceNoticeVisible:node=>node===notice&&visible,
   flushSync:fn=>{actions.push('flush');fn()},smartStartRef:{current:{start:value=>{actions.push(['voice',value]);return true}}},
   setSmartStartScope:v=>actions.push(['open',v.key])}
  Function(...Object.keys(scope),entry+'\nopenSmartStart('+String(trusted)+')')(...Object.values(scope))
  assert.deepEqual(actions,!trusted?[]:allowed&&visible?['flush',['open','scope'],['voice',true]]:[['open','scope']])
 }
 assert.match(gate,/ref=\{smartStartRef\}/)
 assert.match(gate,/id="hh-profile-smart-start-voice"/)
})
test('no proactive hints during idle, loading, or before a relevant recommendation',()=>{
 const body=guide.slice(guide.indexOf(' const visibleQuick='),guide.indexOf(' const destinationOffered='))
 const run=(chat,row,message='',hidden=false,previewRow=null,speaking=false,activeContext=null)=>{
  const scope={chat,row,message,hidden,previewRow,speaking,activeContext,quick:['relax','new-year']}
  return Function(...Object.keys(scope),body+'\nreturn {visibleQuick,showSuggestions}')(...Object.values(scope))
 }
 for(const speaking of [false,true])for(const activeContext of [null,{id:'relax'}])
  assert.deepEqual(run(false,null,'',false,null,speaking,activeContext),{visibleQuick:[],showSuggestions:false})
 assert.deepEqual(run(true,null),{visibleQuick:['relax','new-year'],showSuggestions:true})
 assert.deepEqual(run(false,{id:'relax'}),{visibleQuick:['relax','new-year'],showSuggestions:true})
 assert.equal(run(false,{id:'relax'},'',true).showSuggestions,false)
})
