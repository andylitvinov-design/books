// Local, read-only proof of declared first-party asset bytes, not playback acceptance.
import {createHash} from 'node:crypto'
import {createReadStream} from 'node:fs'
import {realpath,stat} from 'node:fs/promises'
import {resolve,relative,isAbsolute,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
const publicRoot=fileURLToPath(new URL('../public/',import.meta.url))
const assetPath=/^\/images\/holistic-house\/my-coach-motion\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:webp|jpg|jpeg|png|mp4)$/

async function verifyAsset(root,group,role,asset){
 const row={group,role,path:asset?.path??null,expectedSha256:asset?.sha256??null}
 if(typeof row.path!=='string'||!assetPath.test(row.path)||typeof row.expectedSha256!=='string'||!/^[a-f0-9]{64}$/.test(row.expectedSha256))return {...row,status:'invalid-manifest'}
 try{
  const realRoot=await realpath(root)
  const path=await realpath(resolve(realRoot,'.'+row.path))
  const rel=relative(realRoot,path)
  if(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel)||!(await stat(path)).isFile())return {...row,status:'invalid-file'}
  const hash=createHash('sha256');let bytes=0
  for await(const chunk of createReadStream(path)){bytes+=chunk.length;hash.update(chunk)}
  const actualSha256=hash.digest('hex')
  return {...row,bytes,actualSha256,status:bytes>0&&actualSha256===row.expectedSha256?'verified':'hash-mismatch'}
 }catch(error){return {...row,status:error?.code==='ENOENT'?'missing':'unreadable'}}
}

export async function inspectCoachModuleMedia(pkg,{root=publicRoot}={}){
 if(pkg.kind==='established')return {status:'legacy-not-checked',assets:[]}
 const assets=[]
 if(pkg.motion)for(const role of ['poster','opening','listening'])assets.push(await verifyAsset(root,'motion',role,pkg.motion[role]))
 if(pkg.preview?.staticMedia)for(const role of ['poster','directory'])assets.push(await verifyAsset(root,'static',role,pkg.preview.staticMedia[role]))
 return {status:assets.some(a=>a.status!=='verified')?'incomplete':pkg.motion?'verified':'missing-motion',assets}
}
