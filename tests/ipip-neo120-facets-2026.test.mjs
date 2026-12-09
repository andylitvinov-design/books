import { assessmentValidity } from '../lib/assessments/psychometric-validity-2026.js'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {IPIP_NEO_FACET_DEFINITIONS as defs,IPIP_NEO_FACET_CATALOG as catalog} from '../data/assessments/ipip-neo120-facets-2026.js'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {getAssessmentDefinition} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {buildAssessmentResultReport} from '../lib/assessments/result-report.js'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
import {PERSONALITY_STAR_AXES} from '../lib/app/personality-star.mjs'
const reverseOrdinals={
  'ipip-neo120-a1-trust-4':[4],
  'ipip-neo120-c3-dutifulness-4':[3,4],
  'ipip-neo120-c4-achievement-striving-4':[3,4],
  'ipip-neo120-c5-self-discipline-4':[3,4],
  'ipip-neo120-c6-cautiousness-4':[1,2,3,4],
  'ipip-neo120-e3-assertiveness-4':[4],
}
test('six independent source-English facets: immutable identity, exact published polarity, complete descriptive scores',()=>{
  assert.equal(defs.length,6)
  assert.equal(catalog.length,6)
  assert.equal(new Set(defs.map(d=>d.id)).size,6)
  for(const d of defs){
    const {contentHash,...body}=d
    assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(body)).digest('hex'))
    assert.equal(getAssessmentDefinition(d.key,'v1','en'),d)
    assert.equal(d.questions.length,4)
    const spec=d.scoring.dimensions[0]
    assert.deepEqual(spec.reverseItems,reverseOrdinals[d.key].map(i=>d.questions[i-1].id))
    for(const target of [1,3,5]){
      const answers=Object.fromEntries(d.questions.map(q=>[q.id,spec.reverseItems.includes(q.id)?6-target:target]))
      const result=scoreAssessment(d,answers)
      assert.equal(result.dimensions.length,1)
      assert.equal(result.dimensions[0].value,target*4)
      for(const locale of ['en','ru']){
        const report=buildAssessmentResultReport(result,locale)
        assert.equal(report.sections.length,1)
        assert.equal(report.sections[0].bandBasis,'descriptive')
        assert.ok(report.sections[0].meaning.length>50)
      }
    }
    assert.throws(()=>scoreAssessment(d,{}))
    assert.throws(()=>scoreAssessment(d,Object.fromEntries(d.questions.map(q=>[q.id,6]))))
    const ray=PERSONALITY_STAR_AXES.find(a=>a.key===d.key)
    assert.equal(ray.status,'registered')
    assert.equal(ray.dimension,spec.key)
    assert.equal(ray.pins[0].contentHash,d.contentHash)
    assert.equal(ray.pins[0].id,d.id)
    assert.equal(ray.pins[0].locale,'en')
    const entry=buildExplorerEntries({locale:'en',audience:'account'}).find(x=>x.key===d.key)
    assert.ok(entry?.selectable&&entry.explicitOptIn&&entry.free)
    assert.equal(entry.starterEligible,false)
    assert.equal(entry.guestEligible,false)
  }
})

test('source evidence and DB migration remain exact, independent validation is not inferred',()=>{
  const migration=readFileSync(new URL('../supabase/migrations/20261206212815_hh_ipip_neo120_facets_2026.sql',import.meta.url),'utf8')
  assert.deepEqual(JSON.parse(migration.split('$hh_neo120$')[1]),defs)
  for(const item of catalog){
    const evidence=assessmentValidity(item,{locale:'en'})
    assert.equal(evidence.group,'published_source_pending')
    assert.equal(evidence.grade,null)
    assert.equal(evidence.priority,0)
    assert.equal(evidence.sourceUrl,defs.find(d=>d.key===item.key).source.url)
    assert.equal(buildExplorerEntries({locale:'en',audience:'guest'}).find(e=>e.key===item.key)?.selectable,false)
  }
})
