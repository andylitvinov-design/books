'use server'
import {requireAdminActor} from '@/lib/prescriptions/admin'
import {getPrescriptionStore} from '@/lib/prescriptions/store'
import {ownerQuickVideoReadiness,planOwnerQuickVideo,verifyQuickVideoSources,claimOwnerQuickVideo} from '@/lib/coaching/coach-quick-video-admin.mjs'
import {submitQuickVideo,readQuickVideo,approvedDownloadUrl} from '@/lib/coaching/coach-quick-video.mjs'

export async function runOwnerQuickVideoAction(input){
 if(!await requireAdminActor())return {ok:false,error:'unauthorized',mayHaveSubmitted:false}
 if(input?.rightsApproved!==true||input?.paidApproved!==true)return {ok:false,error:'approval',mayHaveSubmitted:false}
 let plan
 try{plan=planOwnerQuickVideo(input)}catch{return {ok:false,error:'validation',mayHaveSubmitted:false}}
 const ready=ownerQuickVideoReadiness()
 if(!(plan.request.model==='kling-turbo'?ready.klingEnabled:ready.wanEnabled))return {ok:false,error:'disabled',mayHaveSubmitted:false}
 if(input.estimateCents!==plan.estimateCents)return {ok:false,error:'quote_changed',mayHaveSubmitted:false}
 try{await verifyQuickVideoSources(plan.request)}catch{return {ok:false,error:'source_unavailable',mayHaveSubmitted:false}}
 let claimed=false,preflightError='source_unavailable'
 try{
  const result=await submitQuickVideo(plan.request,{beforeSubmit:async()=>{
   preflightError='limit_unavailable'
   if(!await claimOwnerQuickVideo(getPrescriptionStore(),input.requestId)){preflightError='limit_or_duplicate';throw Error(preflightError)}
   claimed=true
  }})
  return {ok:true,result}
 }catch{return {ok:false,error:claimed?'provider_uncertain':preflightError,mayHaveSubmitted:claimed}}
}
export async function readOwnerQuickVideoAction(input){
 if(!await requireAdminActor())return {ok:false,error:'unauthorized'}
 try{
  const result=await readQuickVideo(input?.model,input?.id,{external:input?.external===true})
  let videoUrl=null
  if(result.videoUrl){try{videoUrl=approvedDownloadUrl(result.videoUrl,input.model)}catch{/* unknown CDN stays blocked; use provider dashboard */}}
  return {ok:true,result:{id:result.id,state:result.state,duration:result.duration??null,videoUrl,downloadUnavailable:Boolean(result.videoUrl&&!videoUrl)}}
 }catch{return {ok:false,error:'provider_unavailable'}}
}
