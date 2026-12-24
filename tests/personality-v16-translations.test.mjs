import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {getDefinitionById} from '../lib/assessments/definitions.js'
import {V16_CATALOG} from '../lib/app/personality-v16-modular.mjs'
import {translateV16Definition} from '../lib/app/personality-v16-translation-review.mjs'
import {compileV16TranslationCandidates} from '../scripts/compile-v16-translation-candidates.mjs'
const manifest=JSON.parse(readFileSync(new URL('../docs/assessments/v16-translation-candidates-20261209.json',import.meta.url),'utf8'))
const digest=text=>'sha256:'+createHash('sha256').update(text).digest('hex')
const stripText=q=>Object.fromEntries(Object.entries(q).filter(([k])=>!['text','responseAnchors'].includes(k)))
test('51 review-only editions; Russian MHC-SF has an explicit rights hold',()=>{
 assert.equal(manifest.candidates.length,51)
 assert.equal(manifest.candidates.filter(c=>c.locale==='ru').length,26)
 assert.equal(manifest.candidates.filter(c=>c.locale==='es').length,25)
 assert.equal(manifest.pending.length,3)
 assert.deepEqual(manifest.pending.map(c=>c.key+':'+c.locale).sort(),['gad-7:es','mhc-sf:es','phq-9:es'])
 const all=compileV16TranslationCandidates()
 assert.equal(new Set(all.map(c=>c.definition.id)).size,51)
 for(const c of all)assert.equal(c.status,'review-only')
})
test('real source hashes, item identity, ranges, scoring, safety and attribution remain exact',()=>{
 for(const {definition:d} of compileV16TranslationCandidates()){
  const original=getDefinitionById(d.source.translationSourceDefinitionId)
  const {contentHash,...payload}=d
  assert.equal(contentHash,digest(canonicalJSON(payload)))
  assert.equal(d.source.translationSourceContentHash,original.contentHash)
  assert.equal(d.source.permission,original.source.permission)
  assert.notEqual(d.id,original.id)
  assert.deepEqual(d.questions.map(stripText),original.questions.map(stripText))
  assert.deepEqual(d.scoring,original.scoring);assert.deepEqual(d.factors,original.factors)
  assert.deepEqual(d.answerScale,original.answerScale);assert.equal(d.timeframe,original.timeframe)
  assert.equal(d.responseAnchors?.length,original.responseAnchors?.length)
  assert.equal(d.source.translationStatus,'hh-forward-translation-unvalidated')
  assert.ok(d.translationVersion.endsWith('-unvalidated'))
 }
})
test('source version or changed item order/anchor count fails closed',()=>{
 const c=manifest.candidates[0],pin=V16_CATALOG.methods.find(m=>m.key===c.key).pins.find(p=>p.locale==='en'),o=getDefinitionById(pin.id)
 const compile=(candidate,source=o)=>translateV16Definition(source,candidate,pin,()=> 'a',digest,manifest.sourceCanonicalHashes[pin.id])
 assert.throws(()=>compile({...c,items:c.items.slice(1)}),/ITEM_COUNT/)
 assert.throws(()=>compile({...c,items:[...c.items].reverse()}),/ITEM_SHAPE/)
 assert.throws(()=>compile({...c,responseAnchors:['changed']}),/TEXT_SHAPE/)
 assert.throws(()=>compile({...c,status:'published'}),/REVIEW_ONLY/)
 assert.throws(()=>compile(c,{...o,questions:o.questions.map((q,i)=>i? q:{...q,text:'changed'})}),/SOURCE_HASH/)
})
