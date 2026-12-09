// Operator-only public coach pilot upload. No runtime imports. Optional expiring production-build gate.
// Run from a trusted checkout with server-only R2 credentials already injected.
// Dry run: node scripts/upload-coach-video-r2-pilot.mjs
// Apply: HH_COACH_R2_UPLOAD_APPROVED=true node scripts/upload-coach-video-r2-pilot.mjs --apply
// Never pull sensitive production values into chat or logs. No private vault changes.
import {createHash,createHmac} from 'node:crypto'
import {readFile,readdir,lstat} from 'node:fs/promises'
import {createReadStream} from 'node:fs'
import {join,relative,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {REACTION_V5_ALL_BLOCKS,REACTION_V4_ROOT,reactionV4File} from '../lib/coaching/coach-reaction-v4-registry.mjs'
import {COACH_REACTION_V8_MANIFEST} from '../lib/coaching/coach-reaction-v8-manifest.mjs'
import {pathToFileURL} from 'node:url'
import {coachVideoPilotAssets,coachVideoR2Origin,COACH_VIDEO_CACHE_CONTROL} from '../lib/coaching/coach-video-sources.mjs'

const BUCKET='holistichouse-media'
const TEST_ORIGIN='https://pub-bf808e21e2914995a44ae504ae1c99bb.r2.dev'
const SITE='https://holistichouse.vercel.app'
const ROOT=new URL('../public/',import.meta.url)
const hash=b=>createHash('sha256').update(b).digest('hex')
const hmac=(k,s)=>createHmac('sha256',k).update(s).digest()
const assert=(v,msg)=>{if(!v)throw Error(msg)}
const expected={
 'MIR-01':['b864efd8bfa0051c09c8bf17ab516b26c45df9888c72fbef1d07f16bb3d24752',8203044,'mir-01-reaction-v4.mp4'],
 'SAM-01':['8f492fb262fb4c099dd100040f8305e6a2e54a7a9da422f1c042b856f8dd67c4',13338347,'sam-01-reaction-v4.mp4'],
}
async function bounded(response,n){
 assert(response.body,'response body missing')
 const reader=response.body.getReader(),chunks=[]
 let total=0
 try{
  while(true){
   const {value,done}=await reader.read()
   if(done)break
   total+=value.length
   assert(total<=n,'response exceeds expected bytes')
   chunks.push(value)
  }
 }finally{await reader.cancel().catch(()=>{})}
 assert(total===n,'response length differs')
 return Buffer.concat(chunks,total)
}
function signPut(asset,body,env){
 const account=env.HH_VIDEO_VAULT_R2_ACCOUNT_ID
 const id=env.HH_VIDEO_VAULT_R2_WRITE_ACCESS_KEY_ID
 const secret=env.HH_VIDEO_VAULT_R2_WRITE_SECRET_ACCESS_KEY
 assert(/^[a-f0-9]{32}$/i.test(account||'')&&id?.length>=8&&secret?.length>=16,'server-only R2 write configuration missing')
 const host=account.toLowerCase()+'.r2.cloudflarestorage.com'
 const path='/'+BUCKET+'/'+asset.key
 const date=new Date().toISOString().replace(/[:-]|\.\d{3}/g,'')
 const short=date.slice(0,8),scope=short+'/auto/s3/aws4_request'
 const headers={
  'cache-control':COACH_VIDEO_CACHE_CONTROL,'content-type':'video/mp4',
  host,'if-none-match':'*','x-amz-content-sha256':asset.sha256,
  'x-amz-date':date,'x-amz-meta-sha256':asset.sha256,
 }
 const names=Object.keys(headers).sort(),signed=names.join(';')
 const canon=names.map(k=>k+':'+headers[k]+'\n').join('')
 const req=['PUT',path,'',canon,signed,asset.sha256].join('\n')
 const key=hmac(hmac(hmac(hmac('AWS4'+secret,short),'auto'),'s3'),'aws4_request')
 headers.authorization='AWS4-HMAC-SHA256 Credential='+id+'/'+scope+',SignedHeaders='+signed+',Signature='+createHmac('sha256',key).update(['AWS4-HMAC-SHA256',date,scope,hash(req)].join('\n')).digest('hex')
 delete headers.host // fetch supplies the exact URL host
 return fetch('https://'+host+path,{method:'PUT',headers,body,redirect:'error',signal:AbortSignal.timeout(60000)})
}
async function verify(asset,body,origin=TEST_ORIGIN){
 const url=origin+'/'+asset.key
 const request=(method,extra={})=>fetch(url,{method,headers:{Origin:SITE,...extra},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(60000)})
 function common(r){
  assert(r.headers.get('content-type')?.split(';')[0]==='video/mp4','wrong content type')
  assert(r.headers.get('access-control-allow-origin')===SITE,'exact CORS not confirmed')
  const cc=new Set(r.headers.get('cache-control')?.toLowerCase().split(/,\s*/)??[])
  assert(COACH_VIDEO_CACHE_CONTROL.split(', ').every(v=>cc.has(v)),'cache metadata not confirmed')
 }
 const head=await request('HEAD')
 assert(head.status===200&&Number(head.headers.get('content-length'))===asset.size,'HEAD status or size')
 common(head)
 const range=await request('GET',{Range:'bytes=0-1023'})
 try{
  assert(range.status===206&&range.headers.get('content-range')==='bytes 0-1023/'+asset.size,'Range response not 206/exact')
  common(range)
  assert((await bounded(range,1024)).equals(body.subarray(0,1024)),'range bytes differ')
 }finally{await range.body?.cancel().catch(()=>{})}
 const full=await request('GET')
 try{
  assert(full.status===200&&Number(full.headers.get('content-length'))===asset.size,'full GET status or size')
  common(full)
  assert(hash(await bounded(full,asset.size))===asset.sha256,'readback SHA differs')
 }finally{await full.body?.cancel().catch(()=>{})}
}

/** Operator-only extension of the original pilot. No automatic batch upload on Vercel or CI. */
function candidateRows(blocks, newer, filename, root) {
  const rows = Object.entries(blocks).map(([id,b])=>({id:"legacy:"+id,coach:b.coach,sha256:b.sha256,size:b.size,src:root+filename(id),key:"my-coach/reaction-v4/"+b.sha256+"/"+filename(id)}));
  for(const b of newer)rows.push({id:"current:"+b.id,coach:b.coach,sha256:b.sha256,size:b.size,src:"/images/holistic-house/my-coach-motion/reaction-v8/"+b.file,key:"my-coach/reaction-v8/"+b.sha256+"/"+b.file});
  const ids=new Set(),keys=new Set();
  for(const a of rows){
    if(!/^(legacy|current):[A-Z0-9-]+$/.test(a.id)||!/^[a-f0-9]{64}$/.test(a.sha256)||!Number.isSafeInteger(a.size)||a.size<1024||a.size>50_000_000||!/^\/images\/holistic-house\/my-coach-motion\/reaction-v[48]\/[a-z0-9-]+\.mp4$/.test(a.src)||ids.has(a.id)||keys.has(a.key))throw Error("Invalid or duplicate registry candidate");
    ids.add(a.id);keys.add(a.key);
  }
  return rows;
}

function selectBatch(rows,tokens) {
  if(!Array.isArray(tokens)||tokens.length<1||tokens.length>10||new Set(tokens).size!==tokens.length)throw Error("Select 1–10 distinct id@sha256 entries");
  const chosen=tokens.map(token=>{
    const a=rows.find(x=>token===x.id+"@"+x.sha256);
    if(!a)throw Error("Unknown or stale candidate; use exact id@sha256 from inventory");
    return a;
  });
  if(chosen.reduce((sum,a)=>sum+a.size,0)>100_000_000)throw Error("Batch exceeds 100 MB");
  return chosen;
}

function batchAllowed(env,total,now=Date.now()) {
  const until=Date.parse(env.HH_COACH_R2_UPLOAD_UNTIL||"");
  const budget=Number(env.HH_COACH_R2_BATCH_MAX_BYTES||0);
  return env.VERCEL!=="1"&&env.CI!=="true"&&env.HH_COACH_R2_UPLOAD_APPROVED==="true"&&Number.isFinite(until)&&until>now&&until-now<=86400000&&Number.isSafeInteger(budget)&&budget>=total&&budget<=100_000_000;
}

function migrationCandidates(){
 return candidateRows(REACTION_V5_ALL_BLOCKS,COACH_REACTION_V8_MANIFEST,reactionV4File,REACTION_V4_ROOT)
}
async function inventoryPublic(rows){
 const root=fileURLToPath(ROOT),known=new Map(rows.map(a=>[a.src,a])),files=[],seen=new Set()
 async function visit(dir){
  for(const item of await readdir(dir,{withFileTypes:true})){
   const full=join(dir,item.name)
   if(item.isSymbolicLink())continue
   if(item.isDirectory()){await visit(full);continue}
   if(!item.isFile()||!/\.(mp4|webm|mov|m4v|m3u8|ts)$/i.test(item.name))continue
   const stat=await lstat(full)
   if(!stat.isFile())continue
   const digest=createHash('sha256')
   for await(const part of createReadStream(full))digest.update(part)
   const sha256=digest.digest('hex'),src='/'+relative(root,full).split(sep).join('/'),a=known.get(src)
   seen.add(src)
   files.push({src,size:stat.size,sha256,registered:a?.id??null,exact:Boolean(a&&a.sha256===sha256&&a.size===stat.size),target:a?'review-public-r2':'review-required'})
  }
 }
 await visit(root)
 files.sort((a,b)=>a.src.localeCompare(b.src))
 const groups=new Map()
 for(const f of files){const list=groups.get(f.sha256)||[];list.push(f.src);groups.set(f.sha256,list)}
 const missing=rows.filter(a=>!seen.has(a.src)).map(a=>a.id)
 console.log(JSON.stringify({mode:'read-only',scope:'physical public files; run again after ordinary media staging to include generated copies',files,totalBytes:files.reduce((s,f)=>s+f.size,0),duplicates:[...groups.values()].filter(v=>v.length>1),missingRegistryIds:missing},null,2))
}
async function checkedBatch(rows,tokens){
 const selected=selectBatch(rows,tokens),checked=[]
 for(const asset of selected){
  const url=new URL(asset.src.slice(1),ROOT),stat=await lstat(url)
  assert(stat.isFile()&&!stat.isSymbolicLink()&&stat.size===asset.size,'Local source missing or wrong size: '+asset.id)
  const body=await readFile(url)
  assert(body.length===asset.size&&body.toString('ascii',4,8)==='ftyp'&&hash(body)===asset.sha256,'Source bytes differ: '+asset.id)
  checked.push({asset,body})
 }
 return checked
}
async function runBatch(args){
 const [mode,...tokens]=args,rows=migrationCandidates()
 if(mode==='--inventory'&&tokens.length===0){await inventoryPublic(rows);return}
 if(mode==='--candidates'&&tokens.length===0){
  console.log(JSON.stringify({mode:'registry-only; not proof of public rights, local presence or upload',count:rows.length,bytes:rows.reduce((s,a)=>s+a.size,0),candidates:rows.map(a=>({...a,selector:a.id+'@'+a.sha256}))},null,2));return
 }
 assert(['--batch-plan','--batch-verify','--batch-apply'].includes(mode),'Unsupported batch mode')
 const checked=await checkedBatch(rows,tokens),total=checked.reduce((s,x)=>s+x.asset.size,0)
 if(mode==='--batch-plan'){
  console.log(JSON.stringify({mode:'local-byte-verified; no cloud writes',bytes:total,assets:checked.map(x=>x.asset)},null,2));return
 }
 const origin=coachVideoR2Origin(process.env.NEXT_PUBLIC_HH_COACH_VIDEO_R2_ORIGIN)
 assert(origin,'Approved dedicated production HTTPS origin required (not r2.dev or Vercel)')
 if(mode==='--batch-apply'){
  assert(batchAllowed(process.env,total),'Fresh explicit approval, scoped storage credentials and verified byte budget required; no CI/build uploads')
 }
 for(const {asset,body} of checked){
  if(mode==='--batch-apply'){
   const r=await signPut(asset,body,process.env),status=r.status
   await r.body?.cancel().catch(()=>{})
   assert(status===200||status===412,'R2 PUT failed: HTTP '+status)
  }
  await verify(asset,body,origin)
  console.log(JSON.stringify({id:asset.id,key:asset.key,sha256:asset.sha256,bytes:asset.size,rangeVerified:true,cdnVerified:true}))
 }
 console.log('BATCH VERIFIED. No runtime flags, release or source deletions changed.')
}
function batchSelfTest(){
 const rows=migrationCandidates(),a=rows[0],token=a.id+'@'+a.sha256
 const pass=v=>assert(v,'batch self-test failed')
 const rejects=f=>{let threw=false;try{f()}catch{threw=true}pass(threw)}
 pass(rows.length>=2)
 pass(selectBatch(rows,[token])[0]===a)
 rejects(()=>selectBatch(rows,[token,token]))
 rejects(()=>selectBatch(rows,[]))
 rejects(()=>selectBatch(rows,[a.id+'@bad']))
 rejects(()=>selectBatch(rows,Array(11).fill(token)))
 const now=1000000000000,env={HH_COACH_R2_UPLOAD_APPROVED:'true',HH_COACH_R2_UPLOAD_UNTIL:new Date(now+3600000).toISOString(),HH_COACH_R2_BATCH_MAX_BYTES:'100000000'}
 pass(batchAllowed(env,a.size,now))
 pass(!batchAllowed({...env,VERCEL:'1'},a.size,now))
 pass(!batchAllowed({...env,CI:'true'},a.size,now))
 pass(!batchAllowed({...env,HH_COACH_R2_BATCH_MAX_BYTES:'1'},a.size,now))
 pass(!batchAllowed({...env,HH_COACH_R2_UPLOAD_UNTIL:new Date(now-1).toISOString()},a.size,now))
 console.log('BATCH_SELF_TEST PASS')
}

export function productionPilotUploadAllowed(env=process.env,now=Date.now()){
 const until=Date.parse(env.HH_COACH_R2_UPLOAD_UNTIL||'')
 return env.VERCEL==='1'&&env.VERCEL_ENV==='production'&&env.VERCEL_GIT_COMMIT_REF==='codex/public-book-library'&&Number.isFinite(now)&&Number.isFinite(until)&&until>now&&until-now<=24*60*60*1000
}
async function main(args){
 if(args[0]==='--self-test'&&args.length===1){batchSelfTest();return}
 if(['--inventory','--candidates','--batch-plan','--batch-verify','--batch-apply'].includes(args[0]))return runBatch(args)
 const build=args.length===1&&args[0]==='--production-build'
 const apply=build||(args.length===1&&args[0]==='--apply')
 assert(!args.length||apply,'usage: no arguments (dry run), --apply, or --production-build')
 if(build&&!productionPilotUploadAllowed()){
  console.log('COACH_R2_PILOT_UPLOAD_SKIPPED: no fresh authorized production-build window');return
 }
 const assets=coachVideoPilotAssets()
 assert(assets.length===2&&new Set(assets.map(a=>a.id)).size===2,'pilot must contain exactly two distinct approved assets')
 const checked=[]
 for(const asset of assets){
  const [sha,size,name]=expected[asset.id]??[]
  assert(asset.sha256===sha&&asset.size===size&&asset.key==='my-coach/reaction-v4/'+sha+'/'+name&&asset.src==='/images/holistic-house/my-coach-motion/reaction-v4/'+name,'asset outside approved pilot')
  const body=await readFile(new URL(asset.src.slice(1),ROOT))
  assert(body.length===size&&hash(body)===sha,'source bytes differ')
  checked.push({asset,body})
  console.log(JSON.stringify({id:asset.id,key:asset.key,bytes:size,sourceVerified:true}))
 }
 if(!apply){console.log('DRY_RUN: no cloud writes');return}
 assert(build||process.env.HH_COACH_R2_UPLOAD_APPROVED==='true','explicit owner/operator approval and current account free-tier check required')
 // All source bytes validated before the first write. Atomic create-only, no overwrite.
 for(const {asset,body} of checked){
  const r=await signPut(asset,body,process.env)
  const status=r.status
  await r.body?.cancel().catch(()=>{})
  assert(status===200||status===412,'R2 PUT failed: HTTP '+status)
  await verify(asset,body)
  console.log(JSON.stringify({id:asset.id,status:status===200?'uploaded':'existing_verified',bytes:asset.size,sha256:asset.sha256,rangeVerified:true,testOnly:true}))
 }
 console.log('PILOT TEST OBJECTS VERIFIED. Production flag remains unchanged; custom HTTPS hostname required.')
}
export async function runCoachVideoPilotUpload(args=[]){
 try{await main(args);return true}
 catch(e){console.error('COACH_R2_PILOT_UPLOAD_HOLD:',e.message);return false}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const args=process.argv.slice(2)
 if(!(await runCoachVideoPilotUpload(args))&&!args.includes('--production-build'))process.exitCode=1
}

