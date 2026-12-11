// Owner workstation only. Node 22, ffmpeg and ffprobe. No automatic paid retries.
import {execFileSync} from 'node:child_process'
import {createHash,randomUUID} from 'node:crypto'
import {mkdir,readFile,writeFile,rename,mkdtemp,rm} from 'node:fs/promises'
import {homedir,tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import {buildQuickVideo,quickVideoReadiness,submitQuickVideo,readQuickVideo,publicMedia,approvedDownloadUrl,verifyQuickVideoIdentity} from '../lib/coaching/coach-quick-video.mjs'
const root=join(homedir(),'hh-coach-quick-video')
const hash=b=>createHash('sha256').update(b).digest('hex')
const ff=(cmd,args)=>execFileSync(cmd,args,{stdio:['ignore','pipe','ignore'],timeout:30000,maxBuffer:1000000})
const probe=p=>JSON.parse(ff('ffprobe',['-v','error','-show_format','-show_streams','-of','json',p]))
async function download(url,max){
 const r=await fetch(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(45000)})
 if(!r.ok||!r.body||Number(r.headers.get('content-length')||0)>max)throw Error('QUICK_DOWNLOAD')
 let size=0;const chunks=[]
 for await(const chunk of r.body){size+=chunk.byteLength;if(size>max)throw Error('QUICK_SIZE');chunks.push(Buffer.from(chunk))}
 const b=Buffer.concat(chunks)
 if(b.length<1024||b.toString('ascii',4,8)!=='ftyp')throw Error('QUICK_MP4')
 return b
}
async function save(path,obj){const temp=path+'.'+randomUUID()+'.tmp';await writeFile(temp,JSON.stringify(obj,null,2)+'\n',{mode:0o600,flag:'wx'});await rename(temp,path)}
function verifyMedia(path,limit){
 const p=probe(path),duration=Number(p.format?.duration)
 if(!p.streams?.some(s=>s.codec_type==='video')||!Number.isFinite(duration)||duration<=0||duration>limit)throw Error('QUICK_DURATION')
 return duration
}
async function status(dir,receipt,wait){
 let job=JSON.parse(await readFile(receipt,'utf8'))
 if(job.archived){const bytes=await readFile(join(dir,'review.mp4'));if(hash(bytes)!==job.sha256)throw Error('QUICK_ARCHIVE_MISMATCH');console.log(JSON.stringify({state:'archived',file:join(dir,'review.mp4'),reviewRequired:true}));return}
 if(!job.id&&job.model!=='kling-turbo')throw Error('QUICK_SUBMISSION_UNCERTAIN_DO_NOT_RETRY')
 for(let i=0;i<(wait?40:1);i++){
  const result=await readQuickVideo(job.model,job.id||job.externalTaskId,{external:!job.id})
  if(result.id&&result.state!=='not_found')job.id=result.id
  job.state=result.state;await save(receipt,job)
  if(['SUCCEEDED','succeeded'].includes(result.state)){
   const output=approvedDownloadUrl(result.videoUrl,job.model)
   const b=await download(output,32000000),tmp=join(dir,randomUUID()+'.mp4')
   await writeFile(tmp,b,{mode:0o600,flag:'wx'})
   try{const duration=verifyMedia(tmp,7);ff('ffmpeg',['-v','error','-xerror','-i',tmp,'-f','null','-']);await rename(tmp,join(dir,'review.mp4'));await save(receipt,{...job,archived:true,sha256:hash(b),duration});console.log(JSON.stringify({state:'archived',file:join(dir,'review.mp4'),duration,reviewRequired:true}));return}finally{await rm(tmp,{force:true})}
  }
  console.log(JSON.stringify({state:result.state,reviewRequired:true}))
  if(!['PENDING','RUNNING','submitted','processing'].includes(result.state)||!wait)return
  if(i<39)await sleep(15000)
 }
}
async function main(){
 const [action,run,model,imageUrl,detail,...options]=process.argv.slice(2)
 const approve=options.includes('--approve'),intents=options.filter(x=>x.startsWith('--intent=')),digests=options.filter(x=>x.startsWith('--identity-sha256='))
 const extra=options.filter(x=>x!=='--approve'&&!x.startsWith('--intent=')&&!x.startsWith('--identity-sha256='))
 if(action==='check'&&!run){console.log(JSON.stringify(quickVideoReadiness()));return}
 if(!/^[a-z0-9][a-z0-9-]{0,47}$/.test(run||'')||extra.length)throw Error('QUICK_USAGE')
 const dir=join(root,run),receipt=join(dir,'job.json')
 if(['status','wait'].includes(action)&&!model){await status(dir,receipt,action==='wait');return}
 if(!['plan','submit'].includes(action)||!imageUrl||!detail||(action==='submit'?!approve:approve)||intents.length!==1||digests.length!==1||options.length!==(action==='submit'?3:2))throw Error('QUICK_USAGE')
 const externalTaskId='hh_kling_'+hash(Buffer.from(run)).slice(0,32)
 const input={model,imageUrl,externalTaskId,duration:5,shotIntent:intents[0].slice(9),identitySha256:digests[0].slice(18)}
 if(model==='kling-turbo')input.prompt=detail
 else {
  if(!['wan-animate','wan-motion'].includes(model))throw Error('QUICK_MODEL')
  input.referenceUrl=publicMedia(detail,'video')
  const tmp=await mkdtemp(join(tmpdir(),'hh-quick-'))
  try{const b=await download(input.referenceUrl,12000000);const p=join(tmp,'reference.mp4');await writeFile(p,b,{mode:0o600});input.duration=verifyMedia(p,5);if(input.duration<2)throw Error('QUICK_DURATION')}finally{await rm(tmp,{recursive:true,force:true})}
 }
 const plan=buildQuickVideo(input)
 console.log(JSON.stringify({model,provider:plan.provider,duration:plan.duration,estimatedUsd:plan.estimatedUsd,requiresOwnerPriceCheck:true}))
 if(action==='plan'){await verifyQuickVideoIdentity(input);return}
 const ready=quickVideoReadiness()
 if(!ready.spendEnabled||!(plan.provider==='kling'?ready.kling:ready.dashscope))throw Error('QUICK_DISABLED')
 await mkdir(root,{recursive:true,mode:0o700});await mkdir(dir,{mode:0o700})
 const job={model,shotIntent:input.shotIntent,identitySha256:input.identitySha256,externalTaskId,state:'submitting',createdAt:new Date().toISOString(),reviewRequired:true}
 await save(receipt,job)
 const result=await submitQuickVideo(input)
 await save(receipt,{...job,id:result.id,state:result.state})
 console.log(JSON.stringify({run,state:result.state,next:'wait '+run}))
}
main().catch(error=>{console.error(/^(?:QUICK|VID_001)_[A-Z0-9_]+$/.test(error?.message||'')?error.message:'QUICK_OPERATION_FAILED');process.exitCode=1})
