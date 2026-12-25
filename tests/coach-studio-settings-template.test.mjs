import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {COACH_SKILL_KEYS} from '../lib/coaching/coach-skill-catalog.mjs'
import {coachStudioSettingsTemplate} from '../lib/coaching/coach-studio-draft.mjs'

test('copies only canonical settings without identity, media, voice, approvals or source mutation',()=>{
 const key=COACH_SKILL_KEYS[0]
 const source={voiceCandidates:{ru:'old'},media:{version:'old'},active_version:5,reviewed_revision:5,publicContent:{persona:{id:'old',name:{ru:'old'},role:{ru:'old'},methods:['GROW','unknown'],prompts:{ru:{goal:'fixture',injected:'no'}}},passport:{style:{ru:'style',xx:'no'}},characterV4:[['a','b','c']],compact:{quote:{ru:'old'}}},skillScores:{[key]:8,unknown:10}}
 const original=structuredClone(source),result=coachStudioSettingsTemplate(source)
 assert.deepEqual(Object.keys(result),['publicContent','skillScores'])
 assert.deepEqual(Object.keys(result.publicContent),['persona','passport','characterV4'])
 assert.deepEqual(Object.keys(result.publicContent.persona),['methods','prompts'])
 assert.deepEqual(result.publicContent.persona.methods,['GROW'])
 assert.equal(result.publicContent.persona.prompts.ru.goal,'fixture')
 assert.equal(result.publicContent.persona.prompts.ru.injected,undefined)
 assert.equal(result.publicContent.passport.style.ru,'style')
 assert.equal(result.publicContent.passport.style.xx,undefined)
 assert.deepEqual(result.skillScores,{[key]:8})
 assert.deepEqual(source,original)
})
test('malformed and unknown values cannot become trusted settings',()=>{
 const key=COACH_SKILL_KEYS[0]
 const result=coachStudioSettingsTemplate({skillScores:{[key]:'8'},publicContent:{passport:{style:{ru:'a'.repeat(2001)}}}})
 assert.deepEqual(result.skillScores,{})
 assert.equal(result.publicContent.passport.style.ru,'')
 assert.equal(coachStudioSettingsTemplate(null).publicContent.persona.methods.length,0)
})
test('copy is an owner-authorized unsaved form with fresh identity and no publication action',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const page=read('app/admin/my-coach/coaches/[id]/page.jsx')
 assert.match(page,/if \(!await requireAdminActor\(\)\) redirect/)
 assert.match(page,/await openCoachStudio\(copy\)/)
 assert.match(page,/coachStudioSettingsTemplate\(source.draft.content\)/)
 assert.match(page,/initial=\{\{id: randomUUID\(\), revision: 0, slug: '', content\}\}/)
 assert.match(read('app/admin/my-coach/coaches/studio-list.jsx'),/new\?copy=\x27\+encodeURIComponent\(draft.id\)/)
})
