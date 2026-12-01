import test from 'node:test'
import assert from 'node:assert/strict'
import {myCoachGenerativeStreamTurn,myCoachGenerativeTurn} from '../lib/app/coaching-brain.js'
import {runTrustedFreeCoachingRequest} from '../lib/app/coaching-free-day-quota.js'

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
