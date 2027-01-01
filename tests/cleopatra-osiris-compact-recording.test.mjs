import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {osirisPracticeRecording,OSIRIS_RECORDING_ID} from '../lib/coaching/cleopatra-osiris-recording.mjs'
import {synthesizeOsirisPracticeClip} from '../lib/coaching/gemini-coach-tts.mjs'
import {coachGreetingObjectKey} from '../lib/coaching/coach-greeting-mp3-store.mjs'

const item=osirisPracticeRecording()
const origin='https://holistichouse.vercel.app'
const path='/api/coaching/intro/ru/'+OSIRIS_RECORDING_ID
const provider={provider:'gemini_tts_free',model:'gemini-3.8-flash-lite-tts',apiKey:'AIza'+'x'.repeat(35)}
const request=(method,options={})=>new Request(origin+path,{method,headers:{origin,...options.headers},body:options.body})

test('fixed approved Osiris text, pinned voice and a separate immutable archive key',()=>{
 assert.equal(item.segments.length,3)
 assert.deepEqual(item.segments.map(s=>s.trim().split(/\s+/u).length),[56,60,27])
 assert.equal(createHash('sha256').update(JSON.stringify(item.segments)).digest('hex'),'70e3c2c25aa98e4459f2cb00e077aafedcdc09460c4cf21cfd97e6c9764c87f4')
 assert.equal(item.voiceName,'Callirrhoe')
 assert.equal(item.voiceVersion,'v16')
 assert.match(coachGreetingObjectKey('cleopatra','ru',item.version),/^profile-meditations\/profile-meditation-v2-[a-f0-9]{64}\/ru\/cleopatra\.mp3$/)
 assert.equal(coachGreetingObjectKey('cleopatra','es',item.version),null)
})
test('provider sees only the three pinned passages and no forced duration',async()=>{
 const seen=[]
 const fetcher=async(url,req)=>{
  assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/interactions')
  const x=JSON.parse(req.body)
  assert.equal(x.store,false)
  assert.equal(x.generation_config.speech_config[0].voice,'Callirrhoe')
  const content=x.input[0].content[0]
  assert.match(content.annotations[0].style,/short passage to end naturally/)
  seen.push(content.text)
  return {ok:false}
 }
 for(let index=0;index<3;index++)
  await assert.rejects(synthesizeOsirisPracticeClip({config:provider,index,fetcher}),/UNAVAILABLE/)
 await assert.rejects(synthesizeOsirisPracticeClip({config:provider,index:3,fetcher}),/DISABLED/)
 await assert.rejects(synthesizeOsirisPracticeClip({config:{...provider,provider:'gemini_tts_paid'},index:0,fetcher}),/DISABLED/)
 assert.deepEqual(seen,item.segments)
})
test('route is authenticated and archive-first, writes once and observes shared rate limits',async()=>{
 const source=readFileSync(new URL('../app'+path+'/route.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace(/export /g,'')
 let admin=true,denied=false,stored=false,reads=0,renders=[],writes=0,rate=[]
 class AppError extends Error{constructor(code,status){super(code);this.code=code;this.status=status}}
 class NextResponse extends Response{static json(body,init){return Response.json(body,init)}}
 const entry=runInNewContext(source+'\n;({GET,POST})',{
  URL,AbortSignal,NextResponse,AppError,OSIRIS_RECORDING_ID,osirisPracticeRecording,
  process:{env:{VERCEL:'1'}},geolocation:()=>({country:'CA'}),mayRenderPublicGeminiAudio:()=>true,
  requireAdminRequest:async()=>admin,getAppConfig:()=>({}),operationHash:({op})=>op,
  fetch:()=>assert.fail('Real network call'),
  safeError:e=>{assert.ok(e instanceof AppError,String(e));return e},
  readSavedCoachGreeting:async(_c,coach,locale,_f,range,version)=>{
   reads++;assert.equal(coach,'cleopatra');assert.equal(locale,'ru');assert.equal(version,item.version)
   return stored?new Response('archived',{status:range?206:200,headers:range?{'Content-Range':'bytes 0-7/8'}:{}}):null
  },
  saveCoachGreetingOnce:async(_c,coach,locale,audio,_f,version)=>{
   assert.equal(coach,'cleopatra');assert.equal(locale,'ru');assert.equal(version,item.version)
   assert.deepEqual(audio,Buffer.from('MP3 fixture'));writes++;stored=true;return {created:true}
  },
  transaction:async(_config,_actor,callback)=>callback({query:async(_sql,args)=>{rate.push(args);return {rows:[{ok:!denied}]}}}),
  geminiCoachTtsConfig:()=>provider,
  synthesizeOsirisPracticeClip:async({index})=>{renders.push(index);return index},
  composeCompactTemplePracticeWav:phases=>{assert.deepEqual(Array.from(phases,p=>p.text),item.segments);return 'compact'},
  encodeCompactTemplePracticeMp3:async composition=>{assert.equal(composition,'compact');return Buffer.from('MP3 fixture')},
 })
 admin=false
 assert.equal((await entry.GET(request('GET'))).status,404)
 assert.equal((await entry.POST(request('POST'))).status,403)
 admin=true
 assert.equal((await entry.POST(request('POST',{headers:{origin:'https://example.com'}}))).status,403)
 assert.equal((await entry.POST(request('POST',{body:'unexpected text'}))).status,403)
 assert.equal(reads,0)
 assert.equal((await entry.GET(request('GET'))).status,404)
 assert.equal(renders.length,0)
 denied=true
 assert.equal((await entry.POST(request('POST'))).status,429)
 assert.equal(renders.length,0)
 denied=false;rate=[]
 assert.equal((await entry.POST(request('POST'))).status,200)
 assert.deepEqual(Array.from(renders),[0,1,2])
 assert.deepEqual(rate.map(x=>Array.from(x)),[['my-coach-editorial-'+OSIRIS_RECORDING_ID+'-ru',1,86400],
  ...Array.from({length:3},()=>[['my-coach-gemini-public-intro-minute',3,60],['my-coach-gemini_tts_free-global-day',24,86400]]).flat()])
 assert.equal((await entry.GET(request('GET',{headers:{range:'bytes=0-7'}}))).status,206)
 assert.equal(await (await entry.POST(request('POST'))).text(),'archived')
 assert.equal(renders.length,3)
 assert.equal(writes,1)
})
