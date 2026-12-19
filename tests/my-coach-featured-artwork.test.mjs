import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {MY_COACH_STATIC_ARTWORK} from '../lib/coaching/my-coach-static-artwork.mjs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const component=read('components/my-coach-featured-courses.jsx')
const full=JSON.parse(read('data/public-card-artwork-urls.json'))
const compact=JSON.parse(read('data/my-coach-featured-artwork.json'))
const root='/images/holistic-house/'
const configured=[...component.matchAll(/:'([a-z0-9-]+\.(?:webp|svg))'/g)].map(([,file])=>file)
const sources=[...new Set([...configured.map(x=>root+x),MY_COACH_STATIC_ARTWORK.reikiWeek])]
const resolver=component.match(/function courseCardArtworkSrcSet\(source\)\{[\s\S]*?\n\}/u)?.[0]
assert.ok(resolver)
const srcset=new Function('responsiveArtwork',resolver+';return courseCardArtworkSrcSet')(compact)
test('featured courses load only their canonical responsive artwork entries',()=>{
 assert.equal(sources.length>=5,true)
 assert.deepEqual(compact,Object.fromEntries(sources.flatMap(source=>full.images[source]?.responsive?[[source,full.images[source].responsive]]:[])))
 assert.ok(JSON.stringify(compact).length<JSON.stringify(full).length/8)
 assert.doesNotMatch(component,/from ['"][^'"]*\/public-card-artwork['"]/u)
 assert.match(component,/<p>\{p.description\}<\/p>/u)
})
test('all art keeps the same source candidates and no-script geometry',()=>{
 for(const source of [...sources,'/missing.webp','__proto__']){
  const expected=Object.hasOwn(full.images,source)?full.images[source]?.responsive:null
  assert.equal(srcset(source),expected?[...expected.variants.map(({width,url})=>url+' '+width+'w'),source+' '+expected.originalWidth+'w'].join(', '):undefined)
 }
 assert.match(component,/loading="lazy" decoding="async" fetchPriority="low"/u)
 assert.match(component,/<noscript>\{image\}<\/noscript>/u)
})
