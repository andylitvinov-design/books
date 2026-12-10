import test from 'node:test'
import assert from 'node:assert/strict'
import {getCoachModulePackage} from '../lib/coaching/coach-modules/public-index.mjs'
import {COACH_MODULE_REGISTRY} from '../lib/coaching/coach-module-admission.mjs'
import {COACH_RUNTIME_PACKAGES} from '../lib/coaching/coach-modules/runtime-index.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
test('Dion is a complete held editorial module with no invented acceptance',()=>{
 const p=getCoachModulePackage('dion'),r=COACH_RUNTIME_PACKAGES.dion
 assert.equal(p.id,'dion');assert.equal(p.kind,'new')
 assert.equal(r.skillScores,p.skillScores);assert.equal(Object.keys(p.skillScores).length,49)
 assert.equal(p.motion,null);assert.equal(p.preview.mediaStaged,false)
 assert.ok(Object.values(p.admission.gates).every(v=>v===false))
 assert.equal(COACH_MODULE_REGISTRY.isAdmitted('dion'),false)
 assert.ok(!PUBLIC_COACH_PERSONA_IDS.includes('dion'))
 for(const locale of ['ru','en','es'])assert.equal(COACH_MODULE_REGISTRY.voiceAllowed('dion',locale),false)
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
import {COACH_MODULE_PACKAGES} from '../lib/coaching/coach-modules/public-index.mjs'
import {createCoachPackageIndex} from '../lib/coaching/coach-modules/package-contract.mjs'
test('Dion static editorial resources are exact and do not unlock motion, voice or sessions',()=>{
 const p=getCoachModulePackage('dion')
 const assets=[{"path":"/images/holistic-house/my-coach-motion/dion/dion-anchor-v2.webp","sha256":"3174f858cf33b6e91a877c42bd7dd177cec148587bf63859aa3d2f3f02280581","bytes":397100},{"path":"/images/holistic-house/my-coach-motion/dion/dion-dialogue-v2.webp","sha256":"33205810acc60fb5bf1a2f360e832dc33e4ac75926d760d0bca7c05e268691fc","bytes":311604},{"path":"/images/holistic-house/my-coach-motion/dion/dion-directory-456-v2.webp","sha256":"c170fb721c6edc324e270118d43258f43bc04f64264f56a823d6de678d5e57f5","bytes":42986}]
 for(const a of assets){const bytes=readFileSync(new URL('../public'+a.path,import.meta.url));assert.equal(bytes.length,a.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256)}
 assert.deepEqual(p.preview.staticMedia.poster,{path:assets[0].path,sha256:assets[0].sha256})
 assert.deepEqual(p.preview.staticMedia.directory,{path:assets[2].path,sha256:assets[2].sha256})
 for(const locale of ['ru','en','es']){const row=editorialCoachPreviews(locale).find(r=>r.id==='dion');assert.equal(row.portrait,assets[0].path);assert.equal(row.directoryPortrait,assets[2].path);assert.equal(row.motion,null);assert.ok(!PUBLIC_COACH_PERSONA_IDS.includes('dion'))}
 const other=COACH_MODULE_PACKAGES.all.filter(x=>x.id!=='dion')
 assert.throws(()=>createCoachPackageIndex([...other,{...p,preview:{...p.preview,staticMedia:{...p.preview.staticMedia,poster:{path:'https://example.com/a.webp',sha256:assets[0].sha256}}}}]),/STATIC_MEDIA_INVALID/)
})
