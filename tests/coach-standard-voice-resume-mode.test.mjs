import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
function slice(start,end){
 const a=source.indexOf(start), b=source.indexOf(end,a+start.length)
 assert.ok(a>=0&&b>a,'Expected the real session code')
 return source.slice(a,b)
}
const modeExpr=slice('      const standardVoice=','      setRestoredStandardVoice(')
const admission=slice('  const standardModuleVoiceAdmitted=','  const liveVoiceReady=')
const resume=slice('  function beginRestoredConversation(){','  // Fresh Clarity drafts')
const play=slice('  function startSessionFromPortrait(){','  const acquaintanceUnavailable=')
const standardId='module_fixture_v1'
function fixture(more={}){
 return {result:{standardVoiceResume:true},standardScenarioTopic:id=>id===standardId,
   recovered:{courseSessionId:standardId},writtenChatEntry:false,isClarity:false,thematic:null,
   structured:null,geminiCapabilities:{standard_module_live:false},...more}
}
test('standard draft stays in voice mode while voice capabilities are still loading',()=>{
 for(const personaId of ['mira','dion','carmen','cleopatra','diana'])
  assert.equal(runInNewContext(modeExpr+';standardVoice',fixture({personaId})),true,personaId)
})
test('a server receipt is required, and ordinary, structured and written drafts are not converted',()=>{
 for(const change of [{result:{}},{result:{standardVoiceResume:false}},{writtenChatEntry:true},
  {isClarity:true},{structured:{}},{thematic:{}},{recovered:{courseSessionId:'unregistered'}},
  {recovered:{courseSessionId:standardId,privateProfileV3Requested:true}}])
  assert.equal(runInNewContext(modeExpr+';standardVoice',fixture(change)),false)
})
test('retaining voice intention grants no provider access with missing capabilities or unapproved voice',()=>{
 const scope={standardModule:true,restoredDraft:true,restoredStandardVoice:true,privateResumeVoice:true,
  protocolOwnerReady:true,freshPrivateProfile:false,courseGate:false,sessionContract:{template:{sessionId:standardId}},
  selectedCourseId:standardId,conversationLang:'ru',personaId:'fixture'}
 for(const [caps,voice,expected] of [[false,'Valid',false],[true,null,false],[true,'Valid',true]]){
  const result=runInNewContext(admission+';standardModuleVoiceAdmitted',{...scope,geminiCapabilities:{standard_module_live:caps},lockedCoachSessionVoice:()=>voice})
  assert.equal(result,expected)
 }
})
test('continuing an admitted voice draft does not open a text composer or contact the provider',()=>{
 const seen=[]
 const context={resumePending:true,protocolOwnerRef:{current:'owner'},restoredDraft:true,
  clarityTimeLimit:{current:false},logicalTime:null,restoredRelay:false,restoredStandardVoice:true,
  setResumePending:x=>seen.push(['resume',x]),setPaused:x=>seen.push(['paused',x]),
  toggleComposer:()=>seen.push(['composer'])}
 const run=runInNewContext(resume+';beginRestoredConversation',context)
 run();assert.deepEqual(seen,[['resume',false],['paused',false]])
 context.restoredStandardVoice=false;seen.length=0
 run();assert.deepEqual(seen,[['resume',false],['paused',false],['composer']])
})
test('Play retries an unavailable voice choice without opening text',()=>{
 const seen=[]
 const context={pilotView:null,acquaintanceEntry:null,greetingIdentity:{status:'ready'},
  courseUnavailable:false,gateConflict:false,nameCorrectionRef:{current:null},
  standardModule:true,liveVoiceSelected:true,liveVoiceReady:false,
  privateTextOnly:true,privateResumeVoice:false,courseGateRequired:false,
  toggleComposer:()=>seen.push('composer'),setEngineAttempt:fn=>seen.push(fn(1)),
  speechRef:{current:{startSession:()=>seen.push('voice')}}}
 runInNewContext(play+';startSessionFromPortrait()',context)
 assert.deepEqual(seen,[2])
 assert.match(source,/standardModuleVoiceUnavailable&&liveVoiceSelected\?<button[^]*?data-coach-standard-live-retry/)
})

test('unavailable selected live sessions show a voice status, not a text-chat label',()=>{
 assert.match(source,/moduleVoiceNotice=liveVoiceSelected\?\(standardVoiceDenial\|\|/)
 assert.match(source,/{preparingModule\?moduleWait:liveVoiceReady\?moduleIdle:liveVoiceSelected\?standardEntryVoiceUnavailable:moduleText}/)
})
