// Bounded lossless transfer for verified nonpersonal canonical interpretation exports.
import {createHash} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
export const MAX_RAW_BYTES=64*1024*1024
export const MAX_GZIP_BYTES=8*1024*1024
const sha=bytes=>'sha256:'+createHash('sha256').update(bytes).digest('hex')
export function encodeSdV16Transport(envelope){
 const raw=Buffer.from(JSON.stringify(envelope),'utf8')
 if(raw.length>MAX_RAW_BYTES)throw Error('SD_V16_TRANSPORT_RAW_TOO_LARGE')
 const bytes=gzipSync(raw,{level:9})
 if(bytes.length>MAX_GZIP_BYTES)throw Error('SD_V16_TRANSPORT_GZIP_TOO_LARGE')
 const meta={schema:'hh-sd-v16-artifact.v1',encoding:'gzip',bytes:bytes.length,rawBytes:raw.length,sha256:sha(bytes),rawSha256:sha(raw)}
 return {bytes,meta}
}
export function decodeSdV16Transport(bytes,meta){
 if(!Buffer.isBuffer(bytes)||meta?.schema!=='hh-sd-v16-artifact.v1'||meta.encoding!=='gzip'||!Number.isSafeInteger(meta.bytes)||meta.bytes!==bytes.length||bytes.length>MAX_GZIP_BYTES||!Number.isSafeInteger(meta.rawBytes)||meta.rawBytes<1||meta.rawBytes>MAX_RAW_BYTES||sha(bytes)!==meta.sha256)throw Error('SD_V16_TRANSPORT_INVALID')
 const raw=gunzipSync(bytes,{maxOutputLength:MAX_RAW_BYTES})
 if(raw.length!==meta.rawBytes||sha(raw)!==meta.rawSha256)throw Error('SD_V16_TRANSPORT_RAW_MISMATCH')
 return JSON.parse(raw.toString('utf8'))
}
