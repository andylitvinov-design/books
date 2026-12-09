import test from 'node:test'
import assert from 'node:assert/strict'
import {COACH_EXPRESS_SECONDS,expressClock,expressCopy,expressInstruction,expressPersona} from '../lib/coaching/coach-express-intro.mjs'
test('express clock reaches closing at 100s, ends at 120s and cannot extend',()=>{
  const start=1000
  assert.equal(COACH_EXPRESS_SECONDS,120)
  for(const [elapsed,phase] of [[0,'opening'],[14999,'opening'],[15000,'contact'],[45000,'dialogue'],[99999,'dialogue'],[100000,'closing'],[119999,'closing'],[120000,'ended'],[900000,'ended']]){
    const result=expressClock(start,start+elapsed)
    assert.equal(result.phase,phase)
    assert.equal(result.mayOpenNewQuestion,elapsed<100000)
    assert.equal(result.mayTransport,elapsed<120000)
    assert.equal(result.remainingSeconds,Math.max(0,Math.ceil((120000-elapsed)/1000)))
  }
  assert.throws(()=>expressClock(1000,999))
  assert.throws(()=>expressClock(NaN,1000))
})
test('all locale and persona instructions keep course and intro separate',()=>{
  for(const locale of ['ru','en','es']){
    assert.ok(expressCopy(locale).button)
    for(const persona of ['mira','max','sofia','alex','merlin','harry','genie','caesar','lea','noah','iris','ray']){
      const prompt=expressInstruction(persona,locale)
      assert.match(prompt,/locked voice/)
      assert.match(prompt,/not a coaching course/)
      assert.match(prompt,/explicit consent/)
      assert.ok(prompt.includes(expressCopy(locale).opening))
    }
  }
  assert.throws(()=>expressInstruction('genie','fr'))
})

import {readFileSync} from 'node:fs'
test('greeting keeps resume flow and only offers authorized dedicated express transport',()=>{
 const source=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
 assert.match(source,/expressAvailable=false/)
 assert.ok(source.includes("const publicExpressCoach=PUBLIC_COACH_RAIL_IDS.includes(personaId)"))
 assert.doesNotMatch(source,/<CoachExpressButton\b/,'Owner removed the duplicate portrait Free chat entry')
 assert.ok(source.includes("if(!expressAvailable||typeof onExpressStart!=='function')"))
 assert.ok(source.indexOf('setExpressNotice(expressCopy(selectedLang).unavailable)')<source.indexOf('const result=await onExpressStart('))
 for(const locale of ['ru','en','es'])assert.ok(expressCopy(locale).unavailable.length>10)
 assert.ok(source.includes('if(action.id===expressActionId)'),'Already-authorized continuation still uses the dedicated transport')
 assert.ok(source.includes("onExpressStart({personaId,locale:selectedLang,mode:'express_intro'})"))
 assert.ok(source.includes('onResumeSession(entry.item)'))
 assert.ok(source.includes('resolvePrimaryCoachEntry({...entryInput(id)'))
})

test('express uses a distinct authenticated token route and never checkpoints a course',()=>{
 const route=readFileSync(new URL('../app/api/app/[...path]/route.js',import.meta.url),'utf8')
 const transport=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 const server=readFileSync(new URL('../lib/coaching/gemini-live-free.mjs',import.meta.url),'utf8')
 assert.ok(route.includes("joined === 'my-coach/express-token'"))
 assert.ok(route.includes('MY_COACH_EXPRESS_RELAY_REQUIRED'))
 assert.ok(transport.includes('if(r.expressIntro)return'))
 assert.ok(transport.includes('delete setup.setup.sessionResumption'))
 assert.ok(server.includes('express?COACH_EXPRESS_SECONDS*1000'))
 assert.ok(server.includes("express?',sessionResumption':''"))
})

