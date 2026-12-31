import {checkStudioSource} from './studio-standard-draft.mjs'

// Bound the read before decoding. Only the existing Save action may persist it.
export async function importStudioScenario(file,rows,drafts,validate){
 if(!file||!Number.isSafeInteger(file.size)||file.size<1||file.size>256*1024)throw Error('size')
 const bytes=await file.arrayBuffer()
 if(bytes.byteLength!==file.size)throw Error('size')
 let source
 try{
  source=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
 }catch{throw Error('json')}
 if(validate(source)!==true)throw Error('schema')
 // PostgreSQL jsonb cannot represent NUL or unpaired UTF-16 surrogates.
 JSON.stringify(source,(_key,value)=>{
  if(typeof value==='string'&&/[\u0000\ud800-\udfff]/u.test(value))throw Error('schema')
  return value
 })
 if(rows.some(row=>row.slug===source.slug)||drafts.some(d=>d.source.slug===source.slug))throw Error('slug')
 const preview=checkStudioSource(source,rows)
 return {source,preview}
}
