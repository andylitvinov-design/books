import {acceptStagedAuditionToken} from '../lib/coaching/staged-audition-response.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
import {compileCoachModuleManifest} from '../scripts/compile-coach-module-manifest.mjs'
import {getCoachModulePackage} from '../lib/coaching/coach-modules/public-index.mjs'
import {COACH_RUNTIME_PACKAGES} from '../lib/coaching/coach-modules/runtime-index.mjs'
import {createCoachModuleRegistry} from '../lib/coaching/coach-module-registry.mjs'
const manifest=JSON.parse(readFileSync(new URL('../lib/coaching/coach-modules/diana/module.json',import.meta.url),'utf8'))
test('Diana has a distinct complete held source module, with no public or native voice release',()=>{
 const p=getCoachModulePackage('diana'),r=COACH_RUNTIME_PACKAGES.diana
 assert.equal(p.id,'diana'); assert.notEqual(p.id,'dion'); assert.notEqual(p.id,'carmen')
 assert.equal(p.publicContent.compact.quote.ru,'Влюблённая в жизнь.')
 assert.match(p.publicContent.passport.archetype.ru,/Невинный.*Артемида.*Афродита.*Амазонка/)
 assert.equal(Object.keys(p.skillScores).length,49); assert.equal(r.coreContent.biography.events.length,4)
 assert.equal(r.dialogueContent.characterSignature.length,10); assert.equal(r.dialogueContent.practice.length,3)
 assert.equal(Object.values(r.openingContent.questions).flatMap(x=>Object.values(x).flat()).length,72)
 assert.ok(Object.values(p.admission.gates).every(v=>v===false)); assert.equal(p.motion,null)
 assert.ok(p.voiceProfiles.every(v=>v.admission==='editorial-only'&&v.acousticStatus==='provisional-not-measured'))
 assert.equal(p.admission.voices.es,null)
 const reg=createCoachModuleRegistry([p.admission]); assert.equal(reg.isAdmitted('diana'),false); assert.equal(reg.voiceAllowed('diana','ru','Zephyr'),false); assert.equal(reg.voiceAllowed('diana','en','Zephyr'),false)
 assert.equal(p.ownerAudition,true)
 assert.equal(p.admission.voiceRelease,undefined)
})
test('Diana generated files exactly reproduce the declarative source',()=>{
 const files=compileCoachModuleManifest(manifest,'diana'); for(const [n,body] of Object.entries(files))assert.equal(readFileSync(new URL('../lib/coaching/coach-modules/diana/'+n,import.meta.url),'utf8'),body)
})

