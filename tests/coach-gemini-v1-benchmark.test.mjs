import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {GEMINI_TRANSCRIBE_MODEL,GEMINI_TRANSCRIBE_V1_MODEL,geminiTranscribePayload,transcribeGeminiBenchmark} from '../lib/coaching/gemini-transcribe-benchmark.mjs'
import {MODEL,MODEL_V1,setupFrame,initLedger,streamSyntheticPcm} from '../lib/coaching/gemini-live-stt-benchmark.mjs'
import {aggregateLiveComparison,V1_PROVIDERS} from '../scripts/coach-speech-live-compare.mjs'
const batchEnv={HH_GEMINI_TRANSCRIBE_FREE_BENCHMARK_CONFIRMED:'true',HH_GEMINI_TRANSCRIBE_SYNTHETIC_DATA_ACK:'true',HH_GEMINI_TRANSCRIBE_BENCHMARK_KEY:'mock',HH_GEMINI_TRANSCRIBE_1_FREE_CONFIRMED:'true',HH_GEMINI_TRANSCRIBE_1_EXCLUSIVE_PROJECT:'true'}
const liveEnv={HH_GEMINI_LIVE_STT_FREE_CONFIRMED:'true',HH_GEMINI_LIVE_STT_SYNTHETIC_ONLY:'true',HH_GEMINI_LIVE_STT_EXCLUSIVE_PROJECT:'true',HH_GEMINI_LIVE_STT_TEST_KEY:'mock',HH_GEMINI_TRANSCRIBE_LIVE_1_FREE_CONFIRMED:'true'}
const pcm=Buffer.alloc(6400,1),wav=Buffer.alloc(44+pcm.length)
wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8)
wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22)
wav.writeUInt32LE(16000,24);wav.writeUInt32LE(32000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34)
wav.write('data',36);wav.writeUInt32LE(pcm.length,40);pcm.copy(wav,44)
function ledger(t){const dir=mkdtempSync(join(tmpdir(),'hh-stt-v1-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));initLedger(dir);return dir}
class Socket extends EventTarget{
  readyState=1;bufferedAmount=0;frames=[];closed=false
  constructor(){super();queueMicrotask(()=>this.dispatchEvent(new Event('open')))}
  message(data){queueMicrotask(()=>this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(data)})))}
  send(raw){const f=JSON.parse(raw);this.frames.push(f);if(f.setup)this.message({setupComplete:{}});if(f.realtimeInput?.activityEnd)this.message({serverContent:{inputTranscription:{text:'Рейки'}}})}
  close(){this.closed=true;this.readyState=3}
}
test('explicit V1 models and unchanged legacy defaults; unknown models rejected',()=>{
  assert.equal(geminiTranscribePayload(wav,'ru').model,GEMINI_TRANSCRIBE_MODEL)
  assert.equal(setupFrame('ru').setup.model,MODEL)
  const b=geminiTranscribePayload(wav,'ru',{model:GEMINI_TRANSCRIBE_V1_MODEL,hints:true,vocabulary:true})
  assert.equal(b.model,'gemini-transcribe-1');assert.equal(b.store,false);assert.equal(b.stream,false)
  assert.equal(b.generation_config.transcription_config.mode.type,'verbatim');assert.deepEqual(b.generation_config.transcription_config.language_codes,['ru-RU'])
  const l=setupFrame('es',{model:MODEL_V1,hints:true,vocabulary:true}).setup
  assert.equal(l.model,'models/gemini-transcribe-live-1');assert.equal(l.inputAudioTranscription.mode,'VERBATIM');assert.deepEqual(l.inputAudioTranscription.languageCodes,['es-ES'])
  assert.throws(()=>geminiTranscribePayload(wav,'ru',{model:'arbitrary'}),/UNSUPPORTED_MODEL/)
  assert.throws(()=>setupFrame('ru',{model:'arbitrary'}),/UNSUPPORTED_MODEL/)
})
test('new batch rejects unverified free project, malformed PCM WAV, and missing quota ledger before fetch',async t=>{
  const dir=ledger(t);let calls=0;const fetcher=async()=>{calls++;throw Error('must not fetch')}
  const base={env:batchEnv,model:GEMINI_TRANSCRIBE_V1_MODEL,dir,fetcher}
  for(const key of ['HH_GEMINI_TRANSCRIBE_1_FREE_CONFIRMED','HH_GEMINI_TRANSCRIBE_1_EXCLUSIVE_PROJECT','HH_GEMINI_TRANSCRIBE_SYNTHETIC_DATA_ACK'])await assert.rejects(transcribeGeminiBenchmark(wav,'ru',{...base,env:{...batchEnv,[key]:undefined}}),/NOT_AUTHORIZED/)
  const bad=Buffer.from(wav);bad.writeUInt32LE(8000,24)
  await assert.rejects(transcribeGeminiBenchmark(bad,'ru',base),/INVALID_SYNTHETIC_WAV/)
  await assert.rejects(transcribeGeminiBenchmark(wav,'ru',{...base,dir:join(dir,'missing')}),/QUOTA_LOCK_UNAVAILABLE/)
  assert.equal(calls,0)
})
test('V1 batch and live reserve same quota ledger; one HTTP and one socket, no third request',async t=>{
  const dir=ledger(t);let http=0,connects=0,ws
  const opts={env:batchEnv,dir,model:GEMINI_TRANSCRIBE_V1_MODEL,fetcher:async(url,options)=>{http++;assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/interactions');assert.equal(JSON.parse(options.body).model,'gemini-transcribe-1');return {ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:'Рейки'}]}]})}}}
  assert.equal(await transcribeGeminiBenchmark(wav,'ru',opts),'Рейки')
  const live={env:liveEnv,dir,model:MODEL_V1,pace:async()=>{},connect:()=>{connects++;ws=new Socket();return ws}}
  await assert.rejects(streamSyntheticPcm(pcm,'ru',{...live,env:{...liveEnv,HH_GEMINI_TRANSCRIBE_LIVE_1_FREE_CONFIRMED:undefined}}),/V1_NOT_AUTHORIZED/)
  assert.equal(connects,0)
  assert.equal((await streamSyntheticPcm(pcm,'ru',live)).text,'Рейки');assert.equal(ws.frames[0].setup.model,MODEL_V1);assert.equal(ws.closed,true)
  await assert.rejects(transcribeGeminiBenchmark(wav,'ru',opts),/FREE_QUOTA_EXHAUSTED/)
  assert.equal(http,1);assert.equal(connects,1);assert.equal(JSON.parse(readFileSync(join(dir,'quota.json'),'utf8')).length,2)
})
test('V1 HTTP 429 consumes reservation and does not retry',async t=>{
  const dir=ledger(t);let calls=0
  await assert.rejects(transcribeGeminiBenchmark(wav,'ru',{env:batchEnv,dir,model:GEMINI_TRANSCRIBE_V1_MODEL,fetcher:async()=>{calls++;return {ok:false,status:429}}}),/STT_QUOTA/)
  assert.equal(calls,1);assert.equal(JSON.parse(readFileSync(join(dir,'quota.json'),'utf8')).length,1)
})
test('V1 comparison requires five providers and matching audio; failures not credited to fallback',()=>{
  const f={id:'ru-short-1',locale:'ru',category:'short',critical:true,reference:'Рейки'}
  const make=(provider,i)=>({fixtureId:f.id,locale:'ru',audioId:'a'.repeat(64),seconds:1,primaryModel:i<3?provider:MODEL,attemptedProvider:provider,hints:false,vocabulary:false,primary:i<3?{text:'Рейки',latencyMs:500}:null,fallback:i<3?null:{provider,text:'Рейки',latencyMs:100},reason:null,partial:true})
  const rows=V1_PROVIDERS.map(make)
  assert.equal(aggregateLiveComparison([f],rows.slice(0,4),{v1:true}).complete,false)
  const result=aggregateLiveComparison([f],rows,{v1:true});assert.equal(result.reports.length,5);assert.equal(result.realClientAcceptance,false)
  assert.throws(()=>aggregateLiveComparison([f],[rows[0],{...rows[1],audioId:'b'.repeat(64)}],{v1:true}),/AUDIO_MISMATCH/)
  assert.throws(()=>aggregateLiveComparison([f],[{...rows[2],primaryModel:MODEL}],{v1:true}),/UNEXPECTED_RESULT/)
  assert.throws(()=>aggregateLiveComparison([f],[{...rows[2],vocabulary:true}],{v1:true}),/VOCABULARY_DISABLED/)
  rows[2]={...rows[2],primary:null,fallback:rows[3].fallback,reason:'STT_PROVIDER_ERROR'}
  assert.equal(aggregateLiveComparison([f],rows,{v1:true}).reports[2].overall.coverage,0)
})
