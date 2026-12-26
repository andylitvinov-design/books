/** Additive course-completion proof in the existing isolated PostgreSQL C2 run.
 * Uses the same connected service, roles and source snapshot as v1/v2/v3/SD V16.
 * Executes the approved SQL file itself; there is no fixture INSERT substitute,
 * new connection, production destination, alternate workflow or skip flag.
 */
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {readFile} from 'node:fs/promises'
import {ASSESSMENT_DEFINITIONS} from '../lib/assessments/definitions.js'
import {NATIVE_COURSE_COMPLETION_DEFINITIONS} from '../data/assessments/native-course-completion-v1.mjs'
import {BRS_NATIVE_DEFINITIONS} from '../data/assessments/brs-native-v1.mjs'
import {SELF_DISCOVERY_RU_COMPLETION_DEFINITIONS} from '../data/assessments/self-discovery-ru-completion-v1.mjs'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {interpretationBandModel, INTERPRETATION_RULES_VERSION} from '../lib/assessments/interpretation-registry.js'
import {STORED_INTERPRETATION_VERSION} from '../lib/assessments/interpretation-resolution.js'
import {validInterpretationRecord, loadInterpretationRecord, interpretationRecordApprovalKey} from '../lib/assessments/interpretation-record-integrity.js'
import * as extensions from '../lib/assessments/interpretation-approved-digests-extension.js'
import {COURSE_COMPLETION_INTERPRETATION_DIGESTS} from '../lib/assessments/interpretation-approved-digests-extension.js'
import {RUNTIME_APPROVED_INTERPRETATION_DIGESTS} from '../lib/assessments/interpretation-runtime-approvals.js'
import {APPROVED_INTERPRETATION_DIGESTS} from '../lib/assessments/interpretation-approved-digests.js'
import {withResultInterpretations, RESULT_INTERPRETATION_LIMITS} from '../lib/app/result-interpretations.js'

const sha=bytes=>'sha256:'+crypto.createHash('sha256').update(bytes).digest('hex')
const semantic=model=>Object.fromEntries(Object.entries(model).filter(([key])=>!['registrySource','interpretationVersion','interpretationSourceCommit'].includes(key)))
const identity=row=>({definitionId:row.assessment_version_id,contentHash:row.definition_content_hash,interpretationVersion:row.interpretation_version,reportLocale:row.report_locale})
const aggregate=rows=>sha(rows.map(row=>[row.assessment_version_id,row.report_locale,row.payload_sha256,row.definition_content_hash].join('|')).sort().join('\n'))
const manifestRow=row=>({assessment_version_id:row.assessment_version_id,interpretation_version:row.interpretation_version,report_locale:row.report_locale,definition_content_hash:row.definition_content_hash,payload_sha256:row.payload_sha256})
const sortedRows=rows=>[...rows].sort((a,b)=>interpretationRecordApprovalKey(identity(a)).localeCompare(interpretationRecordApprovalKey(identity(b))))
const expectedDefinitions=[...NATIVE_COURSE_COMPLETION_DEFINITIONS,...BRS_NATIVE_DEFINITIONS,...SELF_DISCOVERY_RU_COMPLETION_DEFINITIONS]