test('exact free CTA and unique character reactions for all public coaches in all languages',()=>{
 for(const locale of ['en','ru','es']){
  assert.equal(expressCopy(locale).button,'Free chat: 2 min.')
  const ids=['mira','max','sofia','alex','merlin','harry','genie','caesar']
  assert.equal(new Set(ids.map(id=>expressPersona(id)[locale])).size,8)
  for(const id of ids){const prompt=expressInstruction(id,locale);assert.ok(prompt.includes(expressPersona(id)[locale]));assert.match(prompt,/First substantive reply/);assert.match(prompt,/not the worth of the person/)}
 }
})
test('lifetime account and coach claim is durable and only verified admin is exempt',()=>{
 const source=readFileSync(new URL('../app/api/app/[...path]/route.js',import.meta.url),'utf8')
 const claims=readFileSync(new URL('../lib/app/coach-express-claims.js',import.meta.url),'utf8')
 const schema=readFileSync(new URL('../supabase/migrations/20261128144037_hh_coach_express_lifetime_claims.sql',import.meta.url),'utf8')
 assert.ok(source.includes('practitionerEmailAllowed(actor)&&await repo.isPractitioner(actor)'))
 const relay=readFileSync(new URL('../lib/app/coach-express-relay.js',import.meta.url),'utf8')
 const reserve=relay.indexOf('await takeExpressConnection(')
 const mint=relay.indexOf('upstream=openApprovedExpressProvider(',reserve)
 const session=readFileSync(new URL('../lib/app/coach-express-relay-session.js',import.meta.url),'utf8')
 const confirm=session.indexOf('await confirmExpressClaimInTransaction(')
 assert.ok(reserve>=0&&mint>reserve&&confirm>=0)
 assert.ok(claims.includes('on conflict(account_id,persona_id) do nothing'))
 assert.ok(schema.includes('primary key(account_id,persona_id)'))
 assert.ok(schema.includes('force row level security'))
})


