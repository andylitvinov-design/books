import './coach-editorial-recording.test.mjs'
import {parseEditorialCoachArchivePath} from '../lib/coaching/editorial-coach-archive.mjs'
import {getCoachModulePackage} from '../lib/coaching/coach-modules/public-index.mjs'
import {coachModuleGreetingIdentity,isModuleGreetingVersion} from '../lib/coaching/coach-modules/recorded-greeting.mjs'
import './my-coach-greeting-mp3-store.test.mjs'
import test from 'node:test'
import {coachIntroAudioPath,coachSessionOpeningAudioPath,startDirectCoachIntroAudio} from '../lib/personal-coaching/direct-coach-intro-audio.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import ffmpeg from 'ffmpeg-static'
import {encodeCoachGreetingMp3} from '../lib/coaching/coach-greeting-mp3.mjs'
import {geminiCoachTtsConfig,normalizeGeminiCoachTtsInput,validCoachWav} from '../lib/coaching/gemini-coach-tts.mjs'
import {approvedGeminiVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {COACH_OPENING_PUBLIC_IDS,coachOpeningIntro,coachSessionOpeningLine} from '../lib/coaching/coach-opening-protocol.mjs'
import {getCoachPresentation} from '../lib/coaching/persona-presentations.mjs'
import {coachSpokenText} from '../lib/coaching/coach-spoken-text.mjs'
import {isMp3Bytes,readSavedCoachGreeting,saveCoachGreetingOnce} from '../lib/coaching/coach-greeting-mp3-store.mjs'

import {coachOpeningRecordingLine} from '../lib/coaching/coach-opening-revisions.mjs'
import {mayRenderPublicGeminiAudio} from '../lib/coaching/gemini-public-audio-regions.mjs'

// Legacy short recordings remain a separate, fixed archive contract.
const legacyRecordedIds=COACH_OPENING_PUBLIC_IDS.filter(id=>getCoachModulePackage(id)?.kind!=='new')
assert.deepEqual([...legacyRecordedIds].sort(),['alex','caesar','genie','harry','max','merlin','mira','sofia'])
const source=readFileSync(new URL('../app/api/coaching/intro/[locale]/[coach]/route.js',import.meta.url),'utf8')
const config={supabaseUrl:'https://test.supabase.co',secretKey:'sb_secret_test'}
const free={HH_GEMINI_FREE_API_KEY:'AIza'+'A'.repeat(35),
  HH_MY_COACH_GEMINI_TTS_FREE_ENABLED:'true',HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',
  HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true'}
function wavFixture(){
  const samples=24000,bytes=Buffer.alloc(44+samples*2)
  bytes.write('RIFF');bytes.writeUInt32LE(bytes.length-8,4);bytes.write('WAVE',8)
  bytes.write('fmt ',12);bytes.writeUInt32LE(16,16);bytes.writeUInt16LE(1,20)
  bytes.writeUInt16LE(1,22);bytes.writeUInt32LE(24000,24);bytes.writeUInt32LE(48000,28)
  bytes.writeUInt16LE(2,32);bytes.writeUInt16LE(16,34)
  bytes.write('data',36);bytes.writeUInt32LE(samples*2,40)
  for(let i=0;i<samples;i++)bytes.writeInt16LE(Math.round(6000*Math.sin(i*2*Math.PI*440/24000)),44+i*2)
  return bytes
}
let fixture
async function encodedFixture(){return fixture??=await encodeCoachGreetingMp3(wavFixture())}

function harness({env=free,lookupError=false,writeError=false,synthError=false}={}){
  const objects=new Map(),rates=[],syntheses=[],encodings=[]
  let writes=0,fishCalls=0
  class AppError extends Error{constructor(code,status){super(code);this.code=code;this.status=status}}
  const fetcher=async(url,init={})=>{
    if(url.startsWith('https://api.fish.audio/')){fishCalls++;throw Error('NO_FISH_FALLBACK')}
    assert.ok(url.startsWith(config.supabaseUrl+'/storage/v1/object/'))
    const key=url.split('hh-coach-greetings/')[1]
    if(init.method==='POST'){
      writes++
      assert.equal(init.headers['x-upsert'],'false')
      if(writeError)return Response.json({error:'backend unavailable'},{status:503})
      if(objects.has(key))return Response.json({statusCode:'409',error:'Duplicate'},{status:400})
      objects.set(key,Buffer.from(init.body))
      return Response.json({Key:key})
    }
    if(lookupError)return Response.json({error:'denied'},{status:403})
    const audio=objects.get(key)
    if(!audio)return Response.json({statusCode:'404',error:'not_found',code:'NoSuchKey'},{status:400})
    const range=init.headers.Range
    if(range==='bytes=0-1')return new Response(audio.subarray(0,2),{status:206,headers:{
      'Content-Type':'audio/mpeg','Content-Length':'2','Content-Range':`bytes 0-1/${audio.length}`}})
    if(range)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${audio.length}`}})
    return new Response(audio,{headers:{'Content-Type':'audio/mpeg','Content-Length':String(audio.length)}})
  }
  const deps={parseEditorialCoachArchivePath,getCoachModulePackage,coachModuleGreetingIdentity,isModuleGreetingVersion,NextResponse:Response,URL,Buffer,AbortSignal,process:{env},
    getAppConfig:()=>config,consumeRate:async(_c,bucket,limit,seconds)=>rates.push({bucket,limit,seconds}),
    safeError:error=>({code:error.code||'INTERNAL_ERROR',status:error.status||500}),AppError,
    getCoachPresentation,coachOpeningIntro,coachSessionOpeningLine,coachSpokenText,coachOpeningRecordingLine,
    mayRenderPublicGeminiAudio,geolocation:request=>({country:request.headers.get('x-vercel-ip-country')}),
    readSavedCoachGreeting:(c,id,locale,_fetch,range,version)=>readSavedCoachGreeting(c,id,locale,fetcher,range,version),
    saveCoachGreetingOnce:(c,id,locale,audio,_fetch,version)=>saveCoachGreetingOnce(c,id,locale,audio,fetcher,version),isMp3Bytes,
    approvedGeminiVoice,geminiCoachTtsConfig,normalizeGeminiCoachTtsInput,
    synthesizeGeminiCoachTts:async({config:vendor,input})=>{
      syntheses.push(input);assert.equal(vendor.provider,'gemini_tts_free')
      if(synthError)throw Error('VENDOR_UNAVAILABLE')
      return wavFixture()
    },
    encodeCoachGreetingMp3:async wav=>{encodings.push(wav);return encodedFixture()},
    googleChirpConfig:()=>null,myCoachFishVoice:()=>null,myCoachFishConfig:()=>null,
    fetch:fetcher,
  }
  const runnable=source.replace(/^import [\s\S]*? from ['"][^'"]+['"]\n/gm,'').replace(/^export /gm,'')
  const GET=new Function(...Object.keys(deps),runnable+'\nreturn GET')(...Object.values(deps))
  const request=(id='genie',locale='ru',headers={})=>new Request(
    `https://holistichouse.vercel.app/api/coaching/intro/${locale}/${id}?v=2`,{headers})
  return {GET,request,objects,rates,syntheses,encodings,get writes(){return writes},get fishCalls(){return fishCalls}}
}

test('real PCM WAV becomes a decodable MP3 with non-silent samples and full duration',async()=>{
  assert.equal(validCoachWav(wavFixture()),true)
  const mp3=await encodedFixture()
  assert.equal(isMp3Bytes(mp3),true)
  assert.notEqual(mp3.toString('ascii',0,4),'RIFF','renaming WAV is not MP3 encoding')
  const decoded=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-f','mp3','-i','pipe:0',
    '-f','s16le','-ac','1','-ar','24000','pipe:1'],{input:mp3,timeout:8000,maxBuffer:200000})
  assert.equal(decoded.status,0,decoded.stderr?.toString())
  assert.ok(decoded.stdout.length>=48000&&decoded.stdout.length<=52000)
  let peak=0
  for(let i=0;i<decoded.stdout.length;i+=2)peak=Math.max(peak,Math.abs(decoded.stdout.readInt16LE(i)))
  assert.ok(peak>4000,'encoded track retains actual sound')
  await assert.rejects(encodeCoachGreetingMp3(Buffer.from('not a WAV')),/INVALID_WAV/)
  await assert.rejects(encodeCoachGreetingMp3(wavFixture().subarray(0,200)),/INVALID_WAV/)
})

test('all eight public coaches record their selected RU/EN voice and replay identical saved bytes',async()=>{
  const h=harness()
  for(const locale of ['ru','en'])for(const id of legacyRecordedIds){
    const canonical=new Request('https://holistichouse.vercel.app'+coachIntroAudioPath(id,locale))
    const first=await h.GET(canonical)
    assert.equal(first.status,200,id+'/'+locale)
    assert.equal(first.headers.get('content-type'),'audio/mpeg')
    assert.equal(first.headers.get('accept-ranges'),'bytes')
    const bytes=Buffer.from(await first.arrayBuffer())
    const before=h.syntheses.length,rateCount=h.rates.length,writeCount=h.writes
    const repeat=await h.GET(canonical)
    assert.equal(repeat.status,200)
    assert.deepEqual(Buffer.from(await repeat.arrayBuffer()),bytes)
    assert.equal(h.syntheses.length,before,'replay makes no TTS call')
    assert.equal(h.rates.length,rateCount,'replay consumes no TTS budget')
    assert.equal(h.writes,writeCount,'replay never rewrites the saved track')
    const input=h.syntheses.at(-1)
    assert.equal(input.voiceName,approvedGeminiVoice(id,locale))
    assert.equal(input.text,getCoachPresentation(id,locale).text,'audio matches the visible greeting')
  }
  assert.equal(h.objects.size,16)
  assert.equal(h.syntheses.length,16)
  assert.equal(h.encodings.length,16)
  assert.equal(h.fishCalls,0)
  assert.ok(h.rates.filter(x=>x.bucket.op==='my-coach-gemini_tts_free-global-day')
    .every(x=>x.limit===24&&x.seconds===86400),'private and public TTS share the unchanged daily cap')
})

test('saved byte ranges and unsatisfiable ranges never trigger new speech',async()=>{
  const h=harness();h.objects.set('v2/ru/genie.mp3',await encodedFixture())
  const partial=await h.GET(h.request('genie','ru',{Range:'bytes=0-1'}))
  assert.equal(partial.status,206)
  assert.match(partial.headers.get('content-range'),/^bytes 0-1\/\d+$/)
  assert.equal((await partial.arrayBuffer()).byteLength,2)
  const invalid=await h.GET(h.request('genie','ru',{Range:'bytes=9999999-'}))
  assert.equal(invalid.status,416)
  assert.match(invalid.headers.get('content-range'),/^bytes \*\/\d+$/)
  assert.equal((await invalid.arrayBuffer()).byteLength,0)
  assert.equal(h.syntheses.length,0)
})

test('storage and provider failures return controlled errors without a paid or Fish retry',async()=>{
  for(const options of [{lookupError:true},{writeError:true},{synthError:true}]){
    const h=harness(options),response=await h.GET(h.request())
    assert.equal(response.status,503)
    assert.equal(response.headers.get('cache-control'),'private, no-store')
    assert.match((await response.json()).error,/MY_COACH_INTRO_(STORAGE|TTS)_UNAVAILABLE/)
    assert.equal(h.objects.size,0)
    assert.equal(h.syntheses.length,options.lookupError?0:1)
    assert.equal(h.fishCalls,0)
  }
})

test('public URL rejects injected text/cross-site requests and does not invent unselected voices',async()=>{
  const h=harness()
  for(const suffix of ['&text=private','&voiceName=Kore']){
    assert.equal((await h.GET(new Request(h.request().url+suffix))).status,400)
  }
  assert.equal((await h.GET(h.request('genie','ru',{'sec-fetch-site':'cross-site'}))).status,403)
  assert.equal((await h.GET(h.request('genie','es'))).status,503)
  assert.equal((await h.GET(h.request('lea','ru'))).status,503)
  assert.equal(h.syntheses.length,0)
  const disabled=harness({env:{}})
  assert.equal((await disabled.GET(disabled.request())).status,503)
  assert.equal(disabled.syntheses.length,0)
  disabled.objects.set('v2/ru/genie.mp3',await encodedFixture())
  assert.equal((await disabled.GET(disabled.request())).status,200,'saved audio survives provider deactivation')
})


test('Samir historical v3 recordings remain isolated, Puck RU and Orus EN',async()=>{
  const h=harness()
  const original=await encodedFixture()
  h.objects.set('v2/ru/genie.mp3',original)
  h.objects.set('v2/en/genie.mp3',original)
  for(const [locale,voiceName] of [['ru','Puck'],['en','Orus']]){
    const path=`/api/coaching/intro/${locale}/genie?v=3`
    assert.equal(coachIntroAudioPath('genie',locale),locale==='ru'?path:'/api/coaching/intro/en/genie?v=4')
    const url='https://holistichouse.vercel.app'+path
    const first=await h.GET(new Request(url))
    assert.equal(first.status,200)
    assert.equal(h.syntheses.at(-1).voiceName,voiceName)
    assert.ok(h.objects.has('v3/'+locale+'/genie.mp3'))
    const repeat=await h.GET(new Request(url))
    assert.deepEqual(Buffer.from(await repeat.arrayBuffer()),Buffer.from(await first.arrayBuffer()))
    assert.deepEqual(h.objects.get('v2/'+locale+'/genie.mp3'),original)
    assert.equal((await h.GET(h.request('genie',locale))).status,200)
  }
  assert.equal(h.syntheses.length,2)
  assert.equal(h.writes,2)
  assert.equal(h.fishCalls,0)
  assert.equal(coachIntroAudioPath('mira','ru'),'/api/coaching/intro/ru/mira?v=2')
  assert.equal(coachIntroAudioPath('genie','es'),'/api/coaching/intro/es/genie?v=2')
  for(const invalid of ['ru/mira','es/genie']){
    assert.equal((await h.GET(new Request('https://holistichouse.vercel.app/api/coaching/intro/'+invalid+'?v=3'))).status,400)
  }
  const disabled=harness({env:{}})
  assert.equal((await disabled.GET(new Request('https://holistichouse.vercel.app/api/coaching/intro/ru/genie?v=3'))).status,503)
  assert.equal(disabled.fishCalls,0)
})

test('v4 records all seven exact English coach voices, leaves historical bytes intact, and never substitutes a vendor',async()=>{
  const h=harness(),original=await encodedFixture()
  const expected={mira:'Sulafat',sofia:'Gacrux',alex:'Orus',max:'Charon',genie:'Achird',harry:'Orus',merlin:'Algenib'}
  for(const [id,voiceName] of Object.entries(expected)){
    h.objects.set('v2/en/'+id+'.mp3',original)
    const path='/api/coaching/intro/en/'+id+'?v=4'
    assert.equal(coachIntroAudioPath(id,'en'),id==='harry'?path.replace('v=4','v=6'):path)
    const request=new Request('https://holistichouse.vercel.app'+path)
    const first=await h.GET(request)
    assert.equal(first.status,200,id)
    assert.equal(h.syntheses.at(-1).voiceName,voiceName,id)
    assert.equal(h.syntheses.at(-1).text,getCoachPresentation(id,'en').text)
    assert.ok(h.objects.has('v4/en/'+id+'.mp3'))
    const before=h.syntheses.length
    assert.deepEqual(Buffer.from(await (await h.GET(request)).arrayBuffer()),Buffer.from(await first.arrayBuffer()))
    assert.equal(h.syntheses.length,before)
    assert.deepEqual(h.objects.get('v2/en/'+id+'.mp3'),original)
    assert.equal(coachIntroAudioPath(id,'ru'),'/api/coaching/intro/ru/'+id+'?v='+(id==='merlin'?10:id==='harry'?6:id==='genie'?3:['alex','max'].includes(id)?4:2))
    assert.equal(coachIntroAudioPath(id,'es'),'/api/coaching/intro/es/'+id+'?v='+(id==='harry'?6:2))
  }
  assert.equal(h.syntheses.length,7)
  assert.equal(h.writes,7)
  for(const invalid of ['ru/mira','es/genie','en/lea']){
    assert.equal((await h.GET(new Request('https://holistichouse.vercel.app/api/coaching/intro/'+invalid+'?v=4'))).status,400)
  }
  const disabled=harness({env:{}})
  assert.equal((await disabled.GET(new Request('https://holistichouse.vercel.app/api/coaching/intro/en/mira?v=4'))).status,503)
  assert.equal(disabled.fishCalls,0)
})
test('missing old English archives retain the historical voice rather than recording v4 identity into an old URL',async()=>{
  const h=harness()
  for(const [id,voice] of Object.entries({mira:'Gacrux',max:'Orus',sofia:'Sulafat',alex:'Charon',harry:'Achird',genie:'Orus'})){
    assert.equal((await h.GET(h.request(id,'en'))).status,200)
    assert.equal(h.syntheses.at(-1).voiceName,voice)
  }
})

test('Russian Alex and Max record new immutable v4 tracks while old v2 retains historical voices',async()=>{
  const h=harness()
  for(const [id,voice,old] of [['alex','Enceladus','Alnilam'],['max','Alnilam','Orus']]){
    const legacy=await h.GET(h.request(id,'ru'))
    assert.equal(legacy.status,200)
    assert.equal(h.syntheses.at(-1).voiceName,old)
    const original=Buffer.from(await legacy.arrayBuffer())
    const path=coachIntroAudioPath(id,'ru')
    assert.equal(path,'/api/coaching/intro/ru/'+id+'?v=4')
    const request=new Request('https://holistichouse.vercel.app'+path)
    const first=await h.GET(request)
    assert.equal(first.status,200)
    assert.equal(h.syntheses.at(-1).voiceName,voice)
    assert.equal(h.syntheses.at(-1).text,getCoachPresentation(id,'ru').text)
    const bytes=Buffer.from(await first.arrayBuffer()), before=h.syntheses.length
    assert.deepEqual(Buffer.from(await (await h.GET(request)).arrayBuffer()),bytes)
    assert.equal(h.syntheses.length,before)
    assert.deepEqual(h.objects.get('v2/ru/'+id+'.mp3'),original)
    assert.ok(h.objects.has('v4/ru/'+id+'.mp3'))
    const disabled=harness({env:{}})
    assert.equal((await disabled.GET(request)).status,503)
    assert.equal(disabled.fishCalls,0)
  }
})

test('short in-session audio is cached separately, uses the approved voice and never replays the biography',async()=>{
  const h=harness()
  for(const id of legacyRecordedIds)for(const locale of ['ru','en']){
    const path=coachSessionOpeningAudioPath(id,locale)
    const version=id==='merlin'&&locale==='ru'?11:7
    assert.equal(path,'/api/coaching/intro/'+locale+'/'+id+'?v='+version)
    const request=new Request('https://holistichouse.vercel.app'+path)
    const line=coachSessionOpeningLine(id,locale)
    assert.ok(line.length<110)
    assert.equal((line.match(/\?/g)||[]).length,1)
    assert.notEqual(line,coachOpeningIntro(id,locale))
    const first=await h.GET(request)
    assert.equal(first.status,200,id+'/'+locale)
    const bytes=Buffer.from(await first.arrayBuffer())
    assert.equal(h.syntheses.at(-1).text,line)
    assert.equal(h.syntheses.at(-1).voiceName,approvedGeminiVoice(id,locale))
    assert.ok(h.objects.has('v'+version+'/'+locale+'/'+id+'.mp3'))
    const count=h.syntheses.length
    assert.deepEqual(Buffer.from(await (await h.GET(request)).arrayBuffer()),bytes)
    assert.equal(h.syntheses.length,count)
  }
  assert.equal(h.objects.size,16)
  assert.equal((await harness({env:{}}).GET(new Request('https://holistichouse.vercel.app'+coachSessionOpeningAudioPath('merlin','ru')))).status,503)
})

test('all eight missing approved greetings never substitute a different provider',async()=>{
  const h=harness({env:{}})
  for(const id of legacyRecordedIds)for(const locale of ['ru','en']){
    const response=await h.GET(new Request('https://holistichouse.vercel.app'+coachIntroAudioPath(id,locale)))
    assert.equal(response.status,503,id+'/'+locale)
  }
  assert.equal(h.fishCalls,0)
})

test('all admitted session openings are distinct, short and do not re-introduce the character',()=>{
 for(const locale of ['ru','en','es']){
   const lines=COACH_OPENING_PUBLIC_IDS.map(id=>coachSessionOpeningLine(id,locale))
   assert.equal(new Set(lines).size,COACH_OPENING_PUBLIC_IDS.length)
   for(const line of lines){assert.ok(line.length<110);assert.equal((line.match(/\?/g)||[]).length,1)}
 }
 const gate=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
 assert.match(gate,/coachIntroAudioPath\(personaId,lang\)/)
 assert.doesNotMatch(gate,/greetingQuote|fullGreeting|fallbackText:/)
})


test('Harry v6 uses the short name and current voice without replacing old recordings',async()=>{
 const h=harness(),original=await encodedFixture()
 for(const locale of ['en','ru']){
  const oldKey=(locale==='en'?'v4':'v2')+'/'+locale+'/harry.mp3'
  h.objects.set(oldKey,original)
  const path=coachIntroAudioPath('harry',locale)
  assert.equal(path,'/api/coaching/intro/'+locale+'/harry?v=6')
  const request=new Request('https://holistichouse.vercel.app'+path)
  assert.equal((await h.GET(request)).status,200)
  assert.equal(h.syntheses.at(-1).voiceName,approvedGeminiVoice('harry',locale))
  assert.doesNotMatch(h.syntheses.at(-1).text,/Harry Potter|Гарри Поттер/)
  assert.ok(h.objects.has('v6/'+locale+'/harry.mp3'))
  const before=h.syntheses.length
  assert.equal((await h.GET(request)).status,200)
  assert.equal(h.syntheses.length,before)
  assert.deepEqual(h.objects.get(oldKey),original)
 }
 assert.equal((await h.GET(new Request('https://holistichouse.vercel.app/api/coaching/intro/ru/mira?v=6'))).status,400)
 assert.equal(h.fishCalls,0)
 const disabled=harness({env:{}})
 assert.equal((await disabled.GET(new Request('https://holistichouse.vercel.app/api/coaching/intro/ru/harry?v=6'))).status,503)
 assert.equal(disabled.fishCalls,0)
})


test('archive-only reads accept either query order and keep the exact coach, language and recording',async()=>{
 const h=harness(),audio=await encodedFixture()
 const get=(path,query)=>h.GET(new Request('https://holistichouse.vercel.app/api/coaching/intro/'+path+'?'+query,
  {headers:{range:'bytes=0-1','x-vercel-ip-country':'CA'}}))
 for(const [path,version] of [['en/mira',4],['ru/mira',2]]){
  h.objects.set('v'+version+'/'+path+'.mp3',audio)
  for(const query of ['v='+version+'&archive=1','archive=1&v='+version]){
   const response=await get(path,query)
   assert.equal(response.status,206,query)
   assert.equal(response.headers.get('content-type'),'audio/mpeg')
   assert.equal(response.headers.get('content-range'),'bytes 0-1/'+audio.length)
   assert.deepEqual(Buffer.from(await response.arrayBuffer()),audio.subarray(0,2))
  }
 }
 for(const query of ['v=2&archive=1','archive=1&v=2']){
  for(const path of ['en/mira','ru/max']){
   const response=await get(path,query)
   assert.equal(response.status,404)
   assert.equal((await response.json()).error,'MY_COACH_INTRO_RECORDING_UNAVAILABLE')
  }
 }
 for(const query of ['archive=1','v=1&archive=1','archive=1&v=10','v=2&archive=1&archive=1',
  'archive=1&v=2&v=4','extra=x&archive=1&v=2','%61rchive=1&v=2','archive=%31&v=2','archive=1&v=%32']){
  const response=await get('en/mira',query)
  assert.equal(response.status,400,query)
  assert.equal((await response.json()).error,'MY_COACH_INTRO_INVALID')
 }
 assert.equal(h.rates.length,0)
 assert.equal(h.syntheses.length,0)
 assert.equal(h.fishCalls,0)
 assert.equal(h.writes,0)
})

test('a fresh Clarity opening uses its approved public track in eligible regions and serves the same archive everywhere',async()=>{
 const h=harness({env:{...free,VERCEL:'1'}})
 const req=(locale,country,query=locale==='ru'?'?v=12':'?v=8')=>new Request('https://holistichouse.vercel.app/api/coaching/intro/'+locale+'/merlin'+query,
   {headers:country?{'x-vercel-ip-country':country}:{}})
 for(const region of ['GB','DE',null]){
   assert.equal((await h.GET(req('ru',region))).status,503)
   assert.equal(h.rates.length,0)
 }
 assert.equal((await h.GET(req('es','US'))).status,503)
 assert.equal((await h.GET(req('ru','US','?v=12&archive=1'))).status,404)
 assert.equal(h.syntheses.length,0)
 assert.equal((await h.GET(req('ru','CA'))).status,200)
 assert.equal(h.syntheses.length,1)
 assert.equal(h.syntheses[0].text,coachOpeningRecordingLine('merlin','ru','contact-first'))
 assert.equal(h.syntheses[0].voiceName,approvedGeminiVoice('merlin','ru'))
 assert.equal((await h.GET(req('ru','GB','?v=12&archive=1'))).status,200)
 assert.equal(h.syntheses.length,1)
 assert.equal(h.fishCalls,0)
})

test('missing short recording can speak its exact public line with a local voice in the session language',async()=>{
 const path='/api/coaching/intro/ru/merlin?v=8'
 const line=coachOpeningRecordingLine('merlin','ru','contact-first')
 const local={lang:'ru_RU',localService:true},remote={lang:'ru-RU',localService:false},foreign={lang:'en-US',localService:true}
 for(const voices of [[remote,local],[foreign,remote],[]]){
   const urls=[],events=[]
   class Audio{
     play(){urls.push(this.src);return Promise.reject(Error('ARCHIVE_MISS'))}
     pause(){} removeAttribute(){} load(){}
   }
   class Utterance{constructor(text){this.text=text}}
   const environment={Audio,SpeechSynthesisUtterance:Utterance,setTimeout,clearTimeout,
     speechSynthesis:{getVoices:()=>voices,speak(utterance){
       assert.equal(utterance.voice,local);assert.equal(utterance.text,line);assert.equal(utterance.lang,'ru-RU')
       utterance.onstart();utterance.onend()
     }}}
   startDirectCoachIntroAudio(path,{archiveOnly:true,environment,locale:'ru',fallbackText:line,
     onStart:source=>events.push(source),onEnd:()=>events.push('end'),onError:()=>events.push('unavailable')})
   assert.equal(urls[0],path+'&archive=1','start happens in the original gesture')
   await new Promise(resolve=>setImmediate(resolve))
   assert.deepEqual(urls,[path+'&archive=1',path+'&archive=1'])
   assert.deepEqual(events,voices.includes(local)?['device','end']:['unavailable'])
 }
})


test('Russian Merlin greeting and all three opening revisions use Algieba without overwriting old recordings',async()=>{
 const h=harness({env:{...free,VERCEL:'1'}})
 const req=(version,locale='ru',id='merlin')=>new Request('https://holistichouse.vercel.app/api/coaching/intro/'+locale+'/'+id+'?v='+version,{headers:{'x-vercel-ip-country':'CA'}})
 assert.equal((await h.GET(req(2))).status,200)
 assert.equal(h.syntheses.at(-1).voiceName,'Sadaltager')
 const original=h.objects.get('v2/ru/merlin.mp3')
 for(const version of [10,11,12,13]){
   const first=await h.GET(req(version));assert.equal(first.status,200)
   assert.equal(h.syntheses.at(-1).voiceName,'Algieba')
   assert.ok(h.objects.has('v'+version+'/ru/merlin.mp3'))
   const count=h.syntheses.length
   const replay=await h.GET(req(version));assert.equal(replay.status,200)
   assert.deepEqual(Buffer.from(await first.arrayBuffer()),Buffer.from(await replay.arrayBuffer()))
   assert.equal(h.syntheses.length,count)
   assert.equal((await h.GET(req(version,'en'))).status,400)
   assert.equal((await h.GET(req(version,'ru','mira'))).status,400)
 }
 assert.deepEqual(h.objects.get('v2/ru/merlin.mp3'),original)
 assert.equal(h.fishCalls,0)
})


test('Carmen v15 remains a fixed RU/EN Despina recording after voice admission',async()=>{
 const h=harness({env:{...free,VERCEL:'1'}})
 for(const locale of ['ru','en']){
  const path=coachIntroAudioPath('carmen',locale)
  assert.equal(path,'/api/coaching/intro/'+locale+'/carmen?v=15')
  const req=()=>new Request('https://holistichouse.vercel.app'+path,{headers:{'x-vercel-ip-country':'CA'}})
  const archive=await h.GET(new Request(req().url+'&archive=1'));assert.equal(archive.status,404)
  const before=h.syntheses.length
  const first=await h.GET(req());assert.equal(first.status,200);assert.equal(h.syntheses.length,before+1)
  assert.equal(h.syntheses.at(-1).voiceName,'Despina');assert.equal(h.syntheses.at(-1).text,getCoachPresentation('carmen',locale).text)
  const replay=await h.GET(req());assert.equal(replay.status,200);assert.equal(h.syntheses.length,before+1)
  assert.deepEqual(Buffer.from(await first.arrayBuffer()),Buffer.from(await replay.arrayBuffer()))
 }
 assert.ok(COACH_OPENING_PUBLIC_IDS.includes('carmen'))
 assert.equal(coachIntroAudioPath('carmen','es'),null)
 const unsupported=await h.GET(new Request('https://holistichouse.vercel.app/api/coaching/intro/es/carmen?v=15'));assert.equal(unsupported.status,400)
 const wrong=await h.GET(new Request('https://holistichouse.vercel.app/api/coaching/intro/ru/mira?v=15'));assert.equal(wrong.status,400)
 const old=await h.GET(new Request('https://holistichouse.vercel.app/api/coaching/intro/ru/carmen?v=2'));assert.equal(old.status,400)
 const blocked=harness({env:{...free,VERCEL:'1'}});assert.equal((await blocked.GET(new Request('https://holistichouse.vercel.app/api/coaching/intro/ru/carmen?v=15',{headers:{'x-vercel-ip-country':'DE'}}))).status,503);assert.equal(blocked.syntheses.length,0)
})


test('Cleopatra v16 records fixed RU/EN Callirrhoe only, with immutable replay after voice admission',async()=>{
 const h=harness({env:{...free,VERCEL:'1'}})
 for(const locale of ['ru','en']){
  const path=coachIntroAudioPath('cleopatra',locale)
  assert.equal(path,'/api/coaching/intro/'+locale+'/cleopatra?v=16')
  const req=()=>new Request('https://holistichouse.vercel.app'+path,{headers:{'x-vercel-ip-country':'CA'}})
  assert.equal((await h.GET(new Request(req().url+'&archive=1'))).status,404)
  const before=h.syntheses.length
  const first=await h.GET(req());assert.equal(first.status,200);assert.equal(h.syntheses.length,before+1)
  assert.equal(h.syntheses.at(-1).voiceName,'Callirrhoe');assert.equal(h.syntheses.at(-1).text,getCoachPresentation('cleopatra',locale).text)
  const replay=await h.GET(req());assert.equal(replay.status,200);assert.equal(h.syntheses.length,before+1)
  assert.deepEqual(Buffer.from(await first.arrayBuffer()),Buffer.from(await replay.arrayBuffer()))
  assert.ok(h.objects.has('v16/'+locale+'/cleopatra.mp3'))
  const input={provider:'gemini_tts_free',personaId:'cleopatra',locale,voiceName:'Callirrhoe',text:getCoachPresentation('cleopatra',locale).text,voiceConsent:true,cloudVoiceConsent:true,trainingUseConsent:true}
  assert.equal(normalizeGeminiCoachTtsInput(input).voiceName,'Callirrhoe')
  assert.throws(()=>normalizeGeminiCoachTtsInput({...input,voiceConsent:false}),/GEMINI_COACH_TTS_INVALID/)
  assert.throws(()=>normalizeGeminiCoachTtsInput({...input,voiceName:'Kore'},{preserveRecordedVoice:true}),/GEMINI_COACH_TTS_INVALID/)
 }
 assert.ok(COACH_OPENING_PUBLIC_IDS.includes('cleopatra'))
 assert.equal(coachIntroAudioPath('cleopatra','es'),null)
 assert.equal((await h.GET(new Request('https://holistichouse.vercel.app/api/coaching/intro/es/cleopatra?v=16'))).status,400)
 assert.equal((await h.GET(new Request('https://holistichouse.vercel.app/api/coaching/intro/ru/mira?v=16'))).status,400)
 assert.equal((await h.GET(new Request('https://holistichouse.vercel.app/api/coaching/intro/ru/cleopatra?v=15'))).status,400)
 const blocked=harness({env:{...free,VERCEL:'1'}})
 assert.equal((await blocked.GET(new Request('https://holistichouse.vercel.app/api/coaching/intro/ru/cleopatra?v=16',{headers:{'x-vercel-ip-country':'DE'}}))).status,503)
 assert.equal(blocked.syntheses.length,0)
 assert.equal(h.fishCalls,0)
})

test('editorial path aliases serve only exact immutable archived recordings, including proxy queries and ranges',async()=>{
 const origin='https://holistichouse.vercel.app'
 const mp3=await encodedFixture()
 const h=harness({env:{}})
 for(const [id,version] of [['carmen','v15'],['cleopatra','v16']])for(const locale of ['ru','en']){
  const path='/api/coaching/intro/'+locale+'/'+id+'-'+version
  assert.equal((await h.GET(new Request(origin+path))).status,404)
  h.objects.set(version+'/'+locale+'/'+id+'.mp3',mp3)
  for(const suffix of ['', '?proxy=1&v=2&text=ignored', '/']){
   const response=await h.GET(new Request(origin+path+suffix))
   assert.equal(response.status,200)
   assert.equal(response.headers.get('content-type'),'audio/mpeg')
   assert.equal(response.headers.get('accept-ranges'),'bytes')
   assert.match(response.headers.get('cache-control'),/immutable/)
   assert.deepEqual(Buffer.from(await response.arrayBuffer()),mp3)
  }
  const partial=await h.GET(new Request(origin+path,{headers:{Range:'bytes=0-1'}}))
  assert.equal(partial.status,206)
  assert.equal(partial.headers.get('content-range'),'bytes 0-1/'+mp3.length)
  assert.deepEqual(Buffer.from(await partial.arrayBuffer()),mp3.subarray(0,2))
  const invalid=await h.GET(new Request(origin+path,{headers:{Range:'bytes=99999999-'}}))
  assert.equal(invalid.status,416)
  assert.equal(invalid.headers.get('content-range'),'bytes */'+mp3.length)
  const cross=await h.GET(new Request(origin+path,{headers:{'sec-fetch-site':'cross-site'}}))
  assert.equal(cross.status,403)
 }
 for(const path of ['/es/carmen-v15','/ru/carmen-v16','/en/cleopatra-v15','/ru/mira-v15']){
  assert.equal((await h.GET(new Request(origin+'/api/coaching/intro'+path))).status,400)
 }
 const failure=harness({lookupError:true})
 assert.equal((await failure.GET(new Request(origin+'/api/coaching/intro/en/carmen-v15'))).status,503)
 for(const candidate of [h,failure]){
  assert.equal(candidate.syntheses.length,0)
  assert.equal(candidate.rates.length,0)
  assert.equal(candidate.writes,0)
  assert.equal(candidate.fishCalls,0)
 }
})


test('new voice-released modules have their exact presentation archive and use Live for ordinary opening',()=>{
 for(const [id,v,voice] of [['carmen',15,'Despina'],['cleopatra',16,'Callirrhoe'],['dion',18,'Rasalgethi']])for(const locale of ['ru','en']){
  assert.equal(coachIntroAudioPath(id,locale),'/api/coaching/intro/'+locale+'/'+id+'?v='+v)
  assert.equal(approvedGeminiVoice(id,locale),voice)
  assert.equal(coachSessionOpeningAudioPath(id,locale),null)
  assert.ok(coachSessionOpeningLine(id,locale))
 }
})
