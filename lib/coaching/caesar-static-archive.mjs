import {createHash,createHmac,hkdfSync,timingSafeEqual} from 'node:crypto'
import {boundedBytes,privateMp4Url} from './caesar-static-video.mjs'
import {ARCHIVE_MAX_BYTES,ARCHIVE_PATH,isArchiveMp4} from './caesar-capture-archive.mjs'

const TTL=5*60*60*1000
function signingKey(key){
 if(!(key instanceof Uint8Array)||key.byteLength!==32)throw Error('STATIC_ARCHIVE_UNAVAILABLE')
 return Buffer.from(hkdfSync('sha256',key,Buffer.alloc(0),'hh-caesar-static-archive-ticket-v1',32))
}
export function staticArchiveTicket(result,actorId,key,now=Date.now()){
 const url=privateMp4Url(result?.mp4Url)
 if(!url||result.job!=='greeting-ru'||!actorId||!Number.isFinite(result.seconds)||result.seconds<10||result.seconds>30)throw Error('STATIC_ARCHIVE_INVALID')
 const body=Buffer.from(JSON.stringify({v:1,job:'greeting-ru',actor:String(actorId),url,seconds:result.seconds,expires:now+TTL})).toString('base64url')
 return body+'.'+createHmac('sha256',signingKey(key)).update(body).digest('base64url')
}
export function readStaticArchiveTicket(ticket,actorId,key,now=Date.now()){
 if(typeof ticket!=='string'||ticket.length>8192||!actorId)throw Error('STATIC_ARCHIVE_INVALID')
 const parts=ticket.split('.')
 if(parts.length!==2||!parts.every(p=>/^[A-Za-z0-9_-]+$/.test(p)))throw Error('STATIC_ARCHIVE_INVALID')
 const expected=createHmac('sha256',signingKey(key)).update(parts[0]).digest(),actual=Buffer.from(parts[1],'base64url')
 if(actual.length!==expected.length||!timingSafeEqual(actual,expected))throw Error('STATIC_ARCHIVE_INVALID')
 let p;try{p=JSON.parse(Buffer.from(parts[0],'base64url').toString('utf8'))}catch{throw Error('STATIC_ARCHIVE_INVALID')}
 if(p?.v!==1||p.job!=='greeting-ru'||p.actor!==String(actorId)||!privateMp4Url(p.url)||!Number.isFinite(p.seconds)||p.seconds<10||p.seconds>30||!Number.isSafeInteger(p.expires)||p.expires<=now||p.expires>now+TTL)throw Error('STATIC_ARCHIVE_INVALID')
 return p
}
function digest(bytes){return createHash('sha256').update(bytes).digest('hex')}
export async function readStaticMp4(url,{fetcher=fetch,signal}={}){
 if(!privateMp4Url(url))throw Error('STATIC_ARCHIVE_INVALID')
 const deadline=AbortSignal.any([AbortSignal.timeout(20000),...(signal?[signal]:[])])
 const response=await fetcher(url,{method:'GET',redirect:'error',cache:'no-store',signal:deadline,headers:{Accept:'video/mp4'}})
 if(!response.ok||response.status!==200||response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='video/mp4')throw Error('STATIC_ARCHIVE_NOT_READY')
 const bytes=await boundedBytes(response,ARCHIVE_MAX_BYTES)
 if(bytes.length<1024||!isArchiveMp4(bytes.subarray(0,12)))throw Error('STATIC_ARCHIVE_INVALID')
 return bytes
}
// The receipt is verified before reading provider bytes. No generator POST here.
// The archive is create-only, with a byte-for-byte readback even on a lost PUT response.
export async function saveStaticCandidate(ticket,{actorId,key,now=Date.now,fetcher=fetch,signal,upload,readback}){
 const receipt=readStaticArchiveTicket(ticket,actorId,key,now())
 const bytes=await readStaticMp4(receipt.url,{fetcher,signal})
 const hash=digest(bytes)
 try{await upload(ARCHIVE_PATH,bytes)}catch{/* Verify existing exact bytes; never overwrite. */}
 const actual=await readback(ARCHIVE_PATH)
 if(!(actual instanceof Uint8Array)||actual.length!==bytes.length||digest(actual)!==hash||!isArchiveMp4(actual.subarray(0,12)))throw Error('STATIC_ARCHIVE_UNCONFIRMED')
 return {saved:true,status:'PRIVATE_QA_PENDING',bytes:bytes.length,sha256:hash,seconds:receipt.seconds}
}
