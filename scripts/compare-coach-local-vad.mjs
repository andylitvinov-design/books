// Offline synthetic fixtures only. Run with the isolated QA packages documented in
// docs/coaching/coach-local-qa-7034.md. Nothing here is served by the site.
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import {GeminiLiveBargeDetector,geminiLiveAudioRms} from '../lib/coaching/gemini-live-transport.mjs'
const root=process.env.HH_VAD_QA_MODULES
assert.ok(root,'An isolated QA node_modules directory is required')
const require=createRequire(import.meta.url)
const vadRoot=resolve(root,'@ricky0123/vad-web')
const ortRoot=resolve(root,'onnxruntime-web')
assert.equal(require(vadRoot+'/package.json').version,'0.0.31')
assert.equal(require(ortRoot+'/package.json').version,'1.31.1')
const voice=(lang,phrase)=>{
 const wav=execFileSync('espeak-ng',['-v',lang,'--stdout',phrase])
 const pcm=execFileSync('ffmpeg',['-loglevel','error','-i','pipe:0','-ar','16000','-ac','1','-f','f32le','pipe:1'],{input:wav})
 return new Float32Array(pcm.buffer,pcm.byteOffset,pcm.length/4)
}
const tests=[]
for(const [lang,a,b] of [['ru','Да','Сейчас проверим звук'],['en','Yes','We can check the sound']]){
 const short=voice(lang,a),long=voice(lang,b)
 const echo=long.map(v=>v*.26)
 tests.push([lang+' short',short,false,true],[lang+' normal',long,false,true],[lang+' quiet',long.map(v=>v*.10),false,true],[lang+' echo',echo,true,false],[lang+' interrupt',echo.map((v,i)=>v+(short[i-1600]||0)),true,true])
}
let seed=7034
tests.push(['silence',new Float32Array(16000),false,false],['noise',Float32Array.from({length:16000},()=>((seed=seed*16807%2147483647)/2147483647-.5)*.06),false,false])
const start=performance.now(),rss=process.memoryUsage().rss
const ort=require(ortRoot+'/dist/ort.wasm.min.js')
ort.env.wasm.numThreads=1
const {Silero}=require(vadRoot+'/dist/models/silero.js')
const {FrameProcessor,defaultFrameProcessorOptions}=require(vadRoot+'/dist/frame-processor.js')
const bytes=readFileSync(vadRoot+'/dist/silero_vad_v5.onnx')
assert.equal(createHash('sha256').update(bytes).digest('hex'),'2623a2953f6ff3d2c1e61740c6cdb7168133479b267dfef114a4a3cc5bdd788f')
const model=await Silero.new(ort,async()=>bytes)
const coldMs=performance.now()-start,results=[]
let frames=0
const cpu=process.cpuUsage()
for(const [name,signal,protectedPlayback,expected] of tests){
 const rms=new GeminiLiveBargeDetector()
 const vad=new FrameProcessor(model.process,model.reset_state,defaultFrameProcessorOptions,32)
 vad.reset();vad.resume()
 const row={name,expected,rmsMs:null,sileroMs:null}
 for(let i=-512*8;i<signal.length+512*50;i+=512){
   const frame=new Float32Array(512)
   if(i>=0)frame.set(signal.subarray(i,i+512))
   const ms=(i+512)/16
   if(['active','interrupt'].includes(rms.sample(geminiLiveAudioRms(frame),protectedPlayback,32)))row.rmsMs??=ms
   await vad.process(frame,e=>{if(e.msg==='SPEECH_REAL_START')row.sileroMs??=ms})
   frames++
 }
 results.push(row)
}
const consumed=process.cpuUsage(cpu)
console.log(JSON.stringify({coldMs,rssDelta:process.memoryUsage().rss-rss,cpuMs:(consumed.user+consumed.system)/1000,frames,results},null,2))
await model.release()
