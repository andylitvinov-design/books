import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
const handler=source.slice(source.indexOf(' function authorizeDirectCoaching(){'),source.indexOf(' // One gesture listener per view:'))
const ref=current=>({current})
function run(overrides){
 const calls=[]
 const scope={directCoaching:true,accountSaving:false,launchIntent:{kind:'session',topic:'module_tarot_session_v1'},modularScenario:{id:'module_tarot_session_v1'},entryPending:false,gate:{busy:false,begin:arg=>calls.push(arg)},chosen:ref(false),switching:ref(false),lang:'ru',...overrides}
 Function(...Object.keys(scope),handler+'\nauthorizeDirectCoaching()')(...Object.values(scope))
 return calls
}
test('guest direct module has a functional exact-topic authorization action instead of a no-op voice retry',()=>{
 for(const id of ['module_tarot_session_v1','module_new_year_dream_live_v1'])for(const lang of ['ru','en']){
  assert.deepEqual(run({lang,modularScenario:{id},launchIntent:{kind:'session',topic:id}}),[{id,locale:lang}])
 }
})
test('existing authorization and restrictions remain intact',()=>{
 assert.deepEqual(run({modularScenario:null,launchIntent:{kind:'authorize',action:'clarity'}}),[{id:'clarity',locale:'ru'}])
 for(const patch of [{accountSaving:true},{entryPending:true},{gate:{busy:true}},{chosen:ref(true)},{switching:ref(true)},{directCoaching:false},{modularScenario:null},{launchIntent:{kind:'session',topic:'unknown'}}])assert.deepEqual(run(patch),[])
})
test('guest direct UI chooses auth action and never treats OAuth as microphone consent',()=>{
 const view=source.slice(source.indexOf('{directCoaching?<section'),source.indexOf('</section>:<div className={styles.cinema}'))
 assert.match(view,/\(launchIntent\.kind==='authorize'\|\|modularScenario&&!accountSaving\)\?<button[^>]*data-coach-direct-coaching-sign-in/)
 assert.match(view,/onClick=\{authorizeDirectCoaching\}/)
 assert.match(view,/if\(modularScenario&&mainEntry\?\.kind==='new'&&!disclosedModuleId\)/)
 assert.match(source,/id===disclosedModuleId&&standardVoiceNoticeVisible/)
})

test('legacy Basic Coaching Google completion opens the exact coach direct entry, not the old portrait route',()=>{
 const begin=source.indexOf("   if(businessRunId||courseRunId||goalTopic||clarityDay||sessionProgram!=='clarity')return",source.indexOf('const gate=useGooglePageAction'))
 const end=source.indexOf('\n }})',begin)
 assert.ok(begin>0&&end>begin)
 const snippet=source.slice(begin,end)
 const run=(overrides={})=>{
  const actions=[]
  const scope={businessRunId:null,courseRunId:null,goalTopic:null,clarityDay:null,sessionProgram:'clarity',action:{id:'clarity_day_3',locale:'ru'},lang:'en',personaId:'harry',lifeEntry:false,
   query:new URLSearchParams('coach=harry&greetingProgram=clarity&greetingTopic=clarity_day_3&pace=slow'),
   INTRODUCTORY_COACH_SESSION_ID:'introductory',clarityCourseDay:id=>/^clarity_day_[123]$/.test(id)?Number(id.slice(-1)):null,
   coachSessionHref:(locale,id)=>'/'+locale+'/coaching/sessions?coach='+id,clarityCoachHref:(href,day)=>href+'&clarityDay='+day,
   setReadyTopic:id=>actions.push(['topic',id]),router:{replace:href=>actions.push(['route',href])},...overrides}
  Function(...Object.keys(scope),snippet)(...Object.values(scope));return actions
 }
 assert.deepEqual(run(),[['route','/ru/coaching/sessions?coach=harry&greetingProgram=clarity&start=life-coaching&pace=slow']])
 assert.deepEqual(run({action:{id:'clarity',locale:'en'},personaId:'carmen',query:new URLSearchParams('coach=carmen')}),[['route','/en/coaching/sessions?coach=carmen&greetingProgram=clarity&start=life-coaching']])
 assert.deepEqual(run({lifeEntry:true,action:{id:'clarity',locale:'ru'}}),[['topic',null]])
 for(const patch of [{courseRunId:'bound'},{goalTopic:{id:'module_tarot_session_v1'}},{clarityDay:2},{businessRunId:'bound'},{sessionProgram:'anti-stress'}])assert.deepEqual(run(patch),[])
 assert.deepEqual(run({action:{id:'introductory',locale:'ru'}}),[['topic','introductory']])
})

