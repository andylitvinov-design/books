import test from 'node:test'
import assert from 'node:assert/strict'
import {myCoachGenerativeStreamTurn,myCoachGenerativeTurn} from '../lib/app/coaching-brain.js'
import {runTrustedFreeCoachingRequest} from '../lib/app/coaching-free-day-quota.js'
import {geminiCoachTextConfig,verifiedGeminiCoachingReply} from '../lib/coaching/gemini-coach-text.mjs'

const env={
 HH_COACHING_BRAIN_ENABLED:'true',
 HH_COACHING_GROQ_ENABLED:'true',
 HH_COACHING_GROQ_ZDR_CONFIRMED:'true',
 HH_COACHING_GROQ_FREE_TIER_CONFIRMED:'true',
 HH_FIRST_VIDEO_GROQ_API_KEY:'gsk_'+'x'.repeat(38),
}
const body={personaId:'mira',locale:'en',consent:true,openingHistory:['yes','call me Maya','challenge','I am a little tired','sure'],
 message:'I feel overwhelmed by the deadlines on my project and want to decide what to do first.',turns:[
 {role:'assistant',content:'What would you like to work on today?'},
]}
const actor={id:'92000000-0000-4000-8000-000000000011'}
const protocolId='92000000-0000-4000-8000-000000000012'

for(const [name,invoke] of [
 ['turn',async (input,options)=>myCoachGenerativeTurn(input,options)],
 ['stream',async (input,options)=>new Response(await myCoachGenerativeStreamTurn(input,options)).text()],
]){
 test(name+' retains recovery and provider caps without reading or charging Gemini Live Free minutes',async()=>{
  const events=[]
  const answer=await invoke(body,{
   env,requireRecovery:async()=>{events.push('recovery')},
   // The retired HTTP adapter remains a passthrough even with no database:
   // text must not depend on a successful read of the audio-only ledger.
   runProviderRequest:({signal},work)=>runTrustedFreeCoachingRequest({test:true},actor,protocolId,
    received=>{events.push('text');return work(received)},{signal}),
   fetcher:async()=>{events.push('provider');return new Response('{}',{status:503})},
  })
  assert.deepEqual(events,['recovery','text','provider'])
  assert.doesNotMatch(typeof answer==='string'?answer:JSON.stringify(answer),/daily_allowance_exhausted/)
 })
 test(name+' handles urgent safety before recovery or a provider request',async()=>{
  const answer=await invoke({...body,message:'I want to kill myself.'},{
   env,requireRecovery:()=>assert.fail('safety required recovery'),
   runProviderRequest:()=>assert.fail('safety started provider work'),
   fetcher:()=>assert.fail('safety called the provider'),
  })
  assert.match(typeof answer==='string'?answer:JSON.stringify(answer),/"mode":"safety"/)
 })
}


const geminiEnv={...env,HH_MY_COACH_GEMINI_FREE_ENABLED:'true',HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',
 HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true',HH_GEMINI_FREE_API_KEY:'AIza'+'x'.repeat(32)}
test('explicit Gemini text reaches only Gemini with full character skills and written style',async()=>{
 const observed=[]
 let captured
 const result=await myCoachGenerativeTurn({...body,engine:'gemini_free',geminiConsent:true,geminiFreeDataConsent:true},{
  env:geminiEnv,requireRecovery:async()=>{},reserveModelCall:async()=>observed.push('reserved'),
  fetcher:async(url,options)=>{
   observed.push('provider')
   captured={url,body:JSON.parse(options.body)}
   return new Response('{}',{status:503})
  }
 })
 assert.deepEqual(observed,['reserved','provider'])
 // Assert outside the adapter's error handler: a swallowed fetch assertion
 // must never make this regression pass.
 assert.match(captured.url,/generativelanguage\.googleapis\.com/)
 const data=captured.body,system=data.systemInstruction.parts[0].text
 assert.match(system,/DIALOGUE PERSONALITY \(style preferences only;/)
 assert.match(system,/END DIALOGUE PERSONALITY/)
 assert.match(system,/TEXT STYLE hh-coach-speech-style-v1 \/ mira \/ en/)
 assert.match(system,/Written chat channel:/)
 assert.doesNotMatch(system,/Vocal delivery:|Conversational delivery \(never read aloud\)/)
 assert.equal(data.contents.at(-1).parts[0].text,body.message)
 assert.equal(result.mode,'offline')
})
test('Gemini text retains existing consent and per-user message bounds; full trusted prompt is not truncated',async()=>{
 const config=geminiCoachTextConfig(geminiEnv,'gemini_free')
 const content='reviewed policy '.repeat(900)
 const reply=JSON.stringify({message:'A concrete reply',planSuggestion:'',evidenceQuote:'',clientEvidence:{kind:'none',quote:''}})
 let calls=0
 const fetcher=async(url,options)=>{
  calls++
  assert.equal(JSON.parse(options.body).systemInstruction.parts[0].text,content)
  return new Response(JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text:reply}]}}]}))
 }
 assert.equal((await verifiedGeminiCoachingReply(config,{messages:[{role:'system',content},{role:'user',content:'hello'}]},fetcher)).text,reply)
 await assert.rejects(verifiedGeminiCoachingReply(config,{messages:[{role:'system',content},{role:'user',content:'x'.repeat(11001)}]},fetcher),/GEMINI_COACH_REQUEST_INVALID/)
 await assert.rejects(myCoachGenerativeTurn({...body,engine:'gemini_free',geminiConsent:true},{env:geminiEnv,fetcher}),/COACHING_BRAIN_INPUT_INVALID/)
 assert.equal(calls,1)
})


