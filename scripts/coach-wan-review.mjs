// Owner-only editorial pilot. Not invoked by Next.js builds, cron or customer routes.
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {readFile,mkdir,writeFile,rename,mkdtemp,rm,stat} from 'node:fs/promises'
import {join} from 'node:path'
import {homedir,tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {REACTION_V4_ANCHORS} from '../lib/coaching/coach-reaction-v4-registry.mjs'
import {WAN_MODELS,wanReadiness,buildWanInput,submitWanClip,getWanClip,downloadWanClip} from '../lib/coaching/coach-wan-provider.mjs'
const root=fileURLToPath(new URL('../',import.meta.url))
const review=join(homedir(),'hh-wan-review')
const digest=b=>createHash('sha256').update(b).digest('hex')
const tool=(name,args)=>execFileSync(name,args,{stdio:['ignore','pipe','ignore'],timeout:30000,maxBuffer:2_000_000})
const probe=file=>JSON.parse(tool('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file]).toString())
async function save(file,obj){await writeFile(file+'.tmp',JSON.stringify(obj,null,2)+'\n',{mode:0o600});await rename(file+'.tmp',file)}
async function main(){
 const [action,run,coach,mode,audioPath,...extra]=process.argv.slice(2)
 if(action==='check'&&!run){console.log(JSON.stringify(wanReadiness()));return}
 if(!/^[a-z0-9][a-z0-9-]{0,63}$/.test(run||'')||extra.length)throw Error('WAN_USAGE')
 const dir=join(review,run),receipt=join(dir,'job.json')
 if(action==='status'){
  if(coach||mode||audioPath)throw Error('WAN_USAGE')
  const job=JSON.parse(await readFile(receipt,'utf8'))
  if(!job.id)throw Error('WAN_SUBMISSION_UNCERTAIN_DO_NOT_RETRY')
  const result=await getWanClip(job.id)
  if(result.state==='succeeded'){
   if(!result.output)throw Error('WAN_OUTPUT_UNAVAILABLE')
   const path=join(dir,'review.mp4'),temp=join(dir,'review.pending.mp4')
   // An already archived clip can be reviewed without another provider download.
   let archived=false;try{archived=digest(await readFile(path))===job.sha256&&Boolean(job.sha256)}catch{}
   if(!archived){
    const bytes=await downloadWanClip(result.output)
    await writeFile(temp,bytes,{mode:0o600})
    try{
     const p=probe(temp),duration=Number(p.format?.duration),streams=p.streams||[]
     if(!Number.isFinite(duration)||duration<=0||duration>10.2||!streams.some(s=>s.codec_type==='video')||(job.mode==='s2v'&&!streams.some(s=>s.codec_type==='audio')))throw Error('WAN_REVIEW_MEDIA_INVALID')
     tool('ffmpeg',['-v','error','-i',temp,'-f','null','-'])
     await rename(temp,path)
     job.sha256=digest(bytes);job.duration=duration
    }finally{await rm(temp,{force:true})}
   }
  }
  await save(receipt,{...job,state:result.state})
  console.log(JSON.stringify({run,state:result.state,reviewRequired:true}))
  return
 }
 if(!['plan','submit'].includes(action)||!Object.hasOwn(REACTION_V4_ANCHORS,coach)||!Object.hasOwn(WAN_MODELS,mode)||(mode==='s2v'?!audioPath:Boolean(audioPath)))throw Error('WAN_USAGE')
 const anchor=join(root,'public/images/holistic-house/my-coach-motion/reaction-v4',coach+'-original-contact-anchor-v3.png')
 const original=await readFile(anchor)
 if(digest(original)!==REACTION_V4_ANCHORS[coach].pngSha256)throw Error('WAN_ANCHOR_DIGEST')
 const work=await mkdtemp(join(tmpdir(),'hh-wan-'))
 try{
  const jpg=join(work,'portrait.jpg')
  tool('ffmpeg',['-v','error','-i',anchor,'-vf','scale=720:-2','-frames:v','1','-q:v','5',jpg])
  const image=await readFile(jpg)
  let audio,seconds=5.0625
  if(mode==='s2v'){
   if((await stat(audioPath)).size>10_000_000)throw Error('WAN_AUDIO_SIZE')
   const p=probe(audioPath),duration=Number(p.format?.duration)
   if(!Number.isFinite(duration)||duration<1||duration>5||!p.streams?.some(s=>s.codec_type==='audio')||p.streams?.some(s=>s.codec_type==='video'))throw Error('WAN_AUDIO_DURATION')
   const wav=join(work,'approved.wav')
   tool('ffmpeg',['-v','error','-i',audioPath,'-map','0:a:0','-ac','1','-ar','16000','-c:a','pcm_s16le',wav])
   audio=await readFile(wav);seconds=duration
  }
  buildWanInput({mode,image,audio})
  console.log(JSON.stringify({run,coach,mode,model:WAN_MODELS[mode],seconds,estimatedUsd:mode==='i2v'?0.11:Number((seconds*0.02).toFixed(2)),submit:action==='submit'}))
  if(action==='plan')return
  const ready=wanReadiness()
  if(!ready.enabled||!ready.spendApproved||!ready.hasToken)throw Error('WAN_DISABLED')
  // Atomic exclusive directory: uncertain POSTs are never automatically repeated.
  await mkdir(review,{recursive:true,mode:0o700});await mkdir(dir,{mode:0o700})
  const job={coach,mode,state:'submitting',reviewRequired:true,createdAt:new Date().toISOString(),anchorSha256:digest(original)}
  await save(receipt,job)
  const result=await submitWanClip({mode,image,audio})
  await save(receipt,{...job,id:result.id,state:result.state})
  console.log(JSON.stringify({run,state:result.state,reviewRequired:true}))
 }finally{await rm(work,{recursive:true,force:true})}
}
main().catch(error=>{console.error(/^WAN_[A-Z0-9_]+$/.test(error?.message||'')?error.message:'WAN_OPERATION_FAILED');process.exitCode=1})
