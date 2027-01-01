import {requireAdminActor} from '@/lib/prescriptions/admin'
import {getPrescriptionStore} from '@/lib/prescriptions/store'
import {BP01_MAX_UPLOAD,quoteBP01,submitBP01,readBP01Prediction} from '@/lib/coaching/wavespeed-bp01.mjs'
import {Input,BlobSource,MP4} from 'mediabunny'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const maxDuration=120
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
function error(e){const m=e?.message||'';return /^BP01_[A-Z0-9_]+$/.test(m)?m:'BP01_INVALID_OR_UNAVAILABLE'}
export async function GET(req){
 if(!await requireAdminActor())return reply({error:'unauthorized'},401)
 try{return reply(await readBP01Prediction(new URL(req.url).searchParams.get('id')))}catch(e){return reply({error:error(e)},400)}
}
export async function POST(req){
 if(!await requireAdminActor())return reply({error:'unauthorized'},401)
 if(req.headers.get('origin')!==new URL(req.url).origin)return reply({error:'origin'},403)
 const len=Number(req.headers.get('content-length')||0)
 if(!Number.isSafeInteger(len)||len<=0||len>BP01_MAX_UPLOAD+32_000||!/^multipart\/form-data;/i.test(req.headers.get('content-type')||''))return reply({error:'BP01_UPLOAD_LIMIT'},413)
 let media
 try{
  const form=await req.formData(),f=form.get('reference')
  if(!f||typeof f==='string'||f.type!=='video/mp4'||f.size<1024||f.size>BP01_MAX_UPLOAD)throw Error('BP01_REFERENCE_SIZE')
  const bytes=new Uint8Array(await f.arrayBuffer())
  if(Buffer.from(bytes.slice(4,8)).toString('ascii')!=='ftyp')throw Error('BP01_REFERENCE_FORMAT')
  media=new Input({formats:[MP4],source:new BlobSource(f)})
  const track=await media.getPrimaryVideoTrack()
  if(!track||await media.getPrimaryAudioTrack())throw Error('BP01_SILENT_VIDEO_REQUIRED')
  const [duration,trackDuration,w,h]=await Promise.all([media.computeDuration(),track.computeDuration(),track.getDisplayWidth(),track.getDisplayHeight()])
  quoteBP01(duration);quoteBP01(trackDuration)
  if(w<360||h<640||Math.abs(w/h-9/16)>.025)throw Error('BP01_VERTICAL_REFERENCE_REQUIRED')
  return reply(await submitBP01({referenceBytes:bytes,duration,approvedCents:form.get('cost')==='96'?96:0,rightsApproved:form.get('rights')==='yes',imageApproved:form.get('image')==='yes',motionApproved:form.get('motion')==='yes'},{store:getPrescriptionStore()}))
 }catch(e){return reply({error:error(e)},400)}finally{media?.dispose()}
}
