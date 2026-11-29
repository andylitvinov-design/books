import {deflateRawSync,inflateRawSync} from 'node:zlib'
import {AppError} from '../assessments/contracts.js'

// Compression is internal to the account-bound encrypted subrecord. Legacy and
// compact records have the same domain schema once the owner has been verified.
const encoding='hh-acquaintance-deflate-v1'
const maxLogicalBytes=512*1024
const maxPackedBytes=64000
export function packAcquaintanceRecord(record){
 const bytes=Buffer.from(JSON.stringify(record))
 if(bytes.length<=16000)return record
 if(bytes.length>maxLogicalBytes)throw new AppError('MY_COACH_ACQUAINTANCE_LIMIT',409)
 const data=deflateRawSync(bytes).toString('base64')
 const packed={encoding,data}
 if(Buffer.byteLength(JSON.stringify(packed))>maxPackedBytes)throw new AppError('MY_COACH_ACQUAINTANCE_LIMIT',409)
 return packed
}
export function unpackAcquaintanceRecord(stored){
 if(stored?.encoding!==encoding)return stored
 try{
  if(typeof stored.data!=='string'||stored.data.length>maxPackedBytes)throw Error()
  return JSON.parse(inflateRawSync(Buffer.from(stored.data,'base64'),{maxOutputLength:maxLogicalBytes}).toString('utf8'))
 }catch{throw new AppError('MY_COACH_ACQUAINTANCE_INVALID',503)}
}
