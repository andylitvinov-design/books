#!/usr/bin/env node
// Express Anti-Stress isolated synthetic-only pilot. No mic, no file input,
// no client/Daybook access, no deployment or automatic provider fallback.
// Run: node scripts/express-transcribe-pilot.mjs --check-only
// Optional real test: node scripts/express-transcribe-pilot.mjs --run --output=/private/run.json --offset=0 --limit=10
// The existing benchmark provider enforces a separately verified non-billed
// key and explicit synthetic-data acknowledgement. Never use a live key.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {writeFile} from 'node:fs/promises'
import {performance} from 'node:perf_hooks'
import {transcribeGeminiBenchmark} from '../lib/coaching/gemini-transcribe-benchmark.mjs'

const coachChoices={
 mira:{ru:'На пол',en:'The floor',es:'El suelo'},
 harry:{ru:'Плечи',en:'The shoulders',es:'Los hombros'},
 sofia:{ru:'Добрая фраза',en:'A kind phrase',es:'Una frase amable'},
 alex:{ru:'Не сейчас, а позже',en:'Not now, later',es:'Ahora no, más tarde'},
 merlin:{ru:'Зрительная точка',en:'A visual point',es:'Un punto visual'},
 genie:{ru:'Обычный предмет',en:'An ordinary object',es:'Un objeto común'},
 max:{ru:'Открыть блокнот',en:'Open a notebook',es:'Abrir un cuaderno'}
}
const phrases={
 ru:['Да, я готов','Нет, не хочу','Не семь, а четыре','Не знаю, может быть'],
 en:['Yes, I am ready','No, not now','Not seven, but four','I do not know, maybe'],
 es:['Sí, estoy listo','No, ahora no','No siete, sino cuatro','No lo sé, quizás']
}
const categories=['readiness','refusal','numbers','ambiguous','neutral_anchor']
const fixtures=Object.entries(coachChoices).flatMap(([coach,choices])=>Object.keys(phrases).flatMap(locale=>
 [...phrases[locale],choices[locale]].map((reference,i)=>({
  id:locale+'-express-'+coach+'-'+categories[i],locale,category:categories[i],
  critical:i!==4,reference,coach
 }))))
if(fixtures.length!==105||new Set(fixtures.map(f=>f.id)).size!==105)throw Error('EXPRESS_FIXTURE_INVALID')
const voice={ru:'ru',en:'en-us',es:'es'}
function synthesize(f){
 const source=execFileSync('espeak',['-v',voice[f.locale],'-s','145','--stdout',f.reference],{timeout:5000,maxBuffer:2000000})
 const pcm=execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-f','wav','-i','pipe:0','-ar','16000','-ac','1','-f','s16le','pipe:1'],{input:source,timeout:5000,maxBuffer:500000})
 if(pcm.length<3200||pcm.length>384000||pcm.length%2)throw Error('EXPRESS_SYNTHETIC_PCM_INVALID')
 const wav=Buffer.alloc(44+pcm.length)
 wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8)
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22)
 wav.writeUInt32LE(16000,24);wav.writeUInt32LE(32000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34)
 wav.write('data',36);wav.writeUInt32LE(pcm.length,40);pcm.copy(wav,44)
 return wav
}
const args=process.argv.slice(2)
const check=args.includes('--check-only'),run=args.includes('--run')
const get=(name)=>args.find(a=>a.startsWith(name+'='))?.slice(name.length+1)
if(check===run||args.some(a=>!['--check-only','--run'].includes(a)&&!/^--(?:output|offset|limit|fixtures)=.+$/u.test(a)))throw Error('USE_CHECK_ONLY_OR_RUN')
const limit=Number(get('--limit')??10),offset=Number(get('--offset')??0)
if(!Number.isInteger(limit)||limit<1||limit>10||!Number.isInteger(offset)||offset<0||offset>=fixtures.length)throw Error('INVALID_BOUNDED_BATCH')
if(run&&(!get('--output')||process.env.HH_GEMINI_TRANSCRIBE_FREE_BENCHMARK_CONFIRMED!=='true'||process.env.HH_GEMINI_TRANSCRIBE_SYNTHETIC_DATA_ACK!=='true'||!process.env.HH_GEMINI_TRANSCRIBE_BENCHMARK_KEY))throw Error('BENCHMARK_NOT_AUTHORIZED')
if(get('--fixtures'))await writeFile(get('--fixtures'),JSON.stringify({version:'hh-express-synthetic-v1',notice:'Fixed generated speech; no actual client data.',fixtures},null,2),{flag:'wx',mode:0o600})
const results=[];let stopped=false,attempted=0
for(const [i,f] of fixtures.entries()){
 const wav=synthesize(f),audioId=createHash('sha256').update(wav).digest('hex')
 let text=null,latencyMs=null
 if(run&&!stopped&&i>=offset&&i<offset+limit){
  attempted++
  const start=performance.now()
  try{text=await transcribeGeminiBenchmark(wav,f.locale,{hints:true})}
  catch{stopped=true}
  latencyMs=Math.round(performance.now()-start)
 }
 results.push({id:f.id,audioId,text,latencyMs})
}
if(run)await writeFile(get('--output'),JSON.stringify({name:'gemini-3.5-transcribe-express-synthetic',results},null,2),{flag:'wx',mode:0o600})
console.log(JSON.stringify({validatedClips:fixtures.length,coaches:7,languages:3,attempted,recognizedClips:results.filter(r=>r.text).length,stopped,modelExecuted:attempted>0,partial:attempted!==fixtures.length,customerAudio:false}))
