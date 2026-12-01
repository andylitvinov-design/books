import test from 'node:test'
import assert from 'node:assert/strict'
import {AppError} from '../lib/assessments/contracts.js'
import {myCoachGenerativeStreamTurn,myCoachGenerativeTurn} from '../lib/app/coaching-brain.js'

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

for(const [name,invoke] of [
 ['turn',async (input,options)=>myCoachGenerativeTurn(input,options)],
 ['stream',async (input,options)=>new Response(await myCoachGenerativeStreamTurn(input,options)).text()],
]){
 test(name+' checks recovery before admission and stops at the free limit without an upstream call',async()=>{
  const events=[]
  const answer=await invoke(body,{
   env,requireRecovery:async()=>{events.push('recovery')},
   runProviderRequest:async ()=>{events.push('allowance');throw new AppError('COACHING_FREE_DAILY_LIMIT',409)},
   fetcher:()=>{events.push('provider');assert.fail('provider called at exhaustion')},
  })
  assert.deepEqual(events,['recovery','allowance'])
  assert.match(typeof answer==='string'?answer:JSON.stringify(answer),/daily_allowance_exhausted/)
 })
 test(name+' handles urgent safety before recovery or allowance admission',async()=>{
  const answer=await invoke({...body,message:'I want to kill myself.'},{
   env,requireRecovery:()=>assert.fail('safety required recovery'),
   runProviderRequest:()=>assert.fail('safety used allowance'),
   fetcher:()=>assert.fail('safety called the provider'),
  })
  assert.match(typeof answer==='string'?answer:JSON.stringify(answer),/"mode":"safety"/)
 })
}