export async function verifyNativeCourseCompletion({t,db,root,transaction,sourceSnapshot,sourceBefore,recordColumns}) {
  const release=JSON.parse(await readFile(new URL('data/assessments/course-completion-interpretation-release.json',root),'utf8'))
  assert.equal(release.recordCount,50)
  assert.equal(release.scopeCount,25)
  assert.equal(release.interpretationVersion,STORED_INTERPRETATION_VERSION)
  assert.equal(release.rulesEngineVersion,INTERPRETATION_RULES_VERSION)
  assert.match(release.sourceCommit,/^[a-f0-9]{40}$/)
  assert.ok(Number.isInteger(release.parityChecks)&&release.parityChecks>0)
  assert.equal(release.scopePath,'docs/assessments/course-completion-interpretation-scope-20261214.json')
  const scope=JSON.parse(await readFile(new URL(release.scopePath,root),'utf8'))
  assert.equal(scope.targetInterpretationVersion,release.interpretationVersion)
  assert.equal(scope.entries.length,release.scopeCount)
  assert.equal(new Set(scope.entries.map(entry=>entry.id)).size,release.scopeCount)
  assert.equal(expectedDefinitions.length,release.scopeCount)
  assert.deepEqual(scope.entries.map(entry=>[entry.id,entry.contentHash].join('|')).sort(),
    expectedDefinitions.map(definition=>[definition.id,definition.contentHash].join('|')).sort(),
    'The exact 25 forms must include current source-reviewed Russian editions, not stale editorial hashes')

  const encoded=(await readFile(new URL(release.seedPath,root),'utf8')).replace(/\s/g,'')
  assert.equal(sha(encoded),release.base64Sha256)
  const compressed=Buffer.from(encoded,'base64')
  assert.equal(compressed.length,release.gzipBytes)
  assert.equal(sha(compressed),release.gzipSha256)
  const raw=gunzipSync(compressed,{maxOutputLength:16*1024*1024})
  assert.equal(raw.length,release.rawBytes)
  assert.equal(sha(raw),release.rawSha256)
  const envelope=JSON.parse(raw)
  assert.equal(envelope.receipt.sourceCommit,release.sourceCommit)
  assert.equal(envelope.receipt.manifestSha256,release.manifestSha256)
  assert.equal(envelope.receipt.recordCount,release.recordCount)
  assert.equal(envelope.receipt.parityChecks,release.parityChecks)
  assert.equal(envelope.manifest.sourceCommit,release.sourceCommit)
  assert.equal(envelope.manifest.interpretationVersion,release.interpretationVersion)
  assert.equal(envelope.manifest.sourceTreeVerified,true)
  assert.equal(envelope.manifest.draft,false)
  assert.deepEqual(envelope.manifest.failures,[])
  assert.equal(envelope.manifest.recordCount,release.recordCount)
  assert.equal(envelope.manifest.scopeCount,release.scopeCount)
  assert.equal(envelope.manifest.parityChecks,release.parityChecks)
  assert.equal(envelope.records.length,release.recordCount)
  assert.ok(envelope.records.every(row=>row.payload_canonical===undefined),
    'Compact fixture omits canonical duplicates; reconstruct and verify their hashes')
  const rows=envelope.records.map(row=>({...row,payload_canonical:canonicalJSON(row.payload)}))
  assert.equal(aggregate(rows),release.aggregateSha256)
  assert.deepEqual(sortedRows(envelope.manifest.records).map(manifestRow),sortedRows(rows).map(manifestRow))
  const keys=rows.map(row=>interpretationRecordApprovalKey(identity(row)))
  assert.equal(new Set(keys).size,release.recordCount)
  assert.deepEqual([...keys].sort(),Object.keys(COURSE_COMPLETION_INTERPRETATION_DIGESTS).sort())
  const actualDomainCount=rows.reduce((total,row)=>total+row.payload.dimensions.reduce((sum,dimension)=>sum+dimension.allowedValues.length,0),0)
  assert.equal(actualDomainCount,release.parityChecks,'Parity count is derived from every exported finite domain')
  for(const map of [APPROVED_INTERPRETATION_DIGESTS,...Object.values(extensions)]) {
    for(const [key,value] of Object.entries(map))assert.equal(RUNTIME_APPROVED_INTERPRETATION_DIGESTS[key],value,
      'The additive runtime allowlist must retain every older approval')
  }
  for(const definition of expectedDefinitions) {
    assert.equal(ASSESSMENT_DEFINITIONS.find(row=>row.id===definition.id),definition)
    const pair=rows.filter(row=>row.assessment_version_id===definition.id)
    assert.deepEqual(pair.map(row=>row.report_locale).sort(),['en','ru'])
    for(const row of pair) {
      assert.equal(row.definition_content_hash,definition.contentHash)
      assert.equal(row.source_commit,release.sourceCommit)
      assert.equal(row.interpretation_version,release.interpretationVersion)
      assert.equal(row.rules_engine_version,release.rulesEngineVersion)
      assert.equal(sha(row.payload_canonical),row.payload_sha256)
      assert.equal(validInterpretationRecord(row,identity(row)),true)
      assert.equal(RUNTIME_APPROVED_INTERPRETATION_DIGESTS[interpretationRecordApprovalKey(identity(row))],row.payload_sha256)
    }
  }

  const sql=await readFile(new URL(release.sqlSeedPath,root),'utf8')
  assert.equal(sha(sql),release.sqlSeedSha256)
  assert.doesNotMatch(sql,/DRAFT_INTERPRETATION_SEED_PGLITE_ONLY|DRAFT \/ PGLITE TEST ONLY/)
  const historicalSnapshot=async()=>(await db.query(
    'SELECT md5(jsonb_agg(to_jsonb(v) ORDER BY assessment_version_id,interpretation_version,report_locale)::text) AS hash FROM app.assessment_interpretation_versions v WHERE source_commit<>$1',
    [release.sourceCommit])).rows[0].hash
  const countRows=async()=>Number((await db.query('SELECT count(*) count FROM app.assessment_interpretation_versions')).rows[0].count)
  const historicalBefore=await historicalSnapshot(),rowCountBefore=await countRows()
  assert.equal(Number((await db.query('SELECT count(*) count FROM app.assessment_interpretation_versions WHERE source_commit=$1',[release.sourceCommit])).rows[0].count),0)
  let stored=[],checks=0,maxPairBytes=0,completedStages=0

  await t.test('Course completion: exact approved SQL adds all 50 rows and preserves historical/source bytes',async()=>{
    // The source-proven SQL contains its own transaction. Execute its exact
    // SHA-pinned bytes; do not replace it with row-by-row parameter inserts.
    await db.query(sql)
    assert.equal(await countRows(),rowCountBefore+release.recordCount)
    stored=(await db.query('SELECT '+recordColumns.join(',')+' FROM app.assessment_interpretation_versions WHERE source_commit=$1 ORDER BY assessment_version_id,report_locale',[release.sourceCommit])).rows
    assert.equal(stored.length,release.recordCount)
    const actual=sortedRows(stored),expected=sortedRows(rows)
    for(let i=0;i<actual.length;i++) {
      for(const column of recordColumns)assert.deepEqual(actual[i][column],expected[i][column],
        'Actual SQL readback differs at '+interpretationRecordApprovalKey(identity(actual[i]))+'/'+column)
      assert.equal(actual[i].payload_canonical,canonicalJSON(actual[i].payload))
      assert.equal(validInterpretationRecord(actual[i],identity(actual[i])),true)
    }
    assert.equal(aggregate(stored),release.aggregateSha256)
    assert.equal(await historicalSnapshot(),historicalBefore)
    assert.deepEqual(await sourceSnapshot(db),sourceBefore)
    completedStages++
  })

  await t.test('Course completion: normal backend projection and every allowed score match verified code',()=>transaction(async()=>{
    const projected=new Map()
    for(const definition of expectedDefinitions) {
      const baseline=scoreAssessment(definition,Object.fromEntries(definition.questions.map(question=>[question.id,question.min??definition.answerScale.min])))
      const [enriched]=await withResultInterpretations(db,[baseline])
      assert.deepEqual(Object.keys(enriched.interpretationRecords).sort(),['en','ru'])
      const bytes=Object.values(enriched.interpretationRecords).reduce((sum,payload)=>sum+Buffer.byteLength(JSON.stringify(payload)),0)
      assert.ok(bytes<=RESULT_INTERPRETATION_LIMITS.responseBytes)
      maxPairBytes=Math.max(maxPairBytes,bytes)
      projected.set(definition.id,{baseline,enriched})
    }
    for(const row of stored) {
      const {baseline,enriched}=projected.get(row.assessment_version_id)
      const payload=await loadInterpretationRecord(db,identity(row))
      assert.deepEqual(payload,row.payload)
      const projection=enriched.interpretationRecords[row.report_locale]
      assert.equal(projection.transportProjection,'exact-result-v1')
      assert.equal(projection.dimensions.length,baseline.dimensions.length)
      for(const original of baseline.dimensions) {
        const projectedSpec=projection.dimensions.find(part=>part.signature.key===original.key)
        assert.deepEqual(projectedSpec.allowedValues,[original.value])
        assert.ok(projectedSpec.variants.length>0)
        assert.ok(projectedSpec.variants.every(variant=>variant.values.length===1&&variant.values[0]===original.value))
        const normal=interpretationBandModel(enriched,original,row.report_locale)
        assert.equal(normal.registrySource,'database')
        assert.deepEqual(semantic(normal),semantic(interpretationBandModel(baseline,original,row.report_locale)))
      }
      for(const spec of payload.dimensions) {
        const original=baseline.dimensions.find(dimension=>dimension.key===spec.signature.key)
        assert.ok(original,'Exported dimension belongs to the real source scorer')
        const other=spec.allowedValues.find(value=>value!==original.value)
        assert.notEqual(other,undefined,'Every reviewed course scale has more than one possible value')
        const altered={...original,value:other}
        const reused={...enriched,dimensions:enriched.dimensions.map(part=>part.key===altered.key?altered:part)}
        assert.equal(interpretationBandModel(reused,altered,row.report_locale).registrySource,'code',
          'An exact-result transport projection cannot classify a changed score')
        for(const value of spec.allowedValues) {
        const dimension={...original,value}
        const result={...baseline,dimensions:baseline.dimensions.map(part=>part.key===dimension.key?dimension:part)}
        // The normal loader returns the full approved database payload. The
        // response DTO projection above is deliberately tied to one score and
        // must not be reused to test other values in the finite domain.
        const model=interpretationBandModel({...result,interpretationRecords:{[row.report_locale]:payload}},dimension,row.report_locale)
        assert.equal(model.registrySource,'database')
        assert.equal(model.verified,true)
        assert.equal(model.interpretationVersion,release.interpretationVersion)
        assert.deepEqual(semantic(model),semantic(interpretationBandModel(result,dimension,row.report_locale)))
        checks++
        }
      }
    }
    assert.equal(checks,release.parityChecks)
    // Wrong source bytes must fail the normal loader, not inherit another
    // edition's readable payload merely because the instrument key matches.
    for(const definition of expectedDefinitions) {
      const row=stored.find(record=>record.assessment_version_id===definition.id)
      assert.equal(await loadInterpretationRecord(db,{...identity(row),contentHash:'sha256:'+'0'.repeat(64)}),null)
      const corrupted={...row,payload_sha256:'sha256:'+'0'.repeat(64)}
      assert.equal(validInterpretationRecord(corrupted,identity(row)),false)
    }
    completedStages++
  },'hh_app_backend'))

  await t.test('Course completion: additive rows retain backend-only access and immutable historical/source records',async()=>{
    for(const role of ['anon','authenticated','interpretation_rogue_default'])
      await assert.rejects(transaction(()=>db.query('SELECT payload FROM app.assessment_interpretation_versions WHERE source_commit=$1',[release.sourceCommit]),role),error=>error?.code==='42501')
    for(const sql of [
      'UPDATE app.assessment_interpretation_versions SET created_at=created_at WHERE source_commit=$1',
      'DELETE FROM app.assessment_interpretation_versions WHERE source_commit=$1',
    ])await assert.rejects(transaction(()=>db.query(sql,[release.sourceCommit])),error=>error?.code==='55000')
    assert.equal(await countRows(),rowCountBefore+release.recordCount)
    assert.equal(await historicalSnapshot(),historicalBefore)
    assert.deepEqual(await sourceSnapshot(db),sourceBefore)
    for(const table of ['assessment_runs','assessment_results','profile_snapshots','accounts'])
      assert.equal(Number((await db.query('SELECT count(*) count FROM app.'+table)).rows[0].count),0)
    completedStages++
  })
  assert.equal(completedStages,3,'Every course-completion native verification stage must complete')
  assert.equal(checks,release.parityChecks)
  return {status:'passed',recordCount:stored.length,scopeCount:expectedDefinitions.length,parityChecks:checks,
    historicalRegistryRows:rowCountBefore,totalRegistryRows:rowCountBefore+stored.length,maxPairBytes,
    sourceCommit:release.sourceCommit,sqlSeedSha256:release.sqlSeedSha256}
}
