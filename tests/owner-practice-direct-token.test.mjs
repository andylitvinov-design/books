import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ownerPracticeSeconds,ownerPracticeTokenSetup,issueOwnerPracticeToken} from '../lib/coaching/owner-practice-direct-token.mjs'
const project={apiKey:'AIza'+'x'.repeat(35),model:'gemini-3.1-flash-live-preview'}
const selection={personaId:'mira',locale:'en',courseSessionId:'anti_stress_mini'}
const fixtures=[['anti-stress','anti_stress_mini',180],['clarity','clarity_day_1',1200],['acquaintance','acquaintance_public',180]]
for(const [program,id,seconds] of fixtures)test('November direct token: '+program,async()=>{
 const start={...selection,courseSessionId:id},now=1000000
 assert.equal(ownerPracticeSeconds(program),seconds)
 const setup=ownerPracticeTokenSetup(start,program)
 assert.deepEqual(setup.generationConfig.responseModalities,['AUDIO'])
 assert.deepEqual(setup.outputAudioTranscription,{})
 assert.deepEqual(setup.sessionResumption,{})
 assert.ok(setup.systemInstruction.parts[0].text.includes('Never request personal facts.'))
 let calls=0
 const token=await issueOwnerPracticeToken(project,start,program,{now,expiresAtMs:now+seconds*1000,newSessionExpiresAtMs:now+30000,fetcher:async(url,options)=>{
  calls++;assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/auth_tokens')
  const data=JSON.parse(options.body)
  assert.equal(data.uses,1)
  assert.equal(Date.parse(data.expireTime),now+seconds*1000)
  assert.equal(Date.parse(data.newSessionExpireTime),now+30000)
  assert.ok(data.fieldMask.includes('systemInstruction'))
  assert.ok(data.fieldMask.includes('tools'))
  assert.deepEqual(data.bidiGenerateContentSetup,setup)
  assert.equal(options.headers['x-goog-api-key'],project.apiKey)
  return {ok:true,json:async()=>({name:'auth_tokens/fixture_token_123'})}
 }})
 assert.equal(calls,1);assert.equal(token.schema,'HH_GEMINI_OWNER_DIRECT_PRACTICE_V1')
 assert.equal(token.token,'auth_tokens/fixture_token_123')
 assert.ok(!JSON.stringify(token).includes(project.apiKey))
})
test('reject expired/overlong, mismatched program or model before provider call; no retry on denial',async()=>{
 const now=1000000,opts={now,expiresAtMs:now+180000,newSessionExpiresAtMs:now+30000}
 let calls=0;const fetcher=async()=>{calls++;return {status:403,ok:false}}
 for(const [p,s,program,o] of [[project,selection,'bad',opts],[project,{...selection,courseSessionId:'clarity_day_1'},'anti-stress',opts],[{...project,model:'paid'},selection,'anti-stress',opts],[project,selection,'anti-stress',{...opts,expiresAtMs:now+180001}],[project,selection,'anti-stress',{...opts,newSessionExpiresAtMs:now}]]){
  await assert.rejects(issueOwnerPracticeToken(p,s,program,{...o,fetcher}))
 }
 assert.equal(calls,0)
 await assert.rejects(issueOwnerPracticeToken(project,selection,'anti-stress',{...opts,fetcher}),/GEMINI_LIVE_AUTH_FAILURE/)
 assert.equal(calls,1)
})
test('owner practice shares existing live player without private history or text fallback',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const player=read('components/my-coach-gemini-live.jsx'),panel=read('components/anti-stress-native-rehearsal.jsx'),server=read('lib/app/owner-practice-direct-token.js')
 assert.match(panel,/<MyCoachGeminiLive/)
 assert.match(panel,/data-coach-live-transcript/)
 assert.match(player,/new WebSocket\(geminiLiveSocketUrl\(token.token\)\)/)
 assert.match(player,/if\(r.expressIntro\|\|r.ownerPractice\)return/)
 assert.match(player,/if\(!r\|\|r.ownerPractice\|\|r.ended/)
 assert.match(server,/practitionerEmailAllowed\(actor\)/)
 assert.match(server,/consumeNativeOwnerDirectAdmission/)
 assert.match(server,/reserveTrustedFreeCoachingTime/)
 assert.match(server,/directCoachingWindowActive/)
 assert.doesNotMatch(server,/settleTrustedFreeCoachingTime\([^\n]*elapsed/)
 assert.doesNotMatch(panel,/new WebSocket|localStorage|sessionStorage/)
})
