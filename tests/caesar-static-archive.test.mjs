import test from 'node:test'
import assert from 'node:assert/strict'
import {staticArchiveTicket,readStaticArchiveTicket,readStaticMp4,saveStaticCandidate} from '../lib/coaching/caesar-static-archive.mjs'
const key=Buffer.alloc(32,5),now=1700000000000,actorId='owner-test',url='https://api.simli.ai/static/mp4/id/greeting.mp4?token=fixture'
const result={job:'greeting-ru',mp4Url:url,seconds:22.1}
const file=Buffer.alloc(2048);file.write('ftyp',4)
const ticket=staticArchiveTicket(result,actorId,key,now)
const response=()=>new Response(file,{headers:{'content-type':'video/mp4'}})
const options={actorId,key,now:()=>now,fetcher:async()=>response(),upload:async()=>{},readback:async()=>file}
test('ticket binds owner, exact job, expiry and authenticated provider URL',()=>{
 assert.equal(readStaticArchiveTicket(ticket,actorId,key,now).url,url)
 for(const t of [ticket+'x',ticket.split('.')[0]+'.'+Buffer.alloc(32).toString('base64url')])assert.throws(()=>readStaticArchiveTicket(t,actorId,key,now))
 assert.throws(()=>readStaticArchiveTicket(ticket,'different-owner',key,now));assert.throws(()=>readStaticArchiveTicket(ticket,actorId,key,now+5*3600000));assert.throws(()=>readStaticArchiveTicket(ticket,actorId,Buffer.alloc(32,6),now))
 assert.throws(()=>staticArchiveTicket({...result,job:'greeting-en'},actorId,key,now));assert.throws(()=>staticArchiveTicket({...result,mp4Url:'https://other.test/file.mp4'},actorId,key,now))
})
test('download is GET only, no redirects, validates full MP4 response',async()=>{
 assert.deepEqual(await readStaticMp4(url,{fetcher:async(u,o)=>{assert.equal(u,url);assert.equal(o.method,'GET');assert.equal(o.redirect,'error');return response()}}),file)
 for(const r of [new Response('{}',{headers:{'content-type':'application/json'}}),new Response(file,{status:206,headers:{'content-type':'video/mp4'}}),new Response(Buffer.alloc(2048),{headers:{'content-type':'video/mp4'}}),new Response(file,{headers:{'content-type':'video/mp4','content-length':'40000001'}})])await assert.rejects(readStaticMp4(url,{fetcher:async()=>r}))
})
test('exact server receipt -> GET -> immutable archive -> byte readback',async()=>{
 const events=[];const saved=await saveStaticCandidate(ticket,{...options,fetcher:async(u,o)=>{events.push(o.method);return response()},upload:async(p,b)=>{events.push(p);assert.deepEqual(b,file)},readback:async(p)=>{events.push('verify '+p);return file}})
 assert.equal(saved.saved,true);assert.equal(saved.status,'PRIVATE_QA_PENDING');assert.equal(saved.bytes,file.length);assert.match(saved.sha256,/^[a-f0-9]{64}$/);assert.deepEqual(events,['GET','caesar-editorial/greeting-ru-v1.mp4','verify caesar-editorial/greeting-ru-v1.mp4'])
})
test('lost upload reply recovers same object but mismatched object never succeeds',async()=>{
 assert.equal((await saveStaticCandidate(ticket,{...options,upload:async()=>{throw Error('lost')}})).saved,true)
 await assert.rejects(saveStaticCandidate(ticket,{...options,readback:async()=>Buffer.alloc(file.length)}),/STATIC_ARCHIVE_UNCONFIRMED/)
})
test('unknown provider result or invalid ticket never writes anything',async()=>{
 let calls=0;const o={...options,upload:async()=>calls++};await assert.rejects(saveStaticCandidate('bad',o));await assert.rejects(saveStaticCandidate(ticket,{...o,fetcher:async()=>new Response('',{status:404})}));assert.equal(calls,0)
})
test('UI retry is save-only and server imports without another provider allocation',async()=>{
 const {readFileSync}=await import('node:fs')
 const source=readFileSync(new URL('../components/caesar-static-video-lab.jsx',import.meta.url),'utf8')
 const retry=source.slice(source.indexOf('  async function save('),source.indexOf('  async function start('))
 assert.match(retry,/action:'save-static'/);assert.doesNotMatch(retry,/freeOnly|job:|start\(/)
 assert.match(source,/storeReceipt\(data.archiveTicket\);await save\(data.archiveTicket\)/)
 const route=readFileSync(new URL('../app/api/admin/caesar-static-video/route.js',import.meta.url),'utf8')
 const save=route.slice(route.indexOf("if(body?.action==='save-static')"),route.indexOf('if(!validStaticRequest'))
 assert.match(save,/actorId:actor.id/);assert.match(save,/upsert:false/);assert.doesNotMatch(save,/generateCaesarStatic|consumeRate/)
 assert.ok(route.indexOf('requireAdminActor()',route.indexOf('export async function POST'))<route.indexOf("if(body?.action==='save-static')"))
 assert.match(route,/privateArchive\(config\)\)\.present/)
 const page=readFileSync(new URL('../app/admin/coach-live-avatar/page.jsx',import.meta.url),'utf8')
 assert.match(page,/staticApproval\(\)\?\.job==='greeting-ru'\?<CaesarStaticVideoLab simple\/>:<CaesarWebRtcCaptureLab/)
})