test('Diana owner audition is opt-in and cannot unlock ordinary sessions',async()=>{
 const {stagedCoachAuditionDescriptor,readStagedCoachAuditionEntry,stagedCoachAuditionSetup}=await import('../lib/coaching/staged-coach-audition.mjs')
 for(const locale of ['ru','en']){
  const d=stagedCoachAuditionDescriptor('diana',locale);assert.equal(d.voiceName,'Zephyr');assert.equal(d.personaId,'diana')
  const entry={type:'hh_staged_coach_audition_enter',accountId:'owner',personaId:'diana',locale,adult:true,nonpersonalOnly:true,voiceConsent:true}
  assert.throws(()=>readStagedCoachAuditionEntry(JSON.stringify(entry),'other'))
  assert.throws(()=>readStagedCoachAuditionEntry(JSON.stringify({...entry,voiceConsent:false}),'owner'))
  const selection=readStagedCoachAuditionEntry(JSON.stringify(entry),'owner');assert.equal(selection.personaId,'diana');const setup=stagedCoachAuditionSetup(selection);assert.ok(setup.systemInstruction)
  assert.equal(setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Zephyr')
 }
 assert.equal(stagedCoachAuditionDescriptor('diana','es'),null)
 assert.throws(()=>compileCoachModuleManifest({...manifest,ownerAudition:'true'},'diana'),/owner audition/)
 const {ownerAudition,...without}=manifest;assert.ok(!compileCoachModuleManifest(without,'diana')['public.mjs'].includes('"ownerAudition"'))
})

test('Diana appears in every localized editorial directory, with exact static assets and no motion or public voice',async()=>{
 const {editorialCoachPreviews}=await import('../lib/coaching/editorial-coach-previews.mjs')
 const {COACH_MODULE_REGISTRY}=await import('../lib/coaching/coach-module-admission.mjs')
 const {inspectCoachModuleMedia}=await import('../scripts/coach-module-media-readiness.mjs')
 const p=getCoachModulePackage('diana');const verified=await inspectCoachModuleMedia(p)
 assert.equal(verified.status,'missing-motion');assert.equal(verified.assets.length,2);assert.ok(verified.assets.every(a=>a.status==='verified'))
 for(const locale of ['ru','en','es']){
  const preview=editorialCoachPreviews(locale).find(row=>row.id==='diana')
  assert.ok(preview);assert.equal(preview.name,p.publicContent.persona.name[locale]);assert.equal(preview.portrait,p.preview.staticMedia.poster.path);assert.equal(preview.directoryPortrait,p.preview.staticMedia.directory.path);assert.equal(preview.motion,null);assert.equal(COACH_MODULE_REGISTRY.voiceAllowed('diana',locale),false)
 }
 assert.equal(COACH_MODULE_REGISTRY.isAdmitted('diana'),false)
})

test('the exact approved Russian recording plays as fixed editorial media, not live admission',async()=>{
 const {createHash}=await import('node:crypto')
 const {editorialCoachPreviews}=await import('../lib/coaching/editorial-coach-previews.mjs')
 const {editorialCoachArchivePath}=await import('../lib/coaching/editorial-coach-archive.mjs')
 const {coachIntroAudioPath}=await import('../lib/personal-coaching/direct-coach-intro-audio.mjs')
 const {getPublicCoachProfile}=await import('../lib/coaching/coach-profile-data.mjs')
 const {PUBLIC_COACH_PERSONA_IDS}=await import('../lib/coaching/public-persona-ids.mjs')
 const path='/audio/coaches/diana/ru-intro-v1.mp3'
 const bytes=readFileSync(new URL('../public'+path,import.meta.url))
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'14d2aabc8ad72d55e868532ecaeb59b4c734ea93b02e09e43a31f1bb991cd4e6')
 for(const locale of ['ru','en','es']){
  const preview=editorialCoachPreviews(locale).find(p=>p.id==='diana')
  const profile=getPublicCoachProfile(locale,'diana')
  const intro=coachIntroAudioPath('diana',locale)
  assert.equal(preview.audio,locale==='ru'?path:editorialCoachArchivePath('diana',locale))
  assert.equal(profile.presentationAudioHref,locale==='ru'?path:intro?intro+'&archive=1':null)
  assert.equal(profile.admitted,false)
  assert.equal(profile.talkHref,null)
  assert.equal(profile.chatHref,null)
 }
 assert.ok(!PUBLIC_COACH_PERSONA_IDS.includes('diana'))
 assert.notEqual(getPublicCoachProfile('ru','carmen').presentationAudioHref,path)
})

test('Diana editorial notes consistently name the separately held Zephyr audition',()=>{
  for(const path of ['../lib/coaching/coach-modules/diana/module.json','../lib/coaching/coach-modules/diana/core.mjs','../docs/coaching/DIANA_COACH_WILD_INNOCENCE_20261212.md']){
   const source=readFileSync(new URL(path,import.meta.url),'utf8')
   assert.match(source,/Zephyr/)
   assert.doesNotMatch(source,/Achernar/)
  }
 })


