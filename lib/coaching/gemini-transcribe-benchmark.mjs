// Gemini Developer API candidate for non-private benchmark audio only.
// No runtime route imports this module. Free-tier data may improve Google products.
import {reserveStart,LEDGER_DIR} from './gemini-live-stt-benchmark.mjs'
export const GEMINI_TRANSCRIBE_MODEL='models/gemini-3.5-transcribe'
export const GEMINI_TRANSCRIBE_V1_MODEL='gemini-transcribe-1'
const validModel=model=>model===GEMINI_TRANSCRIBE_MODEL||model===GEMINI_TRANSCRIBE_V1_MODEL
export const GEMINI_TRANSCRIBE_API_REVISION='2026-05-20'
const URL='https://generativelanguage.googleapis.com/v1beta/interactions'
const languages={ru:'ru-RU',en:'en-US',es:'es-ES'}
const glossary={ru:['психотерапия','расстановки','Рейки','гомеопатия','контрперенос'],en:['psychotherapy','constellations','Reiki','homeopathy','countertransference'],es:['psicoterapia','constelaciones','Reiki','homeopatía','contratransferencia']}
export function geminiTranscribePayload(wav,locale,{hints=false,vocabulary=false,model=GEMINI_TRANSCRIBE_MODEL}={}){
  if(!validModel(model))throw Error('STT_UNSUPPORTED_MODEL')
  if(!Buffer.isBuffer(wav)||wav.length<44||wav.length>480044||wav.toString('ascii',0,4)!=='RIFF'||wav.toString('ascii',8,12)!=='WAVE')throw Error('INVALID_WAV')
  if(!Object.hasOwn(languages,locale))throw Error('INVALID_LANGUAGE')
  if(model===GEMINI_TRANSCRIBE_V1_MODEL&&(wav.length<=44||wav.length%2!==0||wav.readUInt32LE(4)!==wav.length-8||wav.toString('ascii',12,16)!=='fmt '||wav.readUInt32LE(16)!==16||wav.readUInt16LE(20)!==1||wav.readUInt16LE(22)!==1||wav.readUInt32LE(24)!==16000||wav.readUInt32LE(28)!==32000||wav.readUInt16LE(32)!==2||wav.readUInt16LE(34)!==16||wav.toString('ascii',36,40)!=='data'||wav.readUInt32LE(40)!==wav.length-44))throw Error('INVALID_SYNTHETIC_WAV')
  return {model,store:false,stream:false,
    input:[{type:'audio',mime_type:'audio/wav',data:wav.toString('base64')}],
    generation_config:{transcription_config:{
      mode:{type:'verbatim'},
      language_codes:hints?[languages[locale]]:[],
      ...(vocabulary?{custom_vocabulary:glossary[locale]}:{})
    }}}
}
export function geminiTranscriptText(body){
  if(body?.status!=='completed'||!Array.isArray(body.steps))return null
  const text=body.steps.filter(s=>s?.type==='model_output'&&Array.isArray(s.content))
    .flatMap(s=>s.content).filter(p=>p?.type==='text'&&typeof p.text==='string').map(p=>p.text).join(' ').trim()
  return text&&text.length<=12000?text:null
}
export function freeBatchKey(env=process.env,model=GEMINI_TRANSCRIBE_MODEL){
  if(!validModel(model))throw Error('STT_UNSUPPORTED_MODEL')
  if(env.HH_GEMINI_TRANSCRIBE_FREE_BENCHMARK_CONFIRMED!=='true'||env.HH_GEMINI_TRANSCRIBE_SYNTHETIC_DATA_ACK!=='true'||!env.HH_GEMINI_TRANSCRIBE_BENCHMARK_KEY)throw Error('BENCHMARK_NOT_AUTHORIZED')
  if(model===GEMINI_TRANSCRIBE_V1_MODEL&&(env.HH_GEMINI_TRANSCRIBE_1_FREE_CONFIRMED!=='true'||env.HH_GEMINI_TRANSCRIBE_1_EXCLUSIVE_PROJECT!=='true'))throw Error('BENCHMARK_V1_NOT_AUTHORIZED')
  return env.HH_GEMINI_TRANSCRIBE_BENCHMARK_KEY
}
export async function transcribeGeminiBenchmark(wav,locale,{env=process.env,fetcher=fetch,hints=false,vocabulary=false,model=GEMINI_TRANSCRIBE_MODEL,dir=LEDGER_DIR}={}){
  const key=freeBatchKey(env,model)
  const payload=geminiTranscribePayload(wav,locale,{hints,vocabulary,model})
  if(model===GEMINI_TRANSCRIBE_V1_MODEL)reserveStart(wav.subarray(44),{dir})
  const response=await fetcher(URL,{method:'POST',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000),
    headers:{'Content-Type':'application/json','Api-Revision':GEMINI_TRANSCRIBE_API_REVISION,'x-goog-api-key':key},body:JSON.stringify(payload)})
  if(!response.ok)throw Error(response.status===429?'STT_QUOTA':'STT_PROVIDER_ERROR')
  return geminiTranscriptText(await response.json())
}
