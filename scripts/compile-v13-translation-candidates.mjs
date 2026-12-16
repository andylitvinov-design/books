// Offline review-only compiler. No server imports, DB writes, registry updates or claims of validation.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {getDefinitionById} from '../lib/assessments/definitions.js'
import {PERSONALITY_ASSESSMENT_V13_SLOTS as slots} from '../lib/app/personality-assessment-v13.mjs'
const manifest=JSON.parse(await readFile(new URL('../docs/assessments/v13-translation-candidates-20261208.json',import.meta.url),'utf8'))
const assert=(ok,code)=>{if(!ok)throw Error(code)}
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export function compileV13Candidates(){
 const out=[]
 for(const row of manifest.candidates){
  const slot=slots.find(s=>s.definitionKey===row.key),pin=slot?.pins.find(p=>p.locale==='en'),p=row.sourcePin
  assert(pin&&JSON.stringify(pin)===JSON.stringify(p),'SOURCE_PIN_CHANGED:'+row.key)
  const original=getDefinitionById(p.id)
  assert(original.contentHash===p.contentHash&&original.questions.length===p.questionCount,'SOURCE_DEFINITION_CHANGED:'+row.key)
  for(const [locale,draft] of Object.entries(row.locales)){
   assert(['ru','es'].includes(locale)&&draft.items.length===original.questions.length&&draft.anchors.length===original.responseAnchors.length,'TRANSLATION_SHAPE:'+row.key)
   // Exact source metadata and numeric semantics; never change the original ID or published wording.
   const payload={key:row.key,locale,sourceDefinitionId:p.id,sourceContentHash:p.contentHash,translationStatus:row.translationStatus,responseAnchors:draft.anchors,questions:original.questions.map((q,i)=>({...q,text:draft.items[i]})),answerScale:original.answerScale,scoringKey:original.scoringKey,scoringVersion:original.scoringVersion,scoring:original.scoring,factors:original.factors}
   out.push({...payload,candidateHash:'sha256:'+hash(payload)})
  }
 }
 return out
}
if(process.argv[1]&&new URL('file://'+process.argv[1]).href===import.meta.url){
 const output=process.argv[2]
 if(!output)throw Error('Output path required; writes review manifest only')
 await writeFile(output,JSON.stringify(compileV13Candidates(),null,2)+'\n')
}
