import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {SELF_DISCOVERY_LESSONS} from '../lib/app/self-discovery-lessons.mjs'
import {discoverySourceQuery,discoveryNavigation,discoveryPracticeCount} from '../lib/app/self-discovery-themes.mjs'
import {goldenPracticeDraft,goldenPracticeState} from '../lib/app/discovery-golden-practice.mjs'
test('golden practice drafts resume but do not inflate verified completion',()=>{
 for(const lesson of SELF_DISCOVERY_LESSONS)for(const locale of ['en','ru','es']){
  const input={lesson,locale,choice:1,reflection:'My note\n\nMore',entry:null,complete:false,timezone:'UTC',localDay:'2026-12-04',id:'test'}
  const draft=goldenPracticeDraft(input),saved={...draft,revision:1}
  assert.equal(discoveryPracticeCount([saved],lesson.id),0)
  const state=goldenPracticeState([saved],lesson)
  assert.equal(state.stage,2);assert.equal(state.choice,1);assert.equal(state.reflection,input.reflection)
  const final=goldenPracticeDraft({...input,entry:saved,complete:true})
  assert.equal(final.id,draft.id);assert.equal(final.revision,1)
  assert.equal(discoveryPracticeCount([{...final,revision:2}],lesson.id),1)
  assert.equal(goldenPracticeState([{...final,revision:2}],lesson).stage,3)
  assert.equal(goldenPracticeState([{...final,revision:0}],lesson).stage,1)
 }
})
test('only explicit valid exercise source carries guided presentation',()=>{
 for(const lesson of SELF_DISCOVERY_LESSONS)for(const lang of ['en','ru','es']){
  const locale=lang==='es'?'en':lang
  const query=new URLSearchParams(discoverySourceQuery(lesson.id,lang,3))
  const nav=discoveryNavigation(query,locale)
  assert.equal(nav.exercise,3);assert.equal(nav.locale,lang)
  assert.match(nav.practiceHref,/view=practice$/)
  query.append('discoveryExercise','3')
  assert.equal(discoveryNavigation(query,locale).exercise,undefined)
 }
 assert.equal(discoveryNavigation(new URLSearchParams('from=self-discovery&discoveryTheme=bad&discoveryExercise=3'),'en').exercise,undefined)
 assert.equal(discoveryNavigation(new URLSearchParams(discoverySourceQuery('wellbeing','en')),'en').exercise,undefined)
})
test('canonical runner has scoped golden guided view and normal safety/score gates',()=>{
 const source=readFileSync(new URL('../components/app/app-workspace.jsx',import.meta.url),'utf8')
 const practice=readFileSync(new URL('../components/app/self-discovery-golden-practice.jsx',import.meta.url),'utf8')
 assert.match(source,/initialMode="guided" discoveryExercise=/)
 assert.match(source,/!golden&&\(!isContext \|\| mode === 'quick'\)/)
 assert.match(source,/discoveryLessonTestKeys\(discoveryRow\)\.includes\(def.key\)/)
 assert.match(source,/runs\/\$\{id\}\/save/)
 assert.match(source,/runs\/\$\{id\}\/submit/)
 assert.match(source,/run.safetySignal && !safetyAcknowledged/)
 assert.match(practice,/e\.free===true&&e\.selectable===true/)
 assert.match(practice,/discoverySourceQuery\(lesson.id,locale,3\)/)
})
