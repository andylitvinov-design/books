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

test('the optimized portrait preserves video-poster priority and one safe fallback',()=>{
 const specialist=readFileSync('components/my-coach-human-specialist.tsx','utf8')
 assert.match(specialist,/src=\{activeVideo\?\.poster\|\|''\} fallback=\{photo\} className=\{styles\.stageImage\} loading="eager"/)
 const initial=specialist.match(/useState\((src \|\| fallback)\)/)?.[1]
 const onError=specialist.match(/onError=\{\(\)=>setCurrent\((previous=>previous!==fallback&&fallback\?fallback:'')\)\}/)?.[1]
 assert.ok(initial&&onError)
 const start=new Function('src','fallback','return ('+initial+')')
 const handleError=new Function('fallback','return ('+onError+')')
 const fallback=select(null,true,manifest)
 const poster='/fixture/video-poster.jpg'
 assert.equal(start(poster,fallback),poster)
 assert.equal(start('',fallback),fallback)
 assert.equal(handleError(fallback)(poster),fallback)
 assert.equal(handleError(fallback)(fallback),'')
})
