// Build-time first-party review mirror only; no runtime provider calls.
// Unlinked review files are not public-catalogue admission.
import {createHash} from 'node:crypto'
import {mkdir,mkdtemp,readFile,writeFile,rename,rm,stat} from 'node:fs/promises'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {CARMEN_REVIEW_MEDIA,CARMEN_REVIEW_ROOT,carmenReviewSource} from '../lib/coaching/carmen-release-evidence.mjs'
export function validCarmenReviewBytes(bytes,item){
 if(!Buffer.isBuffer(bytes)||!item||bytes.length!==item.size||
  createHash('sha256').update(bytes).digest('hex')!==item.sha256)return false
 return item.kind==='image'
  ?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
  :item.kind==='video'&&bytes.toString('ascii',4,8)==='ftyp'
}
async function verifiedDirectory(directory){
 for(const item of CARMEN_REVIEW_MEDIA){
  try{if(!validCarmenReviewBytes(await readFile(join(directory,item.file)),item))return false}
  catch{return false}
 }
 return true
}
async function download(item,fetchImpl){
 const url=carmenReviewSource(item)
 if(!url)throw Error('unlisted Carmen source')
 const response=await fetchImpl(url,{redirect:'error',signal:AbortSignal.timeout(25000),
  headers:{Accept:item.kind==='image'?'image/png':'video/mp4'}})
 if(!response.ok)throw Error('HTTP '+response.status)
 const type=(response.headers.get('content-type')||'').split(';')[0].toLowerCase()
 if(!(type==='application/octet-stream'||type===(item.kind==='image'?'image/png':'video/mp4')))throw Error('MIME')
 const length=response.headers.get('content-length')
 if(length!==null&&Number(length)!==item.size)throw Error('size header')
 if(!response.body)throw Error('missing body')
 let total=0;const chunks=[]
 for await(const part of response.body){
  total+=part.byteLength
  if(total>item.size)throw Error('size budget')
  chunks.push(Buffer.from(part))
 }
 const bytes=Buffer.concat(chunks)
 if(!validCarmenReviewBytes(bytes,item))throw Error('digest or format mismatch')
 return bytes
}
export async function stageCarmenReviewMedia({directory,production=false,fetchImpl=fetch,log=console}){
 if(!production){log.log('HH_CARMEN_REVIEW_SKIP_NON_PROD');return false}
 const exists=await stat(directory).then(()=>true,error=>{
  if(error?.code==='ENOENT')return false
  throw error
 })
 if(exists){
  if(!await verifiedDirectory(directory))throw Error('Existing Carmen review set is invalid')
  log.log('HH_CARMEN_REVIEW_VERIFIED 3/3 (existing, not catalogue admission)')
  return true
 }
 await mkdir(dirname(directory),{recursive:true})
 const staging=await mkdtemp(join(dirname(directory),'.carmen-review-staging-'))
 try{
  for(const item of CARMEN_REVIEW_MEDIA)
   await writeFile(join(staging,item.file),await download(item,fetchImpl),{flag:'wx'})
  if(!await verifiedDirectory(staging))throw Error('incomplete staged set')
  await rename(staging,directory)
  log.log('HH_CARMEN_REVIEW_VERIFIED 3/3 (first-party unlinked review, not catalogue admission)')
  return true
 }catch(error){
  log.warn('HH_CARMEN_REVIEW_HOLD '+String(error.message).slice(0,160))
  return false
 }finally{await rm(staging,{recursive:true,force:true})}
}
export async function prepareCarmenReviewMedia(){
 const root=fileURLToPath(new URL('../public/',import.meta.url))
 return stageCarmenReviewMedia({directory:join(root,CARMEN_REVIEW_ROOT.slice(1)),
  production:process.env.VERCEL_ENV==='production'||process.env.HH_COACH_NATURAL_BUILD==='1'})
}
