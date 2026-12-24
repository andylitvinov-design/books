// Explicit one-off offline operation. No automatic publication, retries or paid fallback.
import {readFileSync,writeFileSync,mkdirSync,existsSync,openSync,closeSync,unlinkSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {voiceStudioKey} from '../lib/mandala/voice-studio.mjs'
import {requestStudioAudio} from '../lib/mandala/voice-studio-provider.mjs'
import {approvedCandidate,standardPayload,recordingCacheKey} from '../lib/assessments/assessment-audio-studio.mjs'
import {courseAudioInventory} from './self-discovery-audio-inventory.mjs'
const {candidates,blocked}=courseAudioInventory()
const approvalsPath=process.argv[2],out=process.argv[3]
if(!approvalsPath||!out||!process.argv.includes('--generate')){
 console.log(JSON.stringify({dryRun:true,candidates:candidates.length,blocked:blocked.length,provider:'existing Gemini Voice Studio free only'}))
 process.exit(0)
}
if(process.env.HH_ASSESSMENT_AUDIO_FREE_PROJECT_VERIFIED!=='true')throw Error('VERIFY_GOOGLE_PROJECT_FREE_TIER_FIRST')
const key=voiceStudioKey(process.env)
if(!key)throw Error('FREE_VOICE_STUDIO_NOT_CONFIGURED')
const approvals=JSON.parse(readFileSync(approvalsPath,'utf8'))
if(!Array.isArray(approvals))throw Error('INVALID_REVIEW_LIST')
const byId=new Map(candidates.map(c=>[c.id,c]))
const ids=new Set()
const selected=approvals.map(a=>{
 if(!a||ids.has(a.id)||!byId.has(a.id))throw Error('DUPLICATE_OR_UNKNOWN_APPROVAL')
 ids.add(a.id)
 return approvedCandidate(byId.get(a.id),a)
})
const limit=Number(process.env.HH_ASSESSMENT_AUDIO_BATCH_LIMIT||5)
if(!Number.isInteger(limit)||limit<1||limit>10)throw Error('BATCH_LIMIT_1_TO_10')
mkdirSync(out,{recursive:true})
const lock=join(out,'.generation.lock'),lockFd=openSync(lock,'wx')
let calls=0
try{
 const review=[]
 for(const candidate of selected){
  const cacheKey=recordingCacheKey(candidate),wav=join(out,cacheKey+'.wav'),mp3=join(out,cacheKey+'.mp3'),attempt=join(out,cacheKey+'.attempt')
  if(!existsSync(mp3)){
   if(!existsSync(wav)){
    if(existsSync(attempt))throw Error('PREVIOUS_ATTEMPT_REQUIRES_OPERATOR_REVIEW')
    if(calls>=limit)break
    // Record before calling. Interrupted requests are not retried automatically.
    writeFileSync(attempt,'started\n',{flag:'wx'});calls++
    const bytes=await requestStudioAudio({key,payload:standardPayload(candidate),signal:AbortSignal.timeout(20000)})
    writeFileSync(wav,bytes,{flag:'wx'})
   }
   const result=spawnSync('ffmpeg',['-v','error','-n','-i',wav,'-ac','1','-ar','24000','-b:a','64k',mp3],{stdio:'ignore'})
   if(result.status!==0){if(existsSync(mp3))unlinkSync(mp3);throw Error('MP3_CONVERSION_FAILED')}
  }
  const check=spawnSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',mp3],{encoding:'utf8'})
  if(check.status!==0||!Number.isFinite(Number(check.stdout.trim()))||Number(check.stdout.trim())<=0)throw Error('MP3_REVIEW_FILE_INVALID')
  review.push({id:candidate.id,locale:candidate.locale,text:candidate.text,sourceFile:mp3,rightsApproved:true,modeApproved:true,reviewed:false,voiceId:candidate.voiceId,textHash:candidate.textHash})
 }
 writeFileSync(join(out,'review-candidates.json'),JSON.stringify(review,null,2)+'\n')
 console.log(JSON.stringify({calls,readyForHumanReview:review.length,totalApproved:selected.length}))
}finally{closeSync(lockFd);unlinkSync(lock)}