test('Standard practice rechecks the account after a login denial and only a disclosed tap starts voice',()=>{
 const start=source.indexOf("if(modularScenario&&mainEntry?.kind==='new'&&!disclosedModuleId)",source.indexOf('data-coach-direct-coaching-start'))
 const end=source.indexOf('}}>{launchIntent.kind',start)
 assert.ok(start>0&&end>start)
 const click=(patch={})=>{
  const calls=[]
  const scope={event:{nativeEvent:{isTrusted:true}},modularScenario:{id:'module_new_year_dream_live_v1'},
   mainEntry:{kind:'new'},disclosedModuleId:null,nativeOwnerPending:false,nativePracticeAccess:false,nativeFreeOwner:false,
   onRetryGreetingIdentity:()=>calls.push('identity'),onRetryStandardVoice:()=>calls.push('capabilities'),
   choosePrimarySession:trusted=>calls.push(['start',trusted]),...patch}
  Function(...Object.keys(scope),source.slice(start,end))(...Object.values(scope))
  return calls
 }
 assert.deepEqual(click(),['identity'])
 for(const nativeFreeOwner of [false,true])assert.deepEqual(click({nativePracticeAccess:true,nativeFreeOwner}),['capabilities'])
 assert.deepEqual(click({nativeOwnerPending:true}),[])
 assert.deepEqual(click({event:{nativeEvent:{isTrusted:false}}}),[])
 assert.deepEqual(click({nativePracticeAccess:true,disclosedModuleId:'module_new_year_dream_live_v1'}),[['start',true]])
})

test('a restored public module guest screen rechecks identity once without interfering with login or recovery',()=>{
 const start=source.indexOf(' useEffect(()=>{',source.indexOf('// A return to a guest page'))
 const end=source.indexOf(' const primaryDisabled=',start)
 assert.ok(start>0&&end>start)
 const mount=(patch={})=>{
  const events=new Map(),checks=[]
  const target={addEventListener:(event,fn)=>events.set(event,fn),removeEventListener:(event,fn)=>{if(events.get(event)===fn)events.delete(event)}}
  const scope={monitorModuleEntry:true,accountSaving:false,entryPending:false,entryRecoveryVisible:false,
   gate:{busy:false,open:false},chosen:ref(false),switching:ref(false),window:target,document:{...target,visibilityState:'visible'},
   onRetryGreetingIdentity:()=>checks.push('identity'),...patch}
  const cleanup=Function(...Object.keys(scope),'useEffect','return '+source.slice(start,end).trim())(...Object.values(scope),effect=>effect())
  return {events,checks,cleanup}
 }
 for(const patch of [{monitorModuleEntry:false},{accountSaving:true},{entryPending:true},{entryRecoveryVisible:true},{gate:{open:true}},{gate:{busy:true}}])
  assert.equal(mount(patch).events.size,0)
 const {events,checks,cleanup}=mount()
 events.get('pageshow')({persisted:false})
 assert.deepEqual(checks,[])
 events.get('pageshow')({persisted:true})
 events.get('visibilitychange')()
 assert.deepEqual(checks,['identity'])
 cleanup()
 assert.equal(events.size,0)
})
