import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'

const manifest=JSON.parse(readFileSync('data/static-portrait.json','utf8'))
const source=readFileSync('app/[locale]/my-coach/real/[slug]/page.tsx','utf8')
assert.match(source,/import portrait from '@\/data\/static-portrait\.json'/)
const start=source.indexOf('  const sourcePhoto ='),end=source.indexOf('  const sourceVideos:',start)
assert.ok(start>=0&&end>start)
const select=new Function('profile','isOwner','portrait',source.slice(start,end)+'\nreturn photo')

test('the owner’s original portrait uses its existing approved WebP under 200 kB',()=>{
 const variant=manifest.variants.find(row=>row.width===828)
 assert.ok(variant&&variant.bytes<=200000)
 assert.equal(readFileSync('public'+variant.path).length,variant.bytes)
 assert.equal(select(null,true,manifest),variant.path)
 assert.equal(select({photoPath:manifest.source},true,manifest),variant.path)
})
test('custom portraits, other specialists and missing variants retain their existing source',()=>{
 assert.equal(select({photoPath:'/images/custom.webp'},true,manifest),'/images/custom.webp')
 assert.equal(select({photoPath:manifest.source},false,manifest),manifest.source)
 assert.equal(select(null,false,manifest),'')
 assert.equal(select(null,true,{...manifest,variants:[]}),manifest.source)
 assert.equal(select(null,true,{...manifest,variants:[{width:828,bytes:200001,path:'/too-large.webp'}]}),manifest.source)
})
