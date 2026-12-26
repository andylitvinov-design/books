import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {safePageAuthReturnPath} from '../lib/app/page-auth-continuation.mjs'
import {coachPresentationFormat} from '../lib/coaching/coach-profile-navigation.mjs'
import {interactiveGuidedHref} from '../lib/coaching/interactive-guided-navigation.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {INTERACTIVE_GUIDED_PUBLIC_IDS} from '../lib/coaching/scenario-modules/interactive-navigation-index.mjs'
import {getScenarioModule,scenarioModuleIds} from '../lib/coaching/scenario-module-catalog.mjs'

test('public guided URLs and auth returns match each published runtime without admitting alternate routes',()=>{
 assert.deepEqual(INTERACTIVE_GUIDED_PUBLIC_IDS,scenarioModuleIds)
 assert.ok(scenarioModuleIds.length)
 for(const id of scenarioModuleIds){
  assert.equal(coachPresentationFormat(id),id)
  for(const lang of ['ru','en','es'])for(const coach of PUBLIC_COACH_PERSONA_IDS){
   const url=getScenarioModule(id).href(lang,coach)
   const allowed=value=>safePageAuthReturnPath(value,'my-coach-action',lang)
   assert.equal(url,'/'+lang+'/my-coach/programs/'+id+'?coach='+encodeURIComponent(coach))
   assert.equal(interactiveGuidedHref(id,lang,coach),url)
   assert.equal(allowed(url),true)
   assert.equal(allowed(url+'&view=archive'),id==='new-year-dream-session')
   for(const rejected of [url+'&coach='+coach,url+'&view=other',url+'#fragment',url+'&returnTo=/',
      interactiveGuidedHref(id,lang,'constructor'),url.replace('/programs/','/programs/extra/')]){
    assert.equal(allowed(rejected),false,rejected)
   }
   assert.equal(safePageAuthReturnPath(url,'my-coach-action',lang==='en'?'es':'en'),false)
  }
 }
})

test('browsing and auth continuation depend on public navigation metadata only',()=>{
 const read=file=>readFileSync(new URL('../lib/'+file+'.mjs',import.meta.url),'utf8')
 for(const file of ['app/page-auth-continuation','coaching/coach-profile-navigation']){
  const source=read(file)
  assert.match(source,/scenario-modules\/interactive-navigation-index\.mjs/)
  assert.doesNotMatch(source,/scenario-module-catalog|interactive-guided-index|interactive-guided-scenario/)
 }
 assert.doesNotMatch(read('coaching/interactive-guided-navigation'),/\b(?:import|require|from)\b/)
})