import {GEMINI_FREE_LIVE_MODEL,geminiFreeLiveConfig,expressLiveApproved,normalizeExpressLiveStart,issueGeminiFreeLiveToken} from '../lib/coaching/gemini-live-free.mjs'
import {GEMINI_COACH_VOICE_OPTIONS,lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
const syntheticKey='AIza'+'A'.repeat(36)
const syntheticEnv={
 NODE_ENV:'test',
 HH_GEMINI_FREE_API_KEY:syntheticKey,HH_MY_COACH_GEMINI_FREE_ENABLED:'true',
 HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true',
 HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED:'true',HH_COACHING_BRAIN_ENABLED:'true',
 HH_COACHING_LIVE_VOICE_ENABLED:'true',HH_COACHING_LIVE_VOICE_APPROVED:'true',
 HH_MY_COACH_EXPRESS_FREE_APPROVED:'true',
}
test('express remains disabled unless every existing Free gate and dedicated approval is enabled',()=>{
 const fixture={syntheticFixture:true}
 assert.equal(expressLiveApproved(syntheticEnv),false)
 assert.equal(expressLiveApproved(syntheticEnv,fixture),true)
 for(const mode of ['production','development',undefined])assert.equal(expressLiveApproved({...syntheticEnv,NODE_ENV:mode},fixture),false)
 for(const key of Object.keys(syntheticEnv)){
  const env={...syntheticEnv};delete env[key]
  assert.equal(expressLiveApproved(env,fixture),false,key)
 }
 assert.equal(expressLiveApproved({...syntheticEnv,HH_GEMINI_PAID_API_KEY:syntheticKey},fixture),false)
})
test('express token requests are one-use, 120s capped, locked to character and isolated from course state (mock provider)',async()=>{
 const now=1795100000000
 for(const personaId of ['mira','max','sofia','alex','merlin','harry','genie','caesar'])
 for(const locale of ['en','ru','es']){
  const voiceName=GEMINI_COACH_VOICE_OPTIONS[personaId][0]
  const body={personaId,locale,settings:{},voiceName,consent:true,voiceConsent:true,trainingUseConsent:true}
  const input=normalizeExpressLiveStart(body)
  assert.equal(input.courseSessionId,null)
  for(const field of ['courseSessionId','openingPrior','allowOpeningPrior'])
   assert.throws(()=>normalizeExpressLiveStart({...body,[field]:null}))
  for(const field of ['consent','voiceConsent','trainingUseConsent'])
   assert.throws(()=>normalizeExpressLiveStart({...body,[field]:false}))
  let count=0
  const token=await issueGeminiFreeLiveToken(geminiFreeLiveConfig(syntheticEnv),input,{now,fetcher:async(url,options)=>{
   count++
   assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/auth_tokens')
   const request=JSON.parse(options.body),setup=request.bidiGenerateContentSetup
   assert.equal(request.uses,1)
   assert.equal(Date.parse(request.expireTime)-now,120000)
   assert.equal(Date.parse(request.newSessionExpireTime)-now,20000)
   assert.ok(request.fieldMask.split(',').includes('sessionResumption'))
   assert.equal(Object.hasOwn(setup,'sessionResumption'),false)
   assert.equal(setup.model,'models/'+GEMINI_FREE_LIVE_MODEL)
   assert.equal(setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,lockedCoachSessionVoice(personaId,locale)||voiceName)
   assert.match(setup.systemInstruction.parts[0].text,/nonpersonal general topics/)
   return {ok:true,status:200,json:async()=>({name:'auth_tokens/synthetic-express-test'})}
  }})
  assert.equal(count,1)
  assert.equal(token.expressIntro,true)
  assert.equal(Date.parse(token.expiresAt)-now,120000)
  assert.equal(Object.hasOwn(token,'audioProfile'),false)
  assert.equal(JSON.stringify(token).includes(syntheticKey),false)
 }
})

import {randomBytes} from 'node:crypto'
import {createCoachDirectRecoveryClient} from '../lib/coaching/coach-direct-recovery-client.mjs'
import {
  prepareDirectCoachRecovery,confirmDirectCoachRecovery,directCoachRecoveryScope,requireDirectCoachRecovery,
} from '../lib/coaching/coach-session-recovery.mjs'

test('express starts through the first-party signed two-step flow with only the selected persona',async t=>{
  const panel=readFileSync(new URL('../components/my-coach-express-panel.jsx',import.meta.url),'utf8')
  assert.ok(panel.includes('useState(createCoachDirectRecoveryClient)'))
  assert.ok(panel.includes('getRecoveryHeaders={()=>recovery.headers({personaId})}'))
  assert.ok(panel.includes('enabled={consent} canStart={consent&&!completed&&(!deadline||Date.now()<deadline)}'))
  assert.ok(panel.includes('useEffect(()=>()=>recovery.reset(),[recovery])'))

  const auth={actor:{id:'express-owner',claims:{session_id:'login-session'}},key:randomBytes(32)}
  const requests=[]
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(url,'/api/app/my-coach/session')
    assert.equal(options.credentials,'same-origin')
    const body=JSON.parse(options.body)
    requests.push(body)
    const result=body.action==='prepare-recovery'?prepareDirectCoachRecovery(body,auth):{
      sessionId:body.sessionId,
      recoveryProof:confirmDirectCoachRecovery(body,body.challenge,{...auth,confirmed:body.confirmed===true}),
    }
    return {ok:true,json:async()=>result}
  })
  const recovery=createCoachDirectRecoveryClient()
  const persona={personaId:'mira'}
  const headers=new Headers(await recovery.headers(persona))
  assert.deepEqual(requests.map(request=>request.action),['prepare-recovery','confirm-recovery'])
  assert.deepEqual(Object.keys(requests[0]).sort(),['action','personaId','sessionId'])
  assert.deepEqual(Object.keys(requests[1]).sort(),['action','challenge','confirmed','personaId','sessionId'])
  assert.equal(requests[0].sessionId,requests[1].sessionId)
  const scope=directCoachRecoveryScope(headers,persona)
  const proof=headers.get('x-hh-coach-recovery')
  assert.equal(requireDirectCoachRecovery(scope,proof,auth),true)
  for(const changed of [{personaId:'max'},{courseSessionId:'introductory'}]){
    assert.throws(()=>requireDirectCoachRecovery({...scope,...changed},proof,auth),/COACH_RECOVERY_REQUIRED/)
  }
  assert.throws(()=>requireDirectCoachRecovery(scope,proof,{...auth,actor:{...auth.actor,id:'different-owner'}}),/COACH_RECOVERY_REQUIRED/)
})
test('a rejected express start challenge leaves no token authorization and precedes minting',async t=>{
  const transport=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
  const enter=transport.slice(transport.indexOf('async function connectExpressRelay('),transport.indexOf('async function connectAcquaintanceRelay('))
  assert.ok(enter.indexOf('await r.getRecoveryHeaders')>=0&&enter.indexOf('connectClarityBrowserRelay')>enter.indexOf('await r.getRecoveryHeaders'))
  const server=readFileSync(new URL('../lib/app/coach-express-relay.js',import.meta.url),'utf8')
  const guard=server.indexOf('requireDirectCoachRecovery({sessionId')
  assert.ok(guard>=0&&server.indexOf('await takeExpressConnection')>guard)
  const calls=[]
  t.mock.method(globalThis,'fetch',async(url,{body})=>{
    calls.push([url,JSON.parse(body).action])
    return {ok:false,json:async()=>({error:'COACH_RECOVERY_REQUIRED'})}
  })
  await assert.rejects(createCoachDirectRecoveryClient().headers({personaId:'mira'}),/COACH_RECOVERY_REQUIRED/)
  assert.deepEqual(calls,[['/api/app/my-coach/session','prepare-recovery']])
})
