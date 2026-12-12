import test from 'node:test'
import assert from 'node:assert/strict'
import {getCoachModulePackage} from '../lib/coaching/coach-modules/public-index.mjs'
import {COACH_MODULE_REGISTRY} from '../lib/coaching/coach-module-admission.mjs'
import {COACH_RUNTIME_PACKAGES} from '../lib/coaching/coach-modules/runtime-index.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
test('Dion voice is owner-approved while motion and physical acceptance remain held',()=>{
 const p=getCoachModulePackage('dion'),r=COACH_RUNTIME_PACKAGES.dion
 assert.equal(p.id,'dion');assert.equal(p.kind,'new')
 assert.equal(r.skillScores,p.skillScores);assert.equal(Object.keys(p.skillScores).length,49)
 assert.equal(p.motion,null);assert.equal(p.preview.mediaStaged,false)
 assert.ok(Object.values(p.admission.gates).every(v=>v===false))
 assert.equal(COACH_MODULE_REGISTRY.isAdmitted('dion'),true)
 assert.equal(COACH_MODULE_REGISTRY.get('dion').motionAdmitted,false)
 assert.ok(PUBLIC_COACH_PERSONA_IDS.includes('dion'))
 for(const locale of ['ru','en','es'])assert.equal(COACH_MODULE_REGISTRY.voiceAllowed('dion',locale),locale!=='es')
 assert.equal(p.admission.voices.es,null)
 assert.equal(p.presentation('es'),null)
 assert.ok(p.voiceProfiles.every(v=>v.admission==='editorial-only'&&v.acousticStatus==='provisional-not-measured'))
 const qs=Object.values(r.openingContent.questions).flatMap(row=>Object.values(row).flat())
 assert.equal(qs.length,72);assert.equal(new Set(qs).size,72)
 assert.ok(qs.every(q=>q.endsWith('?')&&q.length<=230))
 assert.equal(r.dialogueContent.characterSignature.length,10);assert.equal(r.dialogueContent.practice.length,3)
})

import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {editorialCoachPreviews} from '../lib/coaching/editorial-coach-previews.mjs'
import {coachModuleStaticMedia,coachModuleMotionMedia} from '../lib/coaching/coach-module-media.mjs'
import {COACH_MODULE_PACKAGES} from '../lib/coaching/coach-modules/public-index.mjs'
import {createCoachPackageIndex} from '../lib/coaching/coach-modules/package-contract.mjs'
test('Dion static resources are exact and never unlock unverified motion',()=>{
 const p=getCoachModulePackage('dion')
 const assets=[{"path":"/images/holistic-house/my-coach-motion/dion/dion-anchor-v2.webp","sha256":"3174f858cf33b6e91a877c42bd7dd177cec148587bf63859aa3d2f3f02280581","bytes":397100},{"path":"/images/holistic-house/my-coach-motion/dion/dion-dialogue-v2.webp","sha256":"33205810acc60fb5bf1a2f360e832dc33e4ac75926d760d0bca7c05e268691fc","bytes":311604},{"path":"/images/holistic-house/my-coach-motion/dion/dion-directory-456-v2.webp","sha256":"c170fb721c6edc324e270118d43258f43bc04f64264f56a823d6de678d5e57f5","bytes":42986}]
 for(const a of assets){const bytes=readFileSync(new URL('../public'+a.path,import.meta.url));assert.equal(bytes.length,a.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256)}
 assert.deepEqual(p.preview.staticMedia.poster,{path:assets[0].path,sha256:assets[0].sha256})
 assert.deepEqual(p.preview.staticMedia.directory,{path:assets[2].path,sha256:assets[2].sha256})
 assert.equal(coachModuleStaticMedia('dion').poster,assets[0].path);assert.equal(coachModuleStaticMedia('dion').directoryPortrait,assets[2].path);assert.equal(coachModuleMotionMedia('dion'),null)
 for(const locale of ['ru','en','es']){const row=editorialCoachPreviews(locale,[]).find(r=>r.id==='dion');assert.equal(row.portrait,assets[0].path);assert.equal(row.directoryPortrait,assets[2].path);assert.equal(row.motion,null);assert.ok(!editorialCoachPreviews(locale).some(r=>r.id==='dion'))}
 const other=COACH_MODULE_PACKAGES.all.filter(x=>x.id!=='dion')
 assert.throws(()=>createCoachPackageIndex([...other,{...p,preview:{...p.preview,staticMedia:{...p.preview.staticMedia,poster:{path:'https://example.com/a.webp',sha256:assets[0].sha256}}}}]),/STATIC_MEDIA_INVALID/)
})

