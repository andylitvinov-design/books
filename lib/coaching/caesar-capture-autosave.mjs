import {archiveBlob,ARCHIVE_API} from './caesar-capture-archive.mjs'
import {localCapture} from './caesar-capture-local.mjs'
export const retainCapture=blob=>localCapture('put',blob)
export const recoverCapture=()=>localCapture('get')
export const clearCapture=()=>localCapture('delete')
export async function archiveStatus(fetcher=fetch){
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),15000)
 try{
  const r=await fetcher(ARCHIVE_API,{cache:'no-store',signal:controller.signal})
  if(r.status===401||r.status===403)throw Error('ARCHIVE_AUTH_REQUIRED')
  if(!r.ok)throw Error('ARCHIVE_UNAVAILABLE')
  const data=await r.json();if(data.ready!==true||typeof data.present!=='boolean')throw Error('ARCHIVE_UNAVAILABLE');return data
 }finally{clearTimeout(timer)}
}
export async function saveCapture(blob){
 return archiveBlob(blob,{
  digest:async file=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join(''),
  request:async body=>{const r=await fetch(ARCHIVE_API,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error('ARCHIVE_UNCONFIRMED');return r.json()},
  upload:async(intent,file)=>{const {createClient}=await import('@supabase/supabase-js');const client=createClient(intent.supabaseUrl,intent.publishableKey,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(120000)})}});const {error}=await client.storage.from(intent.bucket).uploadToSignedUrl(intent.path,intent.token,file,{contentType:'video/mp4',upsert:false});if(error)throw Error('ARCHIVE_UPLOAD_FAILED')}
 })
}
