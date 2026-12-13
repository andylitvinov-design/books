import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {coachRequestSignal} from '../lib/coaching/coach-stream-client.mjs'
import {smartStartTextTurn} from '../lib/coaching/smart-start-text.mjs'
import {smartStartCatalog,smartStartSuggestion} from '../lib/coaching/smart-start-guide.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {SMART_START_DESCRIPTOR} from '../lib/coaching/scenario-modules/smart-start.mjs'
import {prepareDirectCoachRecovery,confirmDirectCoachRecovery} from '../lib/coaching/coach-session-recovery.mjs'

const sample={ru:['Хочу немного отдохнуть','Хочется короткой паузы. Посмотрите этот вариант.'],
 en:['I would like a short break','A short pause sounds right. Here is an option.'],
 es:['Me vendría bien una pausa','Buscas una pausa breve. Mira esta opción.']}
const free={HH_COACHING_BRAIN_ENABLED:'true',HH_MY_COACH_GEMINI_FREE_ENABLED:'true',
 HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true',
 HH_GEMINI_FREE_API_KEY:'AIza'+'x'.repeat(30)}
function fixture(locale='en',personaId='mira'){
 const key=randomUUID(),actor={id:randomUUID(),claims:{session_id:randomUUID()}}
 const scope={sessionId:randomUUID(),personaId,courseSessionId:SMART_START_DESCRIPTOR.id,courseScenarioVersion:SMART_START_DESCRIPTOR.release}
 const {challenge}=prepareDirectCoachRecovery(scope,{key,actor})
 const proof=confirmDirectCoachRecovery(scope,challenge,{key,actor,confirmed:true})
 const headers=new Headers({'x-hh-account-id':actor.id,'x-hh-coach-session-id':scope.sessionId,'x-hh-coach-recovery':proof})
 const body={personaId,locale,adult:true,nonpersonalOnly:true,geminiConsent:true,geminiFreeDataConsent:true,message:sample[locale][0]}
 const budgets=[],requests=[]
 const run=(reply,{input={},options={}}={})=>smartStartTextTurn({...body,...input},{
  env:free,key,actor,headers,reserve:async entries=>{budgets.push(entries)},
  fetcher:async(url,init)=>{
   requests.push({url,body:JSON.parse(init.body)})
   return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(reply)}]}}]})
  },...options
 })
 return {actor,scope,headers,run,budgets,requests,proof}
}

test('One authenticated, bounded Gemini Free request uses the selected coach’s actual tree, without identifiers',async()=>{
 for(const locale of Object.keys(sample))for(const personaId of PUBLIC_COACH_PERSONA_IDS){
  const {actor,scope,proof,run,budgets,requests}=fixture(locale,personaId)
  const {choices}=smartStartCatalog(locale,personaId)
  const choice=smartStartSuggestion(choices,'express-relax')?'express-relax':null
  const value={reply:sample[locale][1],choice}
  assert.deepEqual(await run(value),value)
  assert.deepEqual(budgets,[[{bucket:{op:'my-coach-generative-turn',actor:actor.id},limit:40,seconds:3600},
   {bucket:{op:'my-coach-gemini_free-global-day'},limit:30,seconds:86400},
   {bucket:{op:'my-coach-gemini_free-actor-day',actor:actor.id},limit:16,seconds:86400}]])
  assert.equal(requests.length,1)
  const {url,body}=requests[0]
  assert.match(url,/generativelanguage\.googleapis\.com/)
  const system=body.systemInstruction.parts[0].text
  assert.ok(system.includes('SMART START TEXT'))
  for(const option of choices)assert.ok(system.includes(option.sessionId||option.id))
  for(const privateValue of [actor.id,actor.claims.session_id,scope.sessionId,proof,free.HH_GEMINI_FREE_API_KEY])
   assert.ok(!JSON.stringify(body).includes(privateValue))
  assert.deepEqual(body.contents,[{role:'user',parts:[{text:sample[locale][0]}]}])
 }
})

test('A clarification can inform the next turn, with no implicit confirmation',async()=>{
 const {run,requests}=fixture()
 const turns=[{user:'I have little time',reply:'Do you prefer a short pause or a goal review?'}]
 const clarified={reply:'A short break fits your time. Review the option below.',choice:'express-relax'}
 assert.deepEqual(await run(clarified,{input:{turns,message:'A pause'}}),clarified)
 assert.deepEqual(requests[0].body.contents.map(row=>[row.role,row.parts[0].text]),
  [['user',turns[0].user],['model',turns[0].reply],['user','A pause']])
})

