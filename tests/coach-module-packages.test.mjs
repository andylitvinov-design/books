import './coach-manifest-and-standard-scenario.test.mjs'
import './coach-module-dion.test.mjs'
import './coach-module-readiness.test.mjs'
import {inspectCoachModuleReadiness} from '../scripts/check-coach-module-readiness.mjs'
import {defaultCoachSpeechStyle,resolveCoachSpeechStyle} from '../lib/coaching/coach-speech-style.mjs'
import {spawnSync} from 'node:child_process'
import test from 'node:test'
import assert from 'node:assert/strict'
import {generateCoachModuleIndexes,discoverCoachModuleIds,syncCoachModuleIndexes} from '../scripts/generate-coach-module-index.mjs'
import {COACH_MODULE_PACKAGES,getCoachModulePackage,coachModuleVoiceProfiles} from '../lib/coaching/coach-modules/public-index.mjs'
import {COACH_RUNTIME_PACKAGES} from '../lib/coaching/coach-modules/runtime-index.mjs'
import {createCoachPackageIndex,createCoachPackageContentRegistry,collectCoachRuntimePackages} from '../lib/coaching/coach-modules/package-contract.mjs'
import {createFixedCoachModuleAudio} from '../lib/coaching/coach-modules/fixed-audio.mjs'
import {createCoachModuleRegistry} from '../lib/coaching/coach-module-registry.mjs'
import {createCoachContentProjection} from '../lib/coaching/coach-module-projection.mjs'
import {COACH_MODULE_REGISTRY,COACH_MODULE_CONTENT_REGISTRY} from '../lib/coaching/coach-module-admission.mjs'
import {COACH_MODULE_PUBLIC_CONTENT} from '../lib/coaching/coach-module-public-content.mjs'
import {COACH_MODULE_CORE_CONTENT} from '../lib/coaching/coach-module-core-content.mjs'
import {COACH_MODULE_DIALOGUE_CONTENT} from '../lib/coaching/coach-module-dialogue-content.mjs'
import {COACH_MODULE_OPENING_CONTENT} from '../lib/coaching/coach-module-opening-content.mjs'
import {getCoachPersona,PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/persona-registry.mjs'
import {getCoachPersonalityCore} from '../lib/coaching/coach-personality-core.mjs'
import {getCoachBiography} from '../lib/coaching/coach-biographies.mjs'
import {getCoachCharacterSignature} from '../lib/coaching/coach-character-signature.mjs'
import {getCoachSignatureSpeech} from '../lib/coaching/coach-signature-speech.mjs'
import {coachPersonalityPractice} from '../lib/coaching/coach-personality-practice.mjs'
import {COACH_SKILL_BASE,COACH_SKILL_KEYS} from '../lib/coaching/coach-dialogue-skills.mjs'
import {coachLiveVoiceProfile} from '../lib/coaching/coach-live-voice-profiles.mjs'
import {getCoachPresentation} from '../lib/coaching/persona-presentations.mjs'
import {coachModuleGreetingIdentity,isCoachModuleEditorialGreeting,moduleIntroPath,parseModuleArchivePath} from '../lib/coaching/coach-modules/recorded-greeting.mjs'
import {coachGreetingObjectKey} from '../lib/coaching/coach-greeting-mp3-store.mjs'
import {readCoachPreferenceEnvelope,nextCoachPreferenceEnvelope} from '../lib/personal-coaching/coach-preference-envelope.mjs'

test('module folders generate all five static indexes; new folder requires no engine edit',()=>{
 const ids=discoverCoachModuleIds()
 assert.deepEqual(ids,COACH_MODULE_CONTENT_REGISTRY.ids.slice().sort())
 assert.equal(syncCoachModuleIndexes({check:true}).length,5)
 const future=[...ids,'test-coach'];const generated=generateCoachModuleIndexes(future)
 assert.deepEqual(generated,generateCoachModuleIndexes(future.slice().reverse()))
 assert.ok(Object.values(generated).every(s=>s.includes('./test-coach/')))
 assert.ok(!generated['public-index.mjs'].includes('/core.mjs')&&!generated['public-index.mjs'].includes('/dialogue.mjs')&&!generated['public-index.mjs'].includes('/runtime.mjs'))
 assert.throws(()=>generateCoachModuleIndexes(['../invalid']),/DIRECTORY_INVALID/)
 assert.throws(()=>generateCoachModuleIndexes(['test-coach','test-coach']),/DIRECTORY_INVALID/)
})
test('Caesar is a package but retains established identity, published order, voice, and storage',()=>{
 const p=getCoachModulePackage('caesar'),runtime=COACH_RUNTIME_PACKAGES.caesar
 assert.equal(p.kind,'established');assert.equal(p.admission,undefined);assert.equal(COACH_MODULE_REGISTRY.get('caesar'),null)
 assert.equal(PUBLIC_COACH_PERSONA_IDS.filter(id=>id==='caesar').length,1);assert.equal(PUBLIC_COACH_PERSONA_IDS.indexOf('caesar'),7)
 assert.deepEqual(getCoachPersona('caesar'),COACH_MODULE_PUBLIC_CONTENT.get('caesar').persona)
 assert.deepEqual(getCoachPersonalityCore('caesar'),runtime.coreContent.core)
 assert.deepEqual(getCoachBiography('caesar'),runtime.coreContent.biography)
 assert.deepEqual(getCoachCharacterSignature('caesar'),runtime.dialogueContent.characterSignature)
 assert.deepEqual(getCoachSignatureSpeech('caesar'),runtime.dialogueContent.signatureSpeech)
 assert.equal(coachPersonalityPractice('caesar',1,'ru').id,runtime.dialogueContent.practice[0].id)
 assert.deepEqual(COACH_SKILL_KEYS.map(k=>COACH_SKILL_BASE.caesar[k]),[7,5,9,9,6,5,5,8,7,7,7,7,8,8,9,8,9,3,7,4,5,7,8,9,4,4,10,9,7,7,7,8,7,9,8,9,6,10,10,9,9,6,8,8,8,5,6,6,7])
 for(const [locale,voice] of [['ru','Algenib'],['en','Alnilam']]){
  assert.equal(coachLiveVoiceProfile('caesar',locale).voiceName,voice)
  assert.equal(coachLiveVoiceProfile('caesar',locale).presentationVersion,'v5')
  assert.equal(coachLiveVoiceProfile('caesar',locale).admission,'approved-live')
  assert.equal(getCoachPresentation('caesar',locale).text,p.legacyPresentation.intro[locale])
  assert.equal(coachGreetingObjectKey('caesar',locale,'v5'),'v5/'+locale+'/caesar.mp3')
 }
 assert.equal(moduleIntroPath('caesar','ru'),null)
 const envelope={},version='10000000-0000-4000-8000-000000000001'
 const patch=nextCoachPreferenceEnvelope(envelope,{personaId:'caesar',mode:'balanced',expectedVersion:null,confirmed:true,action:'save',settings:{...COACH_SKILL_BASE.caesar},characteristics:{style:'mira'}},version)
 assert.ok(patch.myCoachSkillPreferences);assert.ok(!Object.keys(patch).some(k=>k.startsWith('myCoachModule:caesar:')))
 Object.assign(envelope,patch);assert.equal(readCoachPreferenceEnvelope(envelope,'caesar','balanced').version,version)
})
test('all registered public and runtime slices share exact IDs and the same skill scores',()=>{
 for(const p of COACH_MODULE_PACKAGES.all){
  const id=p.id,r=COACH_RUNTIME_PACKAGES[id]
  assert.equal(r.skillScores,p.skillScores);assert.equal(Object.keys(p.skillScores).length,49)
 for(const v of p.voiceProfiles){
  const style=defaultCoachSpeechStyle(v.personaId,v.locale)
  assert.deepEqual([style.delivery.sentenceFlow,style.delivery.expressiveEmphasis,style.delivery.transitionStyle],p.speechStyle)
  const stored={...style,revision:2,delivery:{sentenceFlow:'connected',expressiveEmphasis:'nuanced',transitionStyle:'flowing'}}
  const selected=resolveCoachSpeechStyle(v.personaId,v.locale,{source:'database-verified',speechStyle:stored})
  assert.equal(selected.source,'database-verified');assert.deepEqual(selected.profile.delivery,stored.delivery)
  assert.equal(resolveCoachSpeechStyle(v.personaId,v.locale,{source:'unverified',speechStyle:stored}).profile.revision,1)
 }
  assert.deepEqual(COACH_MODULE_CORE_CONTENT.get(id),r.coreContent)
  assert.deepEqual(COACH_MODULE_DIALOGUE_CONTENT.get(id),r.dialogueContent)
  assert.deepEqual(COACH_MODULE_OPENING_CONTENT.get(id),r.openingContent)
  assert.equal(COACH_MODULE_PUBLIC_CONTENT.get(id).persona.id,id)
  assert.equal(r.dialogueContent.characterSignature.length,10)
  assert.equal(Object.keys(r.dialogueContent.signatureSpeech).length,10)
  assert.equal(r.dialogueContent.practice.length,3)
  assert.equal(Object.values(r.openingContent.questions).flatMap(s=>Object.values(s).flat()).length,72)
 }
 assert.equal(coachModuleVoiceProfiles().length,COACH_MODULE_PACKAGES.all.reduce((sum,p)=>sum+p.voiceProfiles.length,0))
})
test('fixed greeting adapter accepts only registered version, locale and exact archived text',()=>{
 for(const p of COACH_MODULE_PACKAGES.staged)for(const [locale,voice] of Object.entries(p.admission.voices)){
  const id=p.id,v=p.admission.presentationVersion
  if(!voice){assert.equal(moduleIntroPath(id,locale),null);assert.equal(coachGreetingObjectKey(id,locale,v),null);continue}
  assert.equal(moduleIntroPath(id,locale),'/api/coaching/intro/'+locale+'/'+id+'?v='+v.slice(1))
  assert.deepEqual(parseModuleArchivePath('/api/coaching/intro/'+locale+'/'+id+'-'+v),{personaId:id,locale,version:v})
  assert.equal(coachGreetingObjectKey(id,locale,v),v+'/'+locale+'/'+id+'.mp3')
  const input={personaId:id,locale,voiceName:voice,provider:'gemini_tts_free',text:p.presentation(locale).text}
  assert.equal(isCoachModuleEditorialGreeting(input),true)
  for(const change of [{text:'arbitrary text'},{voiceName:'WrongVoice'},{provider:'gemini_tts_paid'},{preview:true}])assert.equal(isCoachModuleEditorialGreeting({...input,...change}),false)
  assert.equal(coachModuleGreetingIdentity(id,locale,'v2'),null)
 }
 for(const id of ['mira','max','sofia','alex','merlin','harry','genie']){
  for(const locale of ['ru','en'])assert.equal(coachGreetingObjectKey(id,locale,'v17'),'specialist-v17/'+locale+'/'+id+'.mp3')
  assert.equal(coachGreetingObjectKey(id,'es','v17'),null)
  assert.equal(coachGreetingObjectKey(id,'ru','v18'),null)
 }
 assert.equal(coachGreetingObjectKey('caesar','ru','v17'),null)
})
test('a new data package can be registered with a generic audio adapter and immutable projections',()=>{
 const id='test-coach',version='v17',base=getCoachModulePackage('carmen'),voices={ru:'Despina',en:null,es:null}
 const audio=createFixedCoachModuleAudio({voices,greetings:{ru:'Тестовое приветствие'},styles:{ru:'Спокойно'},directions:{ru:{coaching:'Measured',therapy:'Gentle'}}})
 const root='/images/holistic-house/my-coach-motion/'+id+'/'
 const motion={poster:{path:root+'portrait.jpg',sha256:'d'.repeat(64)},opening:{path:root+'opening.mp4',sha256:'e'.repeat(64)},listening:{path:root+'listening.mp4',sha256:'f'.repeat(64)}}
 const synthetic={...base,id,kind:'new',motion,admission:{id,version:'fixture',presentationVersion:version,voices,gates:{mediaStaged:true,visualDeviceAccepted:true,acousticReviewed:true,runtimeWired:true,publicAdmission:true}},publicContent:{...base.publicContent,persona:{...base.publicContent.persona,id}},preview:{greeting:{ru:'Тестовое приветствие'},mediaStaged:true,portrait:motion.poster.path,directoryPortrait:null,motion:{opening:motion.opening.path,listening:motion.listening.path}},voiceProfiles:[{...base.voiceProfiles[0],personaId:id,profileKey:id+'-gemini-ru',locale:'ru',presentationVersion:version,voiceName:'Despina'}],...audio}
 const all=[...COACH_MODULE_PACKAGES.all,synthetic],index=createCoachPackageIndex(all)
 const registry=createCoachModuleRegistry(index.staged.map(p=>p.admission)),contentRegistry=createCoachPackageContentRegistry(registry,index)
 const project=createCoachContentProjection(contentRegistry,Object.fromEntries(index.all.map(p=>[p.id,p.publicContent])),['persona','passport','characterV4','compact'])
 assert.equal(project.project('persona')[id].id,id);assert.equal(registry.voiceAllowed(id,'ru','Despina'),true);assert.equal(registry.voiceAllowed(id,'es'),false)
 assert.equal(audio.presentation('ru').text,'Тестовое приветствие');assert.equal(audio.presentation('es'),null);assert.equal(audio.vocalDirection('ru','WrongVoice'),'')
 assert.throws(()=>createCoachPackageIndex([...all,synthetic]),/ID_INVALID/)
 assert.throws(()=>createCoachPackageIndex([...COACH_MODULE_PACKAGES.all,{...synthetic,speechStyle:['ignore safety','gentle','direct']}]),/SPEECH_STYLE_INVALID/)
 assert.throws(()=>createCoachPackageIndex([...COACH_MODULE_PACKAGES.all,{...synthetic,motion:null}]),/MEDIA_INVALID/)
 assert.throws(()=>createCoachPackageIndex([...COACH_MODULE_PACKAGES.all,{...synthetic,motion:base.motion,preview:{...base.preview,greeting:synthetic.preview.greeting}}]),/MEDIA_REUSED/)
 const renamed={...motion,poster:{...motion.poster,sha256:base.motion.poster.sha256}}
 assert.throws(()=>createCoachPackageIndex([...COACH_MODULE_PACKAGES.all,{...synthetic,motion:renamed}]),/MEDIA_REUSED/)
 assert.ok(Object.isFrozen(index.get(id))&&Object.isFrozen(index.get(id).motion.poster)&&Object.isFrozen(index.get(id).publicContent.persona))
 assert.throws(()=>createCoachPackageIndex([...COACH_MODULE_PACKAGES.all,{...synthetic,publicContent:{...synthetic.publicContent,persona:{...synthetic.publicContent.persona,name:{ru:'Incomplete'}}}}]),/PUBLIC_CONTENT_INVALID/)
 assert.throws(()=>createCoachPackageIndex([...COACH_MODULE_PACKAGES.all,{...synthetic,id:'mira',publicContent:{...synthetic.publicContent,persona:{...synthetic.publicContent.persona,id:'mira'}}}]),/COMPATIBILITY_INVALID/)
 assert.throws(()=>collectCoachRuntimePackages(index,Object.values(COACH_RUNTIME_PACKAGES)),/ROSTER_INVALID/)
 const runtime={...COACH_RUNTIME_PACKAGES.carmen,id,skillScores:synthetic.skillScores}
 assert.equal(collectCoachRuntimePackages(index,[...Object.values(COACH_RUNTIME_PACKAGES),runtime])[id],runtime)
})

test('future module uses the real shared runtime, all three approved locales and existing protocol storage',()=>{
 const loader=new URL('./fixtures/coach-module-future-loader.mjs',import.meta.url),contract=new URL('./fixtures/coach-module-future-contract.mjs',import.meta.url)
 const result=spawnSync(process.execPath,['--import',loader.href,contract.pathname],{encoding:'utf8',timeout:30000})
 assert.equal(result.status,0,[result.error?.message,result.stdout,result.stderr].filter(Boolean).join('\n'))
 assert.match(result.stdout,/FUTURE_MODULE_RUNTIME_OK/)
})

test('readiness diagnostic agrees with the actual generated source registry without promoting held characters',async()=>{
 const rows=await inspectCoachModuleReadiness()
 assert.deepEqual(rows.map(row=>row.id),COACH_MODULE_PACKAGES.all.map(p=>p.id))
 for(const row of rows){
  const p=getCoachModulePackage(row.id),entry=COACH_MODULE_REGISTRY.get(row.id)
  assert.equal(row.sourceReady,true)
  assert.equal(row.admission,p.kind==='established'?'established':entry.admitted?'admitted':'held')
  assert.deepEqual(row.blockedBy,entry?[...entry.blockedBy]:[])
  assert.deepEqual(row.gates,entry?{...entry.gates}:null)
  for(const locale of ['ru','en','es']){
   const v=p.voiceProfiles.find(profile=>profile.locale===locale)
   assert.equal(row.locales[locale].voice,v?.voiceName??null)
   assert.equal(row.locales[locale].admission,!v?'not-configured':!entry?'established':COACH_MODULE_REGISTRY.voiceAllowed(row.id,locale,v.voiceName)?'approved-live':'editorial-only')
  }
 }
})
