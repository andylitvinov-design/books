import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
const guard=source.slice(source.indexOf(' const portraitRecovery='),source.indexOf(' const retryPortraitVoice='))
const handler=source.slice(source.indexOf(' function selectModule('),source.indexOf(' function startQuickFormat('))
function tap(id,overrides={}){
 const calls=[]
 const inputs={accountId:'verified',accountSaving:true,portraitModule:{id},quickVoiceModule:{id},disclosedModuleId:id,
   entryPending:false,gate:{},entryRecoveryVisible:false,goalTopic:null,clarityDay:null,courseRunId:null,businessRunId:null,
   initialBusinessCourseId:null,nativeOwnerPending:false,accessError:false,resumeBusy:false,resumeError:true,resumeLookupReady:false,
   standardScenarioTopic:value=>value===id,standardVoiceNoticeVisible:()=>true,document:{getElementById:()=>({scrollIntoView(){}})},
   setPrimaryNotice:()=>{},chooseSession:(...args)=>calls.push(args),onReloadSessions:()=>calls.push('reload'),
   nativePracticeAccess:true,onRetryStandardVoice:()=>calls.push('provider'),trusted:true,lang:'en',...overrides}
 Function(...Object.keys(inputs),guard+handler+';selectModule(quickVoiceModule,trusted)')(...Object.values(inputs))
 return calls
}
for(const id of ['module_tarot_session_v1','module_new_year_dream_live_v1']){
 test(id+' routes a failed archive lookup to scoped voice recovery',()=>{
   assert.deepEqual(tap(id),[[id,{autoEnterModule:true,startVoice:true},{kind:'new'}]])
   assert.deepEqual(tap(id,{resumeError:false,resumeLookupReady:true}),[[id,{autoEnterModule:true,startVoice:true},undefined]])
   for(const stop of [{trusted:false},{resumeBusy:true},{courseRunId:'bound'},{standardVoiceNoticeVisible:()=>false},{accountId:null}]){
     assert.deepEqual(tap(id,stop),[])
   }
   assert.deepEqual(tap(id,{disclosedModuleId:null}),['reload'])
 })
}