test('the closed Diana and Studio auditions start audio on one tap and forward the first spoken answer',async()=>{
 const source=readFileSync(new URL('../components/staged-coach-audition.jsx',import.meta.url),'utf8')
 const start=source.slice(source.indexOf(' async function start(){'),source.indexOf(' return <main'))
 for(const [locale,studio,withScenario,wrongScenario] of [
  ['ru',false],['en',false],['ru',true],['en',true],['ru',true,true],['en',true,true],['ru',true,true,true],
 ]){
  const finished=[]
  const scenario=withScenario?{id:'fictional-scenario',revision:7,sessionId:'module_fixture_v1',templateVersion:'fixture-v1'}:null
  const sent=[],events=[],timers=[]
  let now=1000
  const choice=studio
   ?{personaId:'fictional-coach',locale,voiceName:'Zephyr',revision:4,photoVersion:'photo-3'}
   :{personaId:'diana',locale,voiceName:'Zephyr',presentationVersion:'fixture'}
  if(scenario)choice.scenario=scenario
  const studioDraftId=studio?'studio-draft-id':null
  const selectedEndpoint=studio?'/api/admin/my-coach/coaches/audition':'/fixture'
  const track={addEventListener(){},stop(){}}
  const processor={connect(){}}
  class Context {
   resume(){events.push('resume');return Promise.resolve()}
   createMediaStreamSource(){return {connect(){}}}
   createScriptProcessor(){return processor}
   createGain(){return {connect(){},gain:{}}}
  }
  class Player{
   constructor(_context,{onStart,onEnd}){this.onStart=onStart;this.onEnd=onEnd;this.playing=false}
   append(){this.playing=true;this.onStart()}
   drain(){this.playing=false;this.onEnd()}
  }
  class Socket{
   static OPEN=1
   readyState=1
   bufferedAmount=0
   send(value){sent.push(JSON.parse(value))}
  }
  const active={current:null}
  const sandbox={consent:true,selected:choice,active,access:{accountId:'owner'},locale,AbortController,
   studio,studioDraftId,selectedEndpoint,acceptStagedAuditionToken:(token,selected,options)=>acceptStagedAuditionToken(token,selected,{...options,now}),window:{AudioContext:Context},navigator:{mediaDevices:{getUserMedia(){
    events.push('microphone');return Promise.resolve({getAudioTracks:()=>[track]})
   }}},
   prepareCoachIos27LiveDuplex(){},activateCoachIos27LiveDuplex(){},
   fetch:async(_endpoint,options)=>{
    events.push('admission')
    const body=JSON.parse(options.body)
    assert.equal(_endpoint,selectedEndpoint)
    if(studio){
     assert.equal(body.draftId,studioDraftId);assert.equal(body.revision,choice.revision)
     assert.equal(Object.hasOwn(body,'voiceName')||Object.hasOwn(body,'personaId'),false)
     assert.deepEqual(body.scenario,scenario?{id:scenario.id,revision:scenario.revision}:undefined)
    }else assert.equal(body.personaId,'diana')
    assert.equal(body.locale,locale);assert.equal(body.nonpersonalOnly,true)
    return {ok:true,json:async()=>({schema:'HH_OWNER_NATIVE_DIRECT_V1',model:'fixture-live',audition:wrongScenario?{...choice,scenario:{...scenario,revision:8}}:choice,voiceName:'Zephyr',token:'fixture',expiresAtMs:now+270000,connectUntilMs:now+30000,sessionSeconds:180})}
   },
   GeminiLivePcmPlayer:Player,GeminiLivePcmResampler:class{push(){return [1]}},
   GeminiLiveSpeakerGuard:class{protect(){} blocks(_now,playing){return playing}},
   geminiLiveSocketUrl:()=>'/fixture',geminiOwnerPracticeSetup:()=>({setup:true}),
   geminiLiveStartMessage:()=>({start:true}),readGeminiLiveServerMessage:value=>value,
   geminiLivePcmMessage:()=>({microphone:true}),WebSocket:Socket,
   clearTimeout(){},setTimeout:(_fn,ms)=>timers.push(ms),performance:{now:()=>now},Date:{now:()=>now},
   setPhase:phase=>events.push(phase),setError(){},finish:(_r,_phase,error)=>finished.push(error),
  }
  const run=runInNewContext(start+'\nstart',sandbox)
  const launching=run()
  assert.deepEqual(events,['microphone','resume','microphone'])
  await launching
  const r=active.current
  if(wrongScenario){
   assert.deepEqual(finished,['IDENTITY_MISMATCH'])
   assert.equal(r.socket,undefined)
   continue
  }
  assert.deepEqual(finished,[])
  const mic=()=>processor.onaudioprocess({inputBuffer:{getChannelData:()=>new Float32Array(128)}})
  r.socket.onopen()
  r.socket.onmessage({data:{setupComplete:true,audio:[]}})
  mic()
  assert.deepEqual(sent,[{setup:true},{start:true}])
  now+=2500
  r.socket.onmessage({data:{audio:['pcm'],turnComplete:true}})
  assert.deepEqual(timers,[12000,15000,15000,177500],'the opening counts toward the original three-minute audition')
  mic()
  assert.equal(sent.length,2)
  r.player.drain()
  mic()
  assert.deepEqual(sent.at(-1),{microphone:true})
  assert.deepEqual(events,['microphone','resume','microphone','connecting','admission','speaking','ready'])
 }
})
