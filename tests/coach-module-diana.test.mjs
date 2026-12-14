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
 const reg=createCoachModuleRegistry([p.admission]); assert.equal(reg.isAdmitted('diana'),false); assert.equal(reg.voiceAllowed('diana','ru','Achernar'),false)
 assert.equal(p.ownerAudition,true)
 assert.equal(p.admission.voiceRelease,undefined)
})
test('Diana generated files exactly reproduce the declarative source',()=>{
 const files=compileCoachModuleManifest(manifest,'diana'); for(const [n,body] of Object.entries(files))assert.equal(readFileSync(new URL('../lib/coaching/coach-modules/diana/'+n,import.meta.url),'utf8'),body)
})

test('Diana owner audition is opt-in and cannot unlock ordinary sessions',async()=>{
 const {stagedCoachAuditionDescriptor,readStagedCoachAuditionEntry,stagedCoachAuditionSetup}=await import('../lib/coaching/staged-coach-audition.mjs')
 for(const locale of ['ru','en']){
  const d=stagedCoachAuditionDescriptor('diana',locale);assert.equal(d.voiceName,'Achernar');assert.equal(d.personaId,'diana')
  const entry={type:'hh_staged_coach_audition_enter',accountId:'owner',personaId:'diana',locale,adult:true,nonpersonalOnly:true,voiceConsent:true}
  assert.throws(()=>readStagedCoachAuditionEntry(JSON.stringify(entry),'other'))
  assert.throws(()=>readStagedCoachAuditionEntry(JSON.stringify({...entry,voiceConsent:false}),'owner'))
  const selection=readStagedCoachAuditionEntry(JSON.stringify(entry),'owner');assert.equal(selection.personaId,'diana');assert.ok(stagedCoachAuditionSetup(selection).systemInstruction)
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
