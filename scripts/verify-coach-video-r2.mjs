// Read-only release preflight: no bucket access, uploads or credentials.
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {coachVideoPilotAssets,coachVideoR2Origin,COACH_VIDEO_CACHE_CONTROL} from '../lib/coaching/coach-video-sources.mjs'

const args=process.argv.slice(2)
const origin=coachVideoR2Origin(args[0])
const allowedBrowserOrigin='https://holistichouse.vercel.app'
const assetRoot=new URL('../public/',import.meta.url)
function check(condition,message){
  if(!condition)throw new Error(message)
}
function hash(data){return createHash('sha256').update(data).digest('hex')}
async function readLimited(response,expected){
  const reader=response.body.getReader(),chunks=[]
  let n=0
  try{
    while(true){
      const {value,done}=await reader.read()
      if(done)break
      n+=value.length
      check(n<=expected,'unexpected response size')
      chunks.push(value)
    }
  }finally{await reader.cancel()}
  check(n===expected,'truncated response')
  return Buffer.concat(chunks,n)
}
if(args.length!==1||(args[0]!=='--local'&&!origin)){
  console.error('Usage: node scripts/verify-coach-video-r2.mjs --local | https://approved-media-host')
  process.exitCode=1
}else{
  for(const asset of coachVideoPilotAssets()){
    try{
      const file=await readFile(new URL(asset.src.slice(1),assetRoot))
      check(file.length===asset.size&&hash(file)===asset.sha256,'wrong repository source size or SHA-256')
      if(origin){
        const url=origin+'/'+asset.key
        const request=(method,headers)=>fetch(url,{method,redirect:'error',signal:AbortSignal.timeout(30000),headers:{Origin:allowedBrowserOrigin,...headers}})
        const common=response=>{
          check(response.headers.get('content-type')?.split(';')[0]==='video/mp4','content type not video/mp4')
          check(response.headers.get('access-control-allow-origin')===allowedBrowserOrigin,'exact production CORS response missing')
          const cache=new Set(response.headers.get('cache-control')?.toLowerCase().split(/,\s*/)??[])
          check(COACH_VIDEO_CACHE_CONTROL.split(', ').every(v=>cache.has(v)),'immutable cache headers missing')
        }
        const head=await request('HEAD')
        check(head.status===200&&Number(head.headers.get('content-length'))===asset.size,'HEAD status or size')
        common(head)
        const range=await request('GET',{Range:'bytes=0-1023'})
        try{
          check(range.status===206&&range.headers.get('content-range')==='bytes 0-1023/'+asset.size,'range is not byte-exact HTTP 206')
          common(range)
        }catch(error){await range.body?.cancel();throw error}
        check((await readLimited(range,1024)).equals(file.subarray(0,1024)),'range bytes differ')
        const full=await request('GET')
        try{
          check(full.status===200&&Number(full.headers.get('content-length'))===asset.size,'GET status or size')
          common(full)
        }catch(error){await full.body?.cancel();throw error}
        check(hash(await readLimited(full,asset.size))===asset.sha256,'download SHA-256 differs')
      }
      console.log(JSON.stringify({...asset,verified:origin?'source+cdn':'source-only'}))
    }catch(error){
      process.exitCode=1
      console.error(asset.id+': '+error.message)
    }
  }
}
