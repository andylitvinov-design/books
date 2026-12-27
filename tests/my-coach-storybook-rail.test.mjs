import test from 'node:test'
import {runInNewContext} from 'node:vm'
import {normalizeCoachSettings} from '../lib/coaching/persona-registry-public.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PUBLIC_COACH_PERSONA_IDS, PUBLIC_COACH_RAIL_IDS} from '../lib/coaching/persona-registry.mjs'

test('My Coach horizontal chooser shows Merlin, Harry and Samir first without hiding the other coaches',()=>{
  const storybook=['merlin','harry','genie']
  assert.deepEqual(PUBLIC_COACH_RAIL_IDS.slice(0,3),storybook)
  assert.deepEqual(PUBLIC_COACH_RAIL_IDS.slice(3),PUBLIC_COACH_PERSONA_IDS.filter(id=>!storybook.includes(id)))
  assert.equal(PUBLIC_COACH_RAIL_IDS.length,PUBLIC_COACH_PERSONA_IDS.length)
  assert.equal(new Set(PUBLIC_COACH_RAIL_IDS).size,PUBLIC_COACH_PERSONA_IDS.length)
  const catalog=readFileSync(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8')
  assert.match(catalog,/\{PUBLIC_COACH_RAIL_IDS\.map\(id => \{/)
  assert.match(catalog,/\{displayedCoaches\.map\(persona => \{/)
  // Execute the actual chooser callback for every coach. Verify selection,
  // restoration of defaults and that a repeat tap cannot churn the list.
  const handler=catalog.match(/data-my-coach-rail role=[\s\S]+?onClick=\{\(\) => \{([\s\S]+?)\n\s+\}\}>/)?.[1]
  assert.ok(handler,'missing rail click handler')
  for(const id of PUBLIC_COACH_RAIL_IDS){
    const defaults=normalizeCoachSettings(id)
    for(const mode of ['change','custom','repeat']){
      const selectedId=mode==='change'?(id==='mira'?'max':'mira'):id
      const settings=mode==='custom'?{...defaults,pace:'custom'}:normalizeCoachSettings(selectedId)
      const choices=[],updates=[],activated=[],methods=[],expanded=[]
      runInNewContext(handler,{id,selectedId,settings,normalizeCoachSettings,
        activation:{current:{activate:x=>activated.push(x)}},
        setExpandedId:x=>expanded.push(x),setSelectedMethod:x=>methods.push(x),setSelectedId:x=>choices.push(x),setSettings:x=>updates.push(x)})
      assert.deepEqual(activated,[id])
      assert.deepEqual(choices,mode==='change'?[id]:[])
      assert.deepEqual(expanded,mode==='change'?[null]:[],'retire the previous card and its launch action only on a switch')
      assert.deepEqual(methods,mode==='change'?['']:[])
      assert.deepEqual(updates,mode==='repeat'?[]:[defaults])
    }
  }
})

test('a direction change retires the old profile even when returning to the original coach',()=>{
  const catalog=readFileSync(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8')
  const body=catalog.match(/const selectDirection = mode => \{([\s\S]+?)\n  \}/)?.[1]
  assert.ok(body)
  assert.match(catalog,/const isExpanded = isSelected && expandedId === persona.id/)
  const merlin={id:'merlin',direction:'magic'},mira={id:'mira',direction:'relax'}
  let selected=merlin,expanded=merlin.id
  for(const [mode,open] of [['magic',merlin.id],['relax',null],['magic',null]]){
    runInNewContext('(() => {'+body+'})()',{
      mode,selected,courseDirection:selected.direction,landingCourseGroups:{magic:[],relax:[]},
      PUBLIC_COACH_RAIL_IDS:[merlin.id,mira.id],getCoachPersona:id=>id===merlin.id?merlin:mira,
      coachInDirection:(persona,key)=>persona.direction===key,normalizeCoachSettings,
      setSelectedId:id=>{selected=id===merlin.id?merlin:mira},setExpandedId:id=>{expanded=id},
      setSourceFormat(){},setDirectionExplicit(){},setDirectoryAll(){},setCourseDirection(){},
      setDirectoryMode(){},setTopic(){},setSelectedMethod(){},setSettings(){},
    })
    assert.equal(selected.direction,mode)
    assert.equal(expanded,open)
  }
})
