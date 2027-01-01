import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {programContinuation,programFromContinuation,programDaybookPath,programOnboardingPath} from '../lib/app/program-daybook-entry.mjs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('all fixed program destinations survive Google and onboarding in every locale',()=>{
 for(const lang of ['en','ru','es']){
  for(const [program,suffix] of [['clarity','?program=clarity'],['goal','?start=vector&goalVersion=2'],['business','/business'],['business-efficiency','/courses/business-efficiency'],['self-discovery','/self-discovery'],['self-discovery-v13','/self-discovery?version=13'],['anti-stress','?program=anti-stress']]){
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
 assert.equal((auth.match(/'clarity-daybook','goal-daybook','business-daybook','self-discovery-daybook','self-discovery-v13-daybook','anti-stress-daybook','business-efficiency-daybook'/g)||[]).length,4)
 assert.match(auth,/programDaybookPath\(locale,programFromContinuation\(continueTo\)\)/)
 assert.match(auth,/programOnboardingPath\(locale,programFromContinuation\(continueTo\)\)/)
 assert.match(workspace,/signin\('google',program\)/)
 assert.match(workspace,/programDaybookPath\(searchParams.get\('programLocale'\)\|\|locale,daybookProgram,searchParams\)/)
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
 assert.ok(landing.includes("href={'/'+lang+'/app/daybook/self-discovery?version=13&lesson='+n}"))
 assert.doesNotMatch(landing,/n===1&&<Link/)
 assert.ok(landing.includes('href="/ru/app/daybook/self-discovery/wellbeing"'))
})

test('course lesson and results selection survive account setup without forwarding arbitrary URLs',()=>{
 for(const locale of ['ru','en','es']){
  for(const [program,paths] of [
   ['self-discovery-v13',['&lesson=1','&lesson=16&phase=practice&audio=1','&tab=results']],
   ['business-efficiency',['?lesson=1','?lesson=16']]
  ]){
   const base=programDaybookPath(locale,program)
   for(const suffix of paths){
    const path=base+suffix
    const setup=new URL(programOnboardingPath(locale,program,path),'https://example.test')
    assert.equal(setup.pathname,'/'+(locale==='es'?'en':locale)+'/app/portrait')
    assert.equal(programFromContinuation(setup.searchParams.get('afterSignIn')),program)
    assert.equal(programDaybookPath(setup.searchParams.get('programLocale'),program,setup.searchParams),path)
   }
   for(const extra of ['programLesson=17','programLesson=0','programLesson=2&programLesson=5','programTab=results&programLesson=1','programTab=info','programPhase=practice','programLesson=1%26evil%3D1','next=https://evil.invalid']){
    assert.equal(programDaybookPath(locale,program,new URLSearchParams(extra)),base)
   }
   assert.equal(programOnboardingPath(locale,program,'//evil.invalid'),programOnboardingPath(locale,program))
  }
  assert.equal(programDaybookPath(locale,'business-efficiency',new URLSearchParams('programTab=results')),programDaybookPath(locale,'business-efficiency'))
  assert.equal(programDaybookPath(locale,'business',new URLSearchParams('programLesson=1')),'/'+locale+'/app/daybook/business')
 }
 const api=read('app/api/app/[...path]/route.js')
 assert.ok(api.includes('origin+programOnboardingPath(locale,programFromContinuation(continueTo),returnPath)'))
})