import {coachModuleGreetingIdentity,coachModuleArchiveIdentity,isCoachModuleEditorialGreeting,moduleIntroPath,parseModuleArchivePath} from '../lib/coaching/coach-modules/recorded-greeting.mjs'
import {coachGreetingObjectKey,saveCoachGreetingOnce} from '../lib/coaching/coach-greeting-mp3-store.mjs'
test('Dion v18 uses the approved short copy and preserves v17 as read-only',async()=>{
 const p=getCoachModulePackage('dion')
 const expected={"en":"Hi! I'm Dion. So, what are you craving? Love? Freedom? Adventure? Or just a taste for life again?","ru":"Привет! Я Дион. Ну что, чего тебе хочется? Любви? Свободы? Приключений? Или просто снова почувствовать вкус к жизни?","es":"¡Hola! Soy Dion. Y bien, ¿qué te apetece? ¿Amor? ¿Libertad? ¿Aventuras? ¿O simplemente volver a saborear la vida?"}
 assert.equal(p.admission.presentationVersion,'v18')
 for(const locale of ['ru','en','es']){
  assert.equal(editorialCoachPreviews(locale,[]).find(row=>row.id==='dion').greeting,expected[locale])
  assert.ok(expected[locale].length<=125)
 }
 for(const locale of ['ru','en']){
  assert.equal(p.presentation(locale).text,expected[locale])
  assert.equal(p.presentation(locale).approvedVoice,'Rasalgethi')
  assert.equal(moduleIntroPath('dion',locale),'/api/coaching/intro/'+locale+'/dion?v=18')
  assert.equal(coachModuleGreetingIdentity('dion',locale,'v17'),null)
  assert.equal(coachModuleArchiveIdentity('dion',locale,'v17').voiceName,'Rasalgethi')
  for(const version of ['v17','v18']){
   assert.equal(coachGreetingObjectKey('dion',locale,version),version+'/'+locale+'/dion.mp3')
   assert.deepEqual(parseModuleArchivePath('/api/coaching/intro/'+locale+'/dion-'+version),{personaId:'dion',locale,version})
  }
  const input={personaId:'dion',locale,voiceName:'Rasalgethi',provider:'gemini_tts_free',text:expected[locale]}
  assert.equal(isCoachModuleEditorialGreeting(input),true)
  assert.equal(isCoachModuleEditorialGreeting({...input,text:'Old greeting'}),false)
  await assert.rejects(saveCoachGreetingOnce({},'dion',locale,new Uint8Array(2048),()=>{throw Error('unexpected storage write')},'v17'),/ARCHIVE_READ_ONLY/)
 }
 for(const version of ['v16','v19','v9999'])assert.equal(coachModuleArchiveIdentity('dion','ru',version),null)
 for(const version of ['v17','v18'])assert.equal(coachGreetingObjectKey('dion','es',version),null)
 assert.equal(coachModuleArchiveIdentity('carmen','ru','v17'),null)
 const other=COACH_MODULE_PACKAGES.all.filter(x=>x.id!=='dion')
 assert.throws(()=>createCoachPackageIndex([...other,{...p,archivedGreetingVoices:{v18:{ru:'Rasalgethi'}}}]),/ARCHIVE_IDENTITY_INVALID/)
 assert.throws(()=>createCoachPackageIndex([...other,{...p,archivedGreetingVoices:{v17:{xx:'Rasalgethi'}}}]),/ARCHIVE_IDENTITY_INVALID/)
})
