import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const results=()=>read('components/app/personality-v13-path.module.css').split('/* Mobile V14.1 results:')[1]
const star=()=>read('components/app/personality-star.module.css').split('/* The compact mobile course-results')[1]

test('compact styles affect only mobile V14.1 results, not the feed, desktop or print',()=>{
 for(const block of [results(),star()]){
  assert.ok(block)
  assert.match(block,/@media screen and \(max-width:600px\)/)
  const selectors=[...block.matchAll(/^ ([^\n{]+)\{/gm)]
  assert.ok(selectors.length>10)
  for(const [,selector] of selectors) assert.ok(selector.includes('[data-v13-results-tab]'),selector)
 }
})
test('compact result controls preserve touch targets and legible, nonshrinking scores',()=>{
 const css=results(),chart=star()
 assert.match(css,/\.tabs :is\(a,button\)\{min-height:48px;/)
 assert.match(css,/\.resultLink\{min-height:44px;/)
 assert.match(css,/\.resultDisclosure>summary\{min-height:44px;/)
 assert.match(css,/\.resultTestHead strong\{font-size:15px;/)
 assert.match(css,/\.resultScale b\{flex:none;font-size:18px;/)
 assert.match(css,/\.resultScale>div\{grid-column:1\/-1\}/)
 assert.match(chart,/\.switch button\{min-height:44px;/)
 assert.match(chart,/\.language select\{min-height:44px;/)
 assert.match(chart,/\.print\{[^}]*min-height:44px;/)
})
