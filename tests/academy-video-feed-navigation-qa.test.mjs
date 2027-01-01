import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('../scripts/verify-unified-six-dock-browser.mjs',import.meta.url),'utf8')
const start=source.indexOf(" for(const topic of ['energy','money','egypt','greek']){")
const end=source.indexOf(" await page.locator('[data-academy-video-mode=\"practices\"]').click()",start)
assert.ok(start>=0&&end>start)
const runLoop=new Function('page','expect','assert','return (async()=>{'+source.slice(start,end)+'})()')
function fixture({missingImage=false,wrongTopic=false}={}){
 const sizes={energy:4,money:2,egypt:2,greek:3},trace=[]
 let current='energy',pending=null
 const transition=()=>{if(pending){current=wrongTopic&&pending==='money'?'egypt':pending;pending=null}}
 const cards=()=>Array.from({length:sizes[current]},(_,i)=>({
  dataset:{academyVideoCourse:current+'-'+i},
  querySelectorAll:selector=>Array.from({length:selector==='img'&&missingImage&&current==='money'&&i===0?0:1},()=>({})),
 }))
 const cardLocator={first:()=>({kind:'first'}),evaluateAll:async f=>{const result=f(cards());transition();return result},
  locator:selector=>({count:async()=>cards().reduce((n,c)=>n+c.querySelectorAll(selector).length,0)})}
 const page={
  locator:selector=>selector==='[data-academy-video-course]'?cardLocator:
   selector.includes('data-academy-video-topic')?{kind:'topic',topic:selector.match(/="([^"]+)"/)[1],click:async()=>{pending=selector.match(/="([^"]+)"/)[1]}}:{kind:'mode'},
  waitForURL:async predicate=>{transition();trace.push('url:'+current);assert.equal(predicate(new URL('https://test.invalid/ru/academy?section=myvideo&topic='+current+'&feed=courses')),true)},
 }
 const expect=locator=>({toHaveAttribute:async(key,value)=>{if(locator.kind==='topic'){trace.push('selected:'+current);assert.equal(locator.topic,current);assert.equal(key,'aria-current');assert.equal(value,'page')}},toBeVisible:async()=>assert.ok(cards().length>0)})
 return {page,expect,trace}
}
test('academy QA waits for the exact new topic before checking a single card snapshot',async()=>{
 const f=fixture();await runLoop(f.page,f.expect,assert)
 assert.deepEqual(f.trace,['url:energy','selected:energy','url:money','selected:money','url:egypt','selected:egypt','url:greek','selected:greek'])
})
test('a real missing image or wrong topic still fails the same protected browser journey',async()=>{
 for(const options of [{missingImage:true},{wrongTopic:true}]){
  const f=fixture(options);await assert.rejects(runLoop(f.page,f.expect,assert))
 }
})
