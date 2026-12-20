import test from 'node:test'
import assert from 'node:assert/strict'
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
