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
      const choices=[],updates=[],activated=[],methods=[]
      runInNewContext(handler,{id,selectedId,settings,normalizeCoachSettings,
        activation:{current:{activate:x=>activated.push(x)}},
        setSelectedMethod:x=>methods.push(x),setSelectedId:x=>choices.push(x),setSettings:x=>updates.push(x)})
      assert.deepEqual(activated,[id])
      assert.deepEqual(choices,mode==='change'?[id]:[])
      assert.deepEqual(methods,mode==='change'?['']:[])
      assert.deepEqual(updates,mode==='repeat'?[]:[defaults])
    }
  }
})