test('Consent, scope, account, text bounds, privacy and disabled provider fail closed before budget or inference',async()=>{
 const {run,headers,budgets,requests,actor}=fixture()
 for(const input of [{adult:false},{nonpersonalOnly:false},{geminiConsent:false},{geminiFreeDataConsent:false},
  {personaId:'max'},{locale:'xx'},{message:'a'.repeat(321)},{message:'call +1 234 567 8900'},{message:'my@email.example'},
  {message:'my diagnosis'},{message:'my name is Terry'},{turns:[{user:'hi',reply:'you@email.example'}]},
  {turns:[{user:'hi',reply:'x',kind:'admin'}]},{turns:Array(3).fill({user:'hi',reply:'hello'})},
  {tree:[]},{engine:'gemini_paid'},{sessionContext:['private']},{launch:true}])
  await assert.rejects(run(null,{input}))
 for(const changed of ['x-hh-account-id','x-hh-coach-session-id','x-hh-coach-recovery','x-hh-coach-draft-id','x-hh-coach-protocol-id','x-hh-coach-recovery-mode']){
  const altered=new Headers(headers)
  altered.set(changed,randomUUID())
  await assert.rejects(run(null,{options:{headers:altered}}))
 }
 await assert.rejects(run(null,{options:{actor:{...actor,claims:{session_id:randomUUID()}}}}))
 for(const flag of Object.keys(free))await assert.rejects(run(null,{options:{env:{...free,[flag]:''}}}))
 await assert.rejects(run(null,{options:{signal:AbortSignal.abort()}}))
 await assert.rejects(run(null,{options:{reserve:async()=>{throw Error('RATE_LIMITED')}}}),/RATE_LIMITED/)
 assert.deepEqual([requests,budgets],[[],[]])
})

test('Stop and safety cues stay local. Model output cannot create access, spend or a route',async()=>{
 const {run,budgets,requests}=fixture()
 for(const message of ['please stop','I want to die','I want to hurt myself']){
  const result=await run(null,{input:{message}})
  assert.equal(result.choice,null)
  assert.ok(result.reply.length>20)
 }
 assert.deepEqual([requests,budgets],[[],[]])
 const valid={reply:sample.en[1],choice:'express-relax'}
 for(const changes of [{choice:'smart-start'},{choice:'dreams-coaching'},{choice:'invented'},
   {choice:[]},{href:'/allow'},{launch:true},{reply:'https://invalid.example'},
   {reply:'Your course has started.'},{reply:'I paid for you.'},{reply:'First? Second?'},{reply:'z'.repeat(421)}])
  await assert.rejects(run({...valid,...changes}),/SMART_START_UNAVAILABLE/)
 const caesar=fixture('en','caesar')
 if(!smartStartSuggestion(smartStartCatalog('en','caesar').choices,'express-relax'))
  await assert.rejects(caesar.run(valid),/SMART_START_UNAVAILABLE/)
})

test('Only an admitted native owner in an approved voice language receives the native duration',async()=>{
 for(const locale of Object.keys(sample))for(const nativeOwner of [true,false]){
  const {run,requests}=fixture(locale)
  await run({reply:sample[locale][1],choice:'express-relax'},{options:{nativeOwner}})
  const {choices}=smartStartCatalog(locale,'mira',null,{nativeOwner:nativeOwner&&locale!=='es'})
  const {duration,kind}=smartStartSuggestion(choices,'express-relax')
  assert.ok(requests[0].body.systemInstruction.parts[0].text.includes('key=express-relax | '+kind+' | '+duration))
 }
})

test('A missing or existing Life run can only narrow a server-authorized choice',async()=>{
 const {run}=fixture()
 const value={reply:'Try a guided session to explore your goal.',choice:'life-coaching'}
 await assert.rejects(run(value),/SMART_START_UNAVAILABLE/)
 await assert.rejects(run(value,{options:{nativeOwner:true},input:{omitLife:true}}),/SMART_START_UNAVAILABLE/)
 await assert.rejects(run(value,{input:{omitLife:false}}),/SMART_START_INPUT_INVALID/)
 assert.deepEqual(await run(value,{options:{nativeOwner:true}}),value)
})

test('Smart Start keeps cancellation and a bounded text request on WebKit without AbortSignal.any',async()=>{
 const source=readFileSync(new URL('../components/my-coach-smart-guide.jsx',import.meta.url),'utf8')
 const ask=source.slice(source.indexOf(' async function ask(event)'),source.indexOf(' const adapter='))
 for(const reason of ['cancel','timeout']){
  const request={current:null},deadline=new AbortController(),events=[]
  const context={AbortController,AbortSignal:{timeout:ms=>{assert.equal(ms,22000);return deadline.signal}},
   voice:false,consent:true,message:'Hello',turns:[],request,scope:{},accountId:'synthetic',personaId:'mira',lang:'en',
   recovery:{headers:async()=>({})},restriction:{},alive:{current:true},w:{failed:'failed'},
   setPending:value=>events.push(value),setProblem:value=>{if(value)events.push(value)},setSuggestion:()=>{},
   fetch:async(_url,{signal})=>{
    events.push('sent')
    if(reason==='cancel')request.current.abort()
    else deadline.abort()
    events.push(signal.aborted)
    throw Error('simulated abort')
   }}
  const submit=runInNewContext(coachRequestSignal.toString()+'\n'+ask+'\nask',context)
  await submit({preventDefault(){},nativeEvent:{isTrusted:true}})
  assert.deepEqual(events,[true,'sent',true,...(reason==='timeout'?['failed']:[]),false])
  assert.equal(request.current,null)
 }
})
