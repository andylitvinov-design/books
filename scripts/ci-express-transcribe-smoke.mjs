// One manual synthetic-only smoke. No customer audio, uploads or raw output.
import {appendFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {performance} from 'node:perf_hooks'
const phrases={
 ru:['Да, я готов','Нет, не хочу','Не семь, а четыре'],
 en:['Yes, I am ready','No, not now','Not seven, but four'],
 es:['Sí, estoy listo','No, ahora no','No siete, sino cuatro']
}
export const FIXTURES=Object.freeze(['readiness','refusal','number-correction'].flatMap((kind,i)=>Object.entries(phrases).map(([locale,items])=>Object.freeze({id:locale+'-'+kind,locale,reference:items[i]}))))
const words=s=>String(s).normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]
export function score(reference,hypothesis){
 const a=words(reference),b=words(hypothesis)
 let row=Array.from({length:b.length+1},(_,i)=>i)
 for(let i=0;i<a.length;i++){
  const next=[i+1]
  for(let j=0;j<b.length;j++)next.push(Math.min(next[j]+1,row[j+1]+1,row[j]+(a[i]===b[j]?0:1)))
  row=next
 }
 return {referenceWords:a.length,errors:row[b.length],exact:row[b.length]===0}
}
export function makeWav(pcm){
 if(!Buffer.isBuffer(pcm)||pcm.length<3200||pcm.length>384000||pcm.length%2)throw Error('INVALID_SYNTHETIC_PCM')
 const out=Buffer.alloc(44+pcm.length)
 out.write('RIFF',0);out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8)
 out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(1,22)
 out.writeUInt32LE(16000,24);out.writeUInt32LE(32000,28);out.writeUInt16LE(2,32);out.writeUInt16LE(16,34)
 out.write('data',36);out.writeUInt32LE(pcm.length,40);pcm.copy(out,44)
 return out
}
const allowed=new Set(['STT_QUOTA','STT_PROVIDER_ERROR','STT_TIMEOUT','STT_PROTOCOL_ERROR','STT_PROVIDER_UNAVAILABLE','STT_PROVIDER_CLOSED','STT_SOCKET_UNAVAILABLE','STT_UNEXPECTED_FINAL','STT_EMPTY_OR_INVALID','FREE_QUOTA_EXHAUSTED','LOCAL_TTS_UNAVAILABLE','INVALID_SYNTHETIC_PCM','EMPTY_TRANSCRIPT','HTTP_400','HTTP_401','HTTP_403','HTTP_404','HTTP_429'])
const safeError=e=>allowed.has(e?.message)?e.message:'PROVIDER_OR_LOCAL_ERROR'
export async function runSmoke({synthesize,batch,live,wav=makeWav,clock=()=>performance.now()}){
 const rows=[];let stopped=null,firstPcm=null,attempted=0
 async function attempt(f,model,bytes,request){
  const at=clock();attempted++
  try{
   const text=await request(bytes,f.locale)
   if(typeof text!=='string'||!text.trim()||text.length>1200)throw Error('EMPTY_TRANSCRIPT')
   rows.push({id:f.id,model,locale:f.locale,latencyMs:Math.max(0,Math.round(clock()-at)),...score(f.reference,text)})
  }catch(e){stopped=safeError(e);rows.push({id:f.id,model,locale:f.locale,error:stopped})}
 }
 for(const f of FIXTURES){
  let pcm,audio
  try{pcm=synthesize(f);audio=wav(pcm)}catch(e){stopped=safeError(e);break}
  if(!firstPcm)firstPcm=pcm
  await attempt(f,'gemini-3.5-transcribe',audio,batch)
  if(stopped)break
 }
 if(!stopped&&firstPcm)await attempt(FIXTURES[0],'gemini-3.5-transcribe-live',firstPcm,live)
 const successful=rows.filter(r=>!r.error)
 return {modelExecuted:attempted>0,attempted,planned:10,recognized:successful.length,stopped,partial:successful.length!==10,customerAudio:false,rows}
}
export function summary(r){
 const lines=['## Gemini Transcribe — synthetic smoke','No customer audio; unbilled project is owner-attested, not independently verified.','Synthetic access/quality smoke, not live client acceptance or comparative accuracy.','Requests: '+r.attempted+'/'+r.planned+'; recognized: '+r.recognized+'; stopped: '+(r.stopped||'none')+'; partial: '+r.partial]
 for(const model of ['gemini-3.5-transcribe','gemini-3.5-transcribe-live'])for(const locale of ['ru','en','es']){
  const rows=r.rows.filter(x=>x.model===model&&x.locale===locale&&!x.error)
  if(!rows.length)continue
  const n=rows.reduce((sum,x)=>sum+x.referenceWords,0),errors=rows.reduce((sum,x)=>sum+x.errors,0)
  lines.push(model+' '+locale+': '+rows.length+' clips; exact normalized matches '+rows.filter(x=>x.exact).length+'; lexical WER '+(100*errors/n).toFixed(1)+'%; request ms '+rows.map(x=>x.latencyMs).join(', '))
 }
 return lines.join('\n')+'\n'
}
async function main(){
 const env=process.env
 if(env.GITHUB_ACTIONS!=='true'||env.GITHUB_EVENT_NAME!=='workflow_dispatch'||env.GITHUB_REPOSITORY!=='andylitvinov-design/books'||env.GITHUB_REF!=='refs/heads/codex/bootstrap-books'||env.GITHUB_RUN_ATTEMPT!=='1'||env.HH_GEMINI_TRANSCRIBE_FREE_BENCHMARK_CONFIRMED!=='true'||env.HH_GEMINI_TRANSCRIBE_SYNTHETIC_DATA_ACK!=='true'||!env.HH_GEMINI_TRANSCRIBE_BENCHMARK_KEY){console.error('BENCHMARK_NOT_AUTHORIZED_OR_KEY_MISSING');process.exitCode=1;return}
 let dir
 try{
  const root=resolve('.hh-transcribe-source/lib/coaching')
  const batchModule=await import(pathToFileURL(join(root,'gemini-transcribe-benchmark.mjs')).href)
  const liveModule=await import(pathToFileURL(join(root,'gemini-live-stt-benchmark.mjs')).href)
  dir=mkdtempSync(join(tmpdir(),'hh-express-stt-'));liveModule.initLedger(dir)
  const report=await runSmoke({synthesize:liveModule.synthesizeFixture,
   batch:async (audio,locale)=>batchModule.transcribeGeminiBenchmark(audio,locale,{hints:true,env,fetcher:async (url,options)=>{
     const response=await fetch(url,options)
     if([400,401,403,404,429].includes(response.status))throw Error('HTTP_'+response.status)
     return response
   }}),
   live:async (pcm,locale)=>(await liveModule.streamSyntheticPcm(pcm,locale,{hints:true,dir,timeoutMs:30000,env:{
    HH_GEMINI_LIVE_STT_FREE_CONFIRMED:'true',HH_GEMINI_LIVE_STT_SYNTHETIC_ONLY:'true',HH_GEMINI_LIVE_STT_EXCLUSIVE_PROJECT:'true',HH_GEMINI_LIVE_STT_TEST_KEY:env.HH_GEMINI_TRANSCRIBE_BENCHMARK_KEY
   }})).text})
  const output=summary(report);console.log(output)
  if(env.GITHUB_STEP_SUMMARY)appendFileSync(env.GITHUB_STEP_SUMMARY,output)
  if(report.partial)process.exitCode=1
 }catch{console.error('SYNTHETIC_SMOKE_SETUP_FAILED');process.exitCode=1}
 finally{if(dir)rmSync(dir,{recursive:true,force:true})}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await main()
