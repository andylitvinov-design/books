// Writes an explicitly review-only manifest. Never seed this output directly.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {getDefinitionById} from '../lib/assessments/definitions.js'
import {V16_CATALOG} from '../lib/app/personality-v16-modular.mjs'
import {translateV16Definition} from '../lib/app/personality-v16-translation-review.mjs'
const manifest=JSON.parse(await readFile(new URL('../docs/assessments/v16-translation-candidates-20261209.json',import.meta.url),'utf8'))
const digest=text=>'sha256:'+createHash('sha256').update(text).digest('hex')
const makeId=(pin,locale)=>{
 const bytes=createHash('sha256').update('hh.self-discovery.v16.forward.v1:'+pin.id+':'+locale).digest().subarray(0,16)
 bytes[6]=(bytes[6]&15)|128
 bytes[8]=(bytes[8]&63)|128
 const s=bytes.toString('hex')
 return [s.slice(0,8),s.slice(8,12),s.slice(12,16),s.slice(16,20),s.slice(20)].join('-')
}
export function compileV16TranslationCandidates(locale=null){
 if(locale!==null&&!['ru','es'].includes(locale))throw Error('V16_TRANSLATION_LOCALE')
 const active=new Set(V16_CATALOG.defaultRevision.placements.filter(p=>p.enabled).map(p=>p.key)),seen=new Set()
 return manifest.candidates.filter(candidate=>locale===null||candidate.locale===locale).map(candidate=>{
  const key=candidate.key+':'+candidate.locale
  if(!active.has(candidate.key)||seen.has(key))throw Error('V16_TRANSLATION_SCOPE')
  seen.add(key)
  const pin=V16_CATALOG.methods.find(m=>m.key===candidate.key)?.pins.find(p=>p.locale==='en')
  if(!pin)throw Error('V16_TRANSLATION_NO_SOURCE')
  const sourceCanonicalHash=manifest.sourceCanonicalHashes?.[pin.id]
  if(!sourceCanonicalHash)throw Error('V16_TRANSLATION_SOURCE_DIGEST_MISSING')
  const definition=translateV16Definition(getDefinitionById(pin.id),candidate,pin,makeId,digest,sourceCanonicalHash)
  return {status:'review-only',releaseReview:candidate.releaseReview,definition}
 })
}
if(process.argv[1]&&new URL('file://'+process.argv[1]).href===import.meta.url){
 const path=process.argv[2]
 if(!path)throw Error('Review output path required')
 const locale=process.argv[3]||null
 await writeFile(path,JSON.stringify({status:'review-only',candidates:compileV16TranslationCandidates(locale),pending:manifest.pending.filter(c=>locale===null||c.locale===locale)},null,2)+'\n')
}
