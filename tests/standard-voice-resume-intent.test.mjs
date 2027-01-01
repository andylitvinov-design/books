import {registeredCoachAccount} from '../lib/app/coach-practice-access.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const host=read('components/my-coach-live-dialogue.jsx'),server=read('lib/app/my-coach-protocol-drafts.js'),route=read('app/api/app/my-coach/draft/route.js')
const slice=(s,start,end)=>s.slice(s.indexOf(start),s.indexOf(end,s.indexOf(start)))
test('explicit standard module voice choice survives both saved-draft entry paths',()=>{
 assert.match(host,/if\(saved\)\{void restorePrivateDraft\(saved,null,intent.startVoice===true&&Boolean\(standardScenarioTopic\(id\)\)\)/)
 const confirm=slice(host,'async function confirmFreshSession','async function acceptRelaxIntent')
 assert.ok(confirm.includes('if(voiceFirst&&!startVoice)return'))
 assert.ok(confirm.indexOf("if(voiceFirst&&!startVoice)return")<confirm.indexOf('if(saved){await restorePrivateDraft'))
 assert.match(confirm,/restorePrivateDraft\(saved,null,startVoice&&voiceFirst\)/)
})
test('voice-only recovery keeps the exact choice through prepare, decision and receipt',()=>{
 const s=slice(host,'async function restorePrivateDraft','function beginRestoredConversation')
 assert.match(s,/const voiceOnly=selection\?draftRecovery\?\.requireStandardVoice===true:requireVoice===true/)
 assert.match(s,/action:'prepare-resume'[^\n]*\.\.\.voiceScope/)
 assert.match(s,/setDraftRecovery\(\{owner,item,recovery,requireStandardVoice:voiceOnly\}\)/)
 assert.match(s,/\.\.\.scope,\.\.\.voiceScope,recoveryMode:selection/)
 assert.ok(s.indexOf("if(voiceOnly&&result?.standardVoiceResume!==true)throw")<s.indexOf('greetingEntered.current=true'))
 assert.match(s,/if\(voiceOnly\)setFreshRecovery\([^\n]*standardVoiceDraftUnavailable:true/)
 assert.match(host,/!freshRecovery.standardVoiceDraftUnavailable&&<button type="button" onClick=\{\(\)=>retryFreshRecovery/)
})
test('server checks historical voice grant before proof or mutation and binds it to the recovery scope',()=>{
 const s=slice(server,'export async function resumeCoachDraftInTransaction','export async function standardModuleResumeEligible')
 assert.match(s,/if\(input.requireStandardVoice!==undefined&&!requireStandardVoice\)throw invalid\(\)/)
 const guard=s.indexOf("if(requireStandardVoice&&!await standardModuleResumeEligible")
 assert.ok(guard>0&&guard<s.indexOf('if(preparing){')&&guard<s.indexOf('update app_private.my_coach_protocol_drafts'))
 assert.match(s,/\.\.\.\(requireStandardVoice\?\['require-standard-voice'\]:\[\]\)/)
 assert.match(s,/if\(requireStandardVoice&&!standardVoiceResume\)throw new AppError\('STANDARD_MODULE_LIVE_UNAVAILABLE',409\)/)
 assert.match(route,/input.action==='prepare-resume'[^\n]*'requireStandardVoice'/)
 assert.match(route,/input.action==='resume'[^\n]*'requireStandardVoice'/)
})
test('actual historical eligibility rejects ordinary text, exhausted, private, disabled and wrong locale without changing quota',async()=>{
 const source=slice(server,'async function standardModuleResumeEligible','// This is used only with an active owner draft')
 const fn=Function('process','registeredCoachAccount','standardScenarioTopic','COACH_PROFILE_ARCHIVE_FIELDS','coachDraftLogicalTime',source+';return standardModuleResumeEligible')
 const env={HH_MY_COACH_STANDARD_MODULE_LIVE_ENABLED:'true'},actor={id:'fixture',claims:{sub:'fixture',session_id:'session',role:'authenticated'},isAnonymous:false}
 const check=fn({env},registeredCoachAccount,id=>['tarot','new_year','boundaries'].includes(id),['profileArchive'],d=>d.logicalTime)
 for(const id of ['tarot','new_year','boundaries']){
  const draft={id:'draft',courseSessionId:id,protocol:{templateVersion:'v1',locale:'ru'}},template={sessionId:id,templateVersion:'v1'}
  const db=(leases,seconds)=>({query:async(sql,args)=>{assert.match(sql,/select count\(\*\)/);assert.deepEqual(args,['fixture','draft']);return {rows:[{leases,seconds}]}}})
  assert.equal(await check(db(1,20),actor,draft,template),true)
  assert.equal(await check(db(0,0),actor,draft,template),false)
  assert.equal(await check(db(1,1200),actor,draft,template),false)
  assert.equal(await check(db(1,20),{...actor,id:'different'},draft,template),false)
  for(const bad of [{...draft,courseGate:{}},{...draft,privateProfileV3Requested:true},{...draft,logicalTime:{status:'time_limit'}},{...draft,protocol:{...draft.protocol,locale:'es'}},{...draft,protocol:{...draft.protocol,profileArchive:{}}}])assert.equal(await check(db(1,20),actor,bad,template),false)
  env.HH_MY_COACH_STANDARD_MODULE_LIVE_ENABLED='false';assert.equal(await check(db(1,20),actor,draft,template),false);env.HH_MY_COACH_STANDARD_MODULE_LIVE_ENABLED='true'
 }
})

test('a deliberate new voice session keeps old draft and passes the existing fresh admission path',()=>{
 const offer=slice(host,'function offerFreshSession','function nativeRecoveryReady')
 assert.match(offer,/const voiceFresh=options.freshStandardVoice===true&&intent.startVoice===true&&intent.kind==='course'/)
 assert.match(offer,/!channelEntry&&!courseRunId&&!businessRunId&&!options.privateProfile&&!options.requireContinue&&standardVoiceOffer/)
 assert.match(offer,/const freshModule=smartFresh\|\|voiceFresh/)
 assert.match(offer,/const saved=!freshOrdinary&&!freshModule/)
 assert.match(host,/data-coach-new-standard-voice onClick=\{event=>\{if\(event.nativeEvent.isTrusted\)offerFreshSession/)
 assert.match(host,/freshStandardVoice:true,intent:\{accountId:protocolOwnerRef.current,personaId,courseRunId:null,courseSessionId:freshRecovery.id,kind:'course',startVoice:true,autoEnterModule:false\}/)
})