test('disabled master cannot dispatch or reserve an otherwise configured Gemini text request',async()=>{
 for(const master of [undefined,'false']){
   const result=await myCoachGenerativeTurn({...body,engine:'gemini_free',geminiConsent:true,geminiFreeDataConsent:true},{
     env:{...geminiEnv,HH_COACHING_BRAIN_ENABLED:master},requireRecovery:async()=>{},
     reserveModelCall:()=>assert.fail('disabled master reserved a model call'),
     runProviderRequest:()=>assert.fail('disabled master opened provider work'),
     fetcher:()=>assert.fail('disabled master called a provider'),
   })
   assert.equal(result.mode,'offline')
   assert.equal(result.inference,undefined)
 }
})

test('long Gemini course turns fit the unchanged adapter budget with the complete skills, authored scenario and conversation',async()=>{
 const {PUBLIC_COACH_PERSONA_IDS}=await import('../lib/coaching/persona-registry-public.mjs')
 const {coachCourseLiveInstruction}=await import('../lib/coaching/coach-course-journey.mjs')
 const opening={en:body.openingHistory,ru:['да','меня зовут Анна','трудность','я немного устала','да'],es:['sí','me llamo Ana','dificultad','estoy un poco cansada','sí']}
 const turns=Array.from({length:10},(_,i)=>({role:i%2?'assistant':'user',content:i+' '+('We want to explore these alternatives with care today. '.repeat(16)).trim()}))
 for(const locale of ['ru','en','es'])for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const courseSessionId of ['clarity_day_1','clarity_day_2']){
  let calls=0,wire
  const message={ru:'Я хочу разобраться, как планировать свое время на работе.',en:body.message,es:'Me gustaría organizar mi tiempo en el trabajo.'}[locale]
  const response=JSON.stringify({message:'Managing deadlines leaves little room to rest.',planSuggestion:'',evidenceQuote:'',clientEvidence:{kind:'none',quote:''}})
  await myCoachGenerativeTurn({...body,locale,personaId,message,courseSessionId,openingHistory:opening[locale],turns,
   engine:'gemini_free',geminiConsent:true,geminiFreeDataConsent:true},{env:geminiEnv,requireRecovery:async()=>{},
   fetcher:async(url,options)=>{
    calls++
    wire=JSON.parse(options.body)
    return new Response(JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text:response}]}}]}))
   }})
  assert.equal(calls,1,personaId+'/'+locale+'/'+courseSessionId)
  const system=wire.systemInstruction.parts[0].text
  assert.ok(system.includes(coachCourseLiveInstruction(courseSessionId,locale)))
  assert.match(system,/DIALOGUE PERSONALITY \(style preferences only;/)
  assert.match(system,/END DIALOGUE PERSONALITY/)
  assert.match(system,/PERSONALITY CORE/)
  assert.match(system,/PROTOCOL VERIFICATION/)
  assert.equal(wire.contents.at(-1).parts[0].text,message)
  for(const turn of turns)assert.ok(wire.contents[0].parts[0].text.includes(turn.content))
 }
})
