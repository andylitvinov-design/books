// Exact, nonpersonal CI fixture for the already registered additive release.
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {readFile} from 'node:fs/promises'
import {ASSESSMENT_DEFINITIONS} from '../lib/assessments/definitions.js'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {interpretationBandModel} from '../lib/assessments/interpretation-registry.js'
import {validInterpretationRecord,loadInterpretationRecord,interpretationRecordApprovalKey} from '../lib/assessments/interpretation-record-integrity.js'
import {SCOPED_INTERPRETATION_DIGESTS} from '../lib/assessments/interpretation-approved-digests-extension.js'
import {RUNTIME_APPROVED_INTERPRETATION_DIGESTS} from '../lib/assessments/interpretation-runtime-approvals.js'
import {APPROVED_INTERPRETATION_DIGESTS} from '../lib/assessments/interpretation-approved-digests.js'
import {withResultInterpretations} from '../lib/app/result-interpretations.js'
const sha=bytes=>'sha256:'+crypto.createHash('sha256').update(bytes).digest('hex')
const semantic=model=>Object.fromEntries(Object.entries(model).filter(([key])=>!['registrySource','interpretationVersion','interpretationSourceCommit'].includes(key)))
const identity=r=>({definitionId:r.assessment_version_id,contentHash:r.definition_content_hash,interpretationVersion:r.interpretation_version,reportLocale:r.report_locale})
export async function verifyNativeSdV16({t,db,root,transaction,sourceSnapshot,sourceBefore,recordColumns}){
 const release=JSON.parse(await readFile(new URL('data/assessments/sd-v16-interpretation-release.json',root),'utf8'))
 const scope=JSON.parse(await readFile(new URL('docs/assessments/sd-v16-interpretation-scope-20261210.json',root),'utf8'))
 const encoded=(await readFile(new URL(release.seedPath,root),'utf8')).replace(/\s/g,'')
 assert.equal(sha(encoded),release.base64Sha256)
 const compressed=Buffer.from(encoded,'base64');assert.equal(compressed.length,release.gzipBytes);assert.equal(sha(compressed),release.gzipSha256)
 const raw=gunzipSync(compressed,{maxOutputLength:8*1024*1024});assert.equal(raw.length,release.rawBytes);assert.equal(sha(raw),release.rawSha256)
 const envelope=JSON.parse(raw)
 assert.equal(envelope.receipt.sourceCommit,release.sourceCommit);assert.equal(envelope.receipt.manifestSha256,release.manifestSha256)
 assert.equal(envelope.manifest.sourceTreeVerified,true);assert.equal(envelope.manifest.draft,false);assert.deepEqual(envelope.manifest.failures,[])
 assert.equal(envelope.manifest.parityChecks,4440);assert.equal(envelope.records.length,118)
 const rows=envelope.records.map(r=>({...r,payload_canonical:canonicalJSON(r.payload)}))
 const expected=rows.map(r=>[r.assessment_version_id,r.report_locale,r.payload_sha256,r.definition_content_hash].join('|')).sort().join('\n')
 assert.equal(sha(expected),release.aggregateSha256)
 const keys=rows.map(r=>interpretationRecordApprovalKey(identity(r)))
 assert.equal(new Set(keys).size,118);assert.deepEqual([...keys].sort(),Object.keys(SCOPED_INTERPRETATION_DIGESTS).sort())
 assert.equal(Object.keys(APPROVED_INTERPRETATION_DIGESTS).length,1380);assert.equal(Object.keys(RUNTIME_APPROVED_INTERPRETATION_DIGESTS).length,1498)
 for(const [k,d] of Object.entries(APPROVED_INTERPRETATION_DIGESTS))assert.equal(RUNTIME_APPROVED_INTERPRETATION_DIGESTS[k],d)
 for(const r of rows){
  const pin=scope.entries.find(e=>e.id===r.assessment_version_id)
  assert.equal(pin?.contentHash,r.definition_content_hash);assert.equal(r.source_commit,release.sourceCommit)
  assert.equal(validInterpretationRecord(r,identity(r)),true);assert.equal(SCOPED_INTERPRETATION_DIGESTS[interpretationRecordApprovalKey(identity(r))],r.payload_sha256)
 }
 const snapshot=async()=> (await db.query("SELECT md5(jsonb_agg(to_jsonb(v) ORDER BY assessment_version_id,interpretation_version,report_locale)::text) AS hash FROM app.assessment_interpretation_versions v WHERE source_commit<>$1",[release.sourceCommit])).rows[0].hash
 const before=await snapshot()
 let checks=0
 await t.test('SD V16: 118 exact canonical rows inserted in one native transaction; all historical receipts preserved',async()=>{
  assert.equal(Number((await db.query('SELECT count(*) count FROM app.assessment_interpretation_versions')).rows[0].count),1380)
  await db.query('BEGIN')
  try{
   const insert='INSERT INTO app.assessment_interpretation_versions ('+recordColumns.join(',')+') VALUES ('+recordColumns.map((_,i)=>'$'+(i+1)).join(',')+')'
   for(const r of rows)await db.query(insert,recordColumns.map(k=>['provenance','payload'].includes(k)?JSON.stringify(r[k]):r[k]))
   assert.equal(Number((await db.query('SELECT count(*) count FROM app.assessment_interpretation_versions')).rows[0].count),1498)
   assert.equal(await snapshot(),before)
   await db.query('COMMIT')
  }catch(error){await db.query('ROLLBACK');throw error}
 })
 await t.test('SD V16: normal backend loader, exact EN/RU source and all 4440 score readings',()=>transaction(async()=>{
  for(const r of rows){
   const def=ASSESSMENT_DEFINITIONS.find(d=>d.id===r.assessment_version_id);assert.equal(def?.contentHash,r.definition_content_hash)
   const baseline=scoreAssessment(def,Object.fromEntries(def.questions.map(q=>[q.id,q.min??def.answerScale.min])))
   const payload=await loadInterpretationRecord(db,identity(r));assert.deepEqual(payload,r.payload)
   for(const spec of payload.dimensions)for(const value of spec.allowedValues){
    const dimension={...baseline.dimensions.find(d=>d.key===spec.signature.key),value}
    const result={...baseline,dimensions:baseline.dimensions.map(d=>d.key===dimension.key?dimension:d)}
    const enriched={...result,interpretationRecords:{[r.report_locale]:payload}}
    const model=interpretationBandModel(enriched,dimension,r.report_locale)
    assert.equal(model.registrySource,'database')
    assert.deepEqual(semantic(model),semantic(interpretationBandModel(result,dimension,r.report_locale)))
    checks++
   }
   const [projected]=await withResultInterpretations(db,[baseline]);assert.ok(projected.interpretationRecords[r.report_locale])
  }
  assert.equal(checks,4440)
  const first=rows[0]
  assert.equal(await loadInterpretationRecord(db,{...identity(first),contentHash:'sha256:'+'0'.repeat(64)}),null)
 },'hh_app_backend'))
 assert.equal(checks,4440)
 assert.equal(await snapshot(),before);assert.deepEqual(await sourceSnapshot(db),sourceBefore)
 for(const table of ['assessment_runs','assessment_results','profile_snapshots','accounts'])assert.equal(Number((await db.query('SELECT count(*) count FROM app.'+table)).rows[0].count),0)
 return {status:'passed',recordCount:118,parityChecks:checks,totalRegistryRows:1498,sourceCommit:release.sourceCommit}
}
