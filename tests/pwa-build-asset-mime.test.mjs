import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../public/sw.js',import.meta.url),'utf8')
const host='https://holistichouse.pro', url=host+'/_next/static/css/fixture.css?dpl=fixture'
const css=()=>new Response('.fixture{display:grid}',{headers:{'Content-Type':'text/css','Cache-Control':'public, max-age=31536000, immutable'}})
const html=()=>new Response('<html>not CSS</html>',{headers:{'Content-Type':'text/html','Cache-Control':'public, max-age=3600'}})
function harness(initial,network,{assetUrl=url,failWrite=false}={}){
 const listeners={},entries=new Map(),calls={fetch:0,put:0,delete:0}
 if(initial)entries.set(assetUrl,initial)
 const key=v=>typeof v==='string'?v:v.url
 const cache={match:async v=>entries.get(key(v)),put:async(v,r)=>{calls.put++;if(failWrite)throw Error('cache quota');entries.set(key(v),r)},delete:async v=>{calls.delete++;return entries.delete(key(v))}}
 const self={location:{origin:host},addEventListener:(t,l)=>listeners[t]=l}
 runInNewContext(source,{self,importScripts(){},URL,Response,caches:{open:async()=>cache},fetch:async()=>{calls.fetch++;return network()}})
 const request=new Request(assetUrl)
 const run=async()=>{let result;listeners.fetch({request,respondWith:x=>result=x,waitUntil(){}});return await result}
 return {run,calls,entries}
}
test('a cached HTML response for a Next CSS URL is not reused',async()=>{
 const f=harness(html(),css);const r=await f.run()
 assert.equal(r.headers.get('Content-Type'),'text/css');assert.equal(f.calls.fetch,1)
})
test('an HTML network response on a CSS request is not persisted',async()=>{
 const f=harness(null,html);await f.run();assert.equal(f.calls.put,0);assert.equal(f.entries.size,0)
})
test('a valid immutable CSS response remains cacheable and reuses cache',async()=>{
 const f=harness(null,css);await f.run();await f.run();assert.equal(f.calls.fetch,1);assert.equal(f.calls.put,1)
})

test('when script receives HTML, discard the bad cached document and fetch the JavaScript',async()=>{
 const js=()=>new Response('export const x=1',{headers:{'Content-Type':'application/javascript','Cache-Control':'public, max-age=31536000'}})
 const f=harness(html(),js,{assetUrl:host+'/_next/static/chunks/fixture.js?dpl=fixture'})
 const r=await f.run();assert.equal(r.headers.get('Content-Type'),'application/javascript');assert.equal(f.calls.fetch,1)
})
test('cache storage write failure does not prevent valid style response',async()=>{
 const f=harness(null,css,{failWrite:true})
 const r=await f.run();assert.equal(r.headers.get('Content-Type'),'text/css')
})
