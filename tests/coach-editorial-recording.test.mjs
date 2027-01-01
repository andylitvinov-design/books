import test from 'node:test'
import assert from 'node:assert/strict'
import {coachEditorialRecording,coachEditorialRecordingClip,coachEditorialRecordingKey} from '../lib/coaching/coach-editorial-recordings.mjs'
import {coachGreetingObjectKey,isMp3Bytes} from '../lib/coaching/coach-greeting-mp3-store.mjs'
import {geminiCoachTtsConfig,synthesizeGeminiCoachEditorialClip} from '../lib/coaching/gemini-coach-tts.mjs'
import {composeShortEditorialRecording,validShortEditorialRecordingWav} from '../lib/coaching/coach-editorial-recording-audio.mjs'
import {encodeShortEditorialRecordingMp3} from '../lib/coaching/coach-greeting-mp3.mjs'
const id='cleopatra-ra-hymn-v1',locale='ru',item=coachEditorialRecording(id,locale)
const config=geminiCoachTtsConfig({HH_GEMINI_FREE_API_KEY:'AIza'+'A'.repeat(35),HH_MY_COACH_GEMINI_TTS_FREE_ENABLED:'true',HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true'},'gemini_tts_free')
function fixture(sec=22,silent=false){
 const n=sec*24000,b=Buffer.alloc(44+n*2)
 b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(24000,24);b.writeUInt32LE(48000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40)
 if(!silent)for(let i=0;i<n;i++)b.writeInt16LE(Math.round(6000*Math.sin(i*2*Math.PI*440/24000)),44+i*2)
 return b
}
test('fixed exact identity independent of Live',()=>{
 assert.equal(item.voiceName,'Callirrhoe');assert.equal(item.voiceVersion,'v16');assert.equal(item.segments.length,3)
 for(const l of ['en','es','__proto__','RU'])assert.equal(coachEditorialRecording(id,l),null)
 for(const i of [-1,3,0.5,'0'])assert.equal(coachEditorialRecordingClip(id,locale,i),null)
 assert.equal(coachGreetingObjectKey('cleopatra',locale,item.version),'editorial-recordings/editorial-ra-hymn-v1/ru/cleopatra.mp3')
 assert.equal(coachEditorialRecordingKey('carmen',locale,item.version),null)
})
test('free provider receives only source-owned text and voice',async()=>{
 const calls=[],fetcher=async(url,req)=>{calls.push(JSON.parse(req.body));return Response.json({output_audio:{data:fixture(1).toString('base64')}})}
 for(const args of [{locale:'es'},{id:'unknown'},{index:3},{config:{...config,provider:'gemini_tts_paid'}}])await assert.rejects(synthesizeGeminiCoachEditorialClip({config,id,locale,index:0,fetcher,...args}))
 assert.equal(calls.length,0)
 await synthesizeGeminiCoachEditorialClip({config,id,locale,index:1,fetcher,text:'private',voiceName:'Other'})
 assert.equal(calls[0].store,false);assert.equal(calls[0].input[0].content[0].text,item.segments[1]);assert.equal(calls[0].generation_config.speech_config[0].voice,'Callirrhoe')
})
test('actual PCM gaps and short MP3 encoder',async()=>{
 const r=composeShortEditorialRecording([fixture(),fixture(),fixture()],id,locale)
 assert.ok(validShortEditorialRecordingWav(r.wav,r.tempo));assert.ok(r.wav.subarray(44+22*48000,44+27*48000).every(v=>v===0))
 assert.throws(()=>composeShortEditorialRecording([fixture(22,true),fixture(),fixture()],id,locale),/SILENT/)
 assert.throws(()=>composeShortEditorialRecording([fixture(7),fixture(7),fixture(7)],id,locale),/INVALID/)
 assert.ok(isMp3Bytes(await encodeShortEditorialRecordingMp3(r)))
})

test('historical Ani hymn has a separate immutable Russian-only master and no meditation directions in speech',async()=>{
 const historical='cleopatra-ra-hymn-ani-v1'
 const record=coachEditorialRecording(historical,'ru')
 assert.equal(record.voiceName,'Callirrhoe');assert.equal(record.voiceVersion,'v16')
 assert.deepEqual(record.gaps,[3,3,2]);assert.match(record.source,/gutenberg/)
 assert.equal(coachEditorialRecording(historical,'en'),null)
 assert.equal(coachGreetingObjectKey('cleopatra','ru',record.version),'editorial-recordings/editorial-ra-hymn-ani-v1/ru/cleopatra.mp3')
 assert.notEqual(record.version,item.version)
 assert.match(record.segments[0],/Слава тебе, Солнечный Диск/)
 assert.match(record.segments[1],/среди неустанных звёзд/)
 assert.match(record.segments[2],/Разливом Нила/)
 const calls=[]
 for(let index=0;index<3;index++)await synthesizeGeminiCoachEditorialClip({config,id:historical,locale,index,
  fetcher:async(_,req)=>{calls.push(JSON.parse(req.body));return Response.json({output_audio:{data:fixture(1).toString('base64')}})}})
 assert.deepEqual(calls.map(body=>body.input[0].content[0].text),record.segments)
 assert.ok(calls.every(body=>body.store===false&&body.generation_config.speech_config[0].voice==='Callirrhoe'))
 const r=composeShortEditorialRecording([fixture(24),fixture(24),fixture(27)],historical,locale)
 assert.ok(validShortEditorialRecordingWav(r.wav,r.tempo))
 assert.ok(r.wav.subarray(44+24*48000,44+27*48000).every(v=>v===0))
 assert.ok(isMp3Bytes(await encodeShortEditorialRecordingMp3(r)))
})

test('historical hymn uses a separate owner-only route; GET and archive replay do not synthesize',async()=>{
 const {readFile}=await import('node:fs/promises')
 let route=await readFile(new URL('../app/api/coaching/intro/ru/cleopatra-ra-hymn-ani-v1/route.js',import.meta.url),'utf8')
 route=route.replace(/^import .*$/gm,'').replace(/^export /gm,'')
 const events=[]
 const id='cleopatra-ra-hymn-ani-v1'
 const context={NextResponse:class extends Response{static json(value,options){return new Response(JSON.stringify(value),options)}},
  AppError:class extends Error{constructor(code,status){super(code);this.status=status}},
  safeError:e=>({code:e.message,status:e.status??503}),HISTORICAL_RA_RECORDING_ID:id,
  process:{env:{VERCEL:'1'}},requireAdminRequest:async()=>context.owner,
  geolocation:()=>({country:'CA'}),mayRenderPublicGeminiAudio:()=>true,owner:true,saved:false,
  getAppConfig:()=>({}),coachEditorialRecording,
  readSavedCoachGreeting:async()=>context.saved?new Response('archived audio'):null,
  saveCoachGreetingOnce:async()=>({created:true}),
  geminiCoachTtsConfig:()=>({apiKey:'synthetic'}),
  consumeHistoricalRaRecordingRates:async()=>{events.push('reserve');if(context.deny)throw Object.assign(new Error('RATE_LIMITED'),{status:429})},
  synthesizeGeminiCoachEditorialClip:async()=>{events.push('render');return fixture()},
  composeShortEditorialRecording,encodeShortEditorialRecordingMp3:async()=>new Uint8Array([1,2,3]),
 }
 const keys=Object.keys(context)
 const handlers=new Function(...keys,'context',route+'\nreturn {GET,POST}')( ...Object.values(context),context)
 const request=(method='GET',origin='https://holistichouse.vercel.app',suffix='')=>new Request('https://holistichouse.vercel.app/api/coaching/intro/ru/'+id+suffix,{method,headers:{origin}})
 assert.equal((await handlers.GET(request())).status,404)
 assert.equal((await handlers.GET(request('GET',undefined,'?record=1'))).status,404)
 context.owner=false
 assert.equal((await handlers.POST(request('POST'))).status,403)
 context.owner=true
 assert.equal((await handlers.POST(request('POST','https://wrong.example'))).status,403)
 context.saved=true
 const saved=await handlers.POST(request('POST'))
 assert.equal(saved.status,200)
 assert.equal(saved.headers.get('cache-control'),'private, no-store')
 assert.deepEqual(events,[])
 context.saved=false;context.deny=true
 assert.equal((await handlers.POST(request('POST'))).status,429)
 assert.deepEqual(events,['reserve'])
 events.length=0;context.deny=false
 assert.equal((await handlers.POST(request('POST'))).status,200)
 assert.deepEqual(events,['reserve','render','render','render'])
})

test('one atomic historical reservation commits nothing when any shared quota rejects',async()=>{
 const {readFile}=await import('node:fs/promises')
 const source=await readFile(new URL('../lib/app/database.js',import.meta.url),'utf8')
 const code='async function consumeHistoricalRaRecordingRates'+source.split('export async function consumeHistoricalRaRecordingRates')[1].split('/**')[0]
 const dbCode=source.split('async function transaction(')[1].split('export async function consumeRate(')[0]
 assert.match(dbCode,/await client.query\('BEGIN'\)/)
 assert.match(dbCode,/await client.query\('ROLLBACK'\)/)
 const track='my-coach-editorial-cleopatra-ra-hymn-ani-v1-ru'
 const minute='my-coach-gemini-public-intro-minute'
 const day='my-coach-gemini_tts_free-global-day'
 for(const [seed,pass] of [[{[minute]:1},false],[{[day]:22},false],[{[minute]:0,[day]:21},true]]){
  let committed={...seed},txCount=0,calls=0
  const transaction=async(_,actor,work)=>{
   txCount++;const next={...committed}
   await work({async query(sql,[key,limit]){calls++;next[key]=(next[key]??0)+1;return {rows:[{ok:next[key]<=limit}]}}})
   committed=next
  }
  const f=new Function('transaction','operationHash','AppError',code+'\nreturn consumeHistoricalRaRecordingRates')(transaction,x=>x.op,Error)
  if(pass){await f({});assert.equal(calls,7);assert.deepEqual(committed,{[track]:1,[minute]:3,[day]:24})}
  else{await assert.rejects(f({}),/RATE_LIMITED/);assert.deepEqual(committed,seed)}
  assert.equal(txCount,1)
 }
})
