import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {programContinuation,programFromContinuation,programDaybookPath,programOnboardingPath} from '../lib/app/program-daybook-entry.mjs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('all fixed program destinations survive Google and onboarding in every locale',()=>{
 for(const lang of ['en','ru','es']){
  for(const [program,suffix] of [['clarity','?program=clarity'],['goal','?start=vector&goalVersion=2'],['business','/business'],['self-discovery','/self-discovery'],['self-discovery-v13','/self-discovery?version=13'],['anti-stress','?program=anti-stress']]){
   assert.equal(programFromContinuation(programContinuation(program)),program)
   assert.equal(programDaybookPath(lang,program),'/'+lang+'/app/daybook'+suffix)
   assert.match(programOnboardingPath(lang,program),new RegExp('(clarityLocale|programLocale)='+lang+'$'))
  }
 }
 assert.equal(programFromContinuation('//attacker.example'),null)
 assert.throws(()=>programDaybookPath('en','__proto__'))
 assert.equal(programDaybookPath('//attacker.example','goal'),'/en/app/daybook?start=vector&goalVersion=2')
})
test('program capture and signed-out program retries use the fixed continuation',()=>{
 const auth=read('app/api/app/[...path]/route.js'),workspace=read('components/app/app-workspace.jsx')
 assert.equal((auth.match(/'clarity-daybook','goal-daybook','business-daybook','self-discovery-daybook','self-discovery-v13-daybook','anti-stress-daybook'/g)||[]).length,4)
 assert.match(auth,/programDaybookPath\(locale,programFromContinuation\(continueTo\)\)/)
 assert.match(auth,/programOnboardingPath\(locale,programFromContinuation\(continueTo\)\)/)
 assert.match(workspace,/signin\('google',program\)/)
 assert.match(workspace,/programDaybookPath\(searchParams.get\('programLocale'\)\|\|locale,daybookProgram\)/)
 assert.match(read('components/app/business-daybook.jsx'),/program="business"/)
 assert.match(read('components/app/daybook-journal.jsx'),/program="goal"/)
})

test('V13 uses its own fixed continuation; V8 remains separately addressable',()=>{
 const component=read('components/app/self-discovery.jsx')
 assert.match(component,/initialVersion===13[^\n]+program="self-discovery-v13"/)
 assert.match(component,/initialVersion===8[^\n]+program="self-discovery"/)
 for(const locale of ['en','ru','es']){
  assert.equal(programContinuation('self-discovery-v13'),'self-discovery-v13-daybook')
  assert.equal(programDaybookPath(locale,'self-discovery-v13'),'/'+locale+'/app/daybook/self-discovery?version=13')
  assert.equal(programDaybookPath(locale,'self-discovery'),'/'+locale+'/app/daybook/self-discovery')
  assert.match(programOnboardingPath(locale,'self-discovery-v13'),/afterSignIn=self-discovery-v13-daybook&programLocale=/)
 }
 const landing=read('components/self-discovery-course.jsx')
 assert.ok(landing.includes('href="/ru/app/daybook/self-discovery?version=13&lesson=1"'))
 assert.ok(landing.includes('href="/ru/app/daybook/self-discovery/wellbeing"'))
})
