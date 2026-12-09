import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {V14_COMPLETION_DEFINITIONS as definitions,V14_COMPLETION_CATALOG as catalog} from '../data/assessments/personality-v14-source-completion.js'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {getAssessmentDefinition} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {buildAssessmentResultReport} from '../lib/assessments/result-report.js'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
import {assessmentValidity} from '../lib/assessments/psychometric-validity-2026.js'
import {PERSONALITY_STAR_AXES,personalityStarAssessmentHref} from '../lib/app/personality-star.mjs'
import {PERSONALITY_ASSESSMENT_V13_SLOTS} from '../lib/app/personality-assessment-v13.mjs'
import {v13LibraryHref} from '../lib/app/personality-v13-journey.mjs'
const gse=definitions.find(d=>d.key==='gse-10'),bfas=definitions.find(d=>d.key==='ipip-aspect-assertiveness-10')
test('GSE author edition and separate BFAS aspect: exact geometry, licence, source and report',()=>{
  assert.equal(definitions.length,2)
  assert.equal(catalog.length,2)
  assert.equal(new Set(definitions.map(d=>d.id)).size,2)
  assert.deepEqual(gse.responseAnchors,['Not at all true','Hardly true','Moderately true','Exactly true'])
  assert.equal(gse.questions[2].text,'It is easy for me to stick to my aims and accomplish my goals.')
  assert.equal(gse.questions[9].text,'I can usually handle whatever comes my way.')
  assert.equal(gse.source.licenseUrl,'https://creativecommons.org/licenses/by/4.0/')
  assert.equal(bfas.source.permissionUrl,'https://deyoung.psych.umn.edu/research')
  for(const d of definitions){
    const spec=d.scoring.dimensions[0],isGse=d===gse
    const {contentHash,...body}=d
    assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(body)).digest('hex'))
    assert.equal(getAssessmentDefinition(d.key,'v1','en'),d)
    assert.equal(d.questions.length,10)
    assert.equal(spec.method,isGse?'sum':'mean')
    assert.deepEqual(spec.reverseItems,isGse?[]:d.questions.slice(6).map(q=>q.id))
    for(const target of [1,2,3,d.answerScale.max]){
      const answers=Object.fromEntries(d.questions.map(q=>[q.id,spec.reverseItems.includes(q.id)?d.answerScale.min+d.answerScale.max-target:target]))
      const result=scoreAssessment(d,answers)
      assert.equal(result.dimensions.length,1)
      assert.equal(result.dimensions[0].value,isGse?target*10:target)
      for(const locale of ['en','ru']){
        const report=buildAssessmentResultReport(result,locale)
        assert.equal(report.sections.length,1)
        assert.equal(report.sections[0].bandBasis,'descriptive')
        assert.ok(report.sections[0].meaning.length>50)
      }
    }
    for(let i=0;i<10;i++){
      const answers=Object.fromEntries(d.questions.map((q,j)=>[q.id,j===i?d.answerScale.max:1]))
      const expected=isGse?13:(6*1+4*5+(i<6?4:-4))/10
      assert.equal(scoreAssessment(d,answers).dimensions[0].value,expected)
    }
    assert.throws(()=>scoreAssessment(d,{}))
    assert.throws(()=>scoreAssessment(d,Object.fromEntries(d.questions.map(q=>[q.id,6]))))
    const entry=buildExplorerEntries({locale:'en',audience:'account'}).find(e=>e.key===d.key)
    assert.ok(entry?.selectable&&entry.free&&entry.explicitOptIn&&!entry.starterEligible&&!entry.guestEligible)
    assert.equal(buildExplorerEntries({locale:'en',audience:'guest'}).find(e=>e.key===d.key)?.selectable,false)
    const evidence=assessmentValidity(entry.catalog,{locale:'en'})
    assert.equal(evidence.group,'published_source_pending')
    assert.equal(evidence.grade,null)
  }
})
test('GSE exact version opens the existing course and star; BFAS never substitutes for IPIP-NEO',()=>{
 const entries=buildExplorerEntries({locale:'en',audience:'account'})
 const slot=PERSONALITY_ASSESSMENT_V13_SLOTS.find(s=>s.slotId==='v13.1-l13:gse')
 assert.equal(slot.definitionKey,gse.key)
 assert.equal(slot.pins[0].id,gse.id)
 assert.ok(v13LibraryHref(slot,slot.pins[0],'en',entries))
 const ray=PERSONALITY_STAR_AXES.find(a=>a.key===gse.key)
 assert.equal(ray.dimension,gse.scoring.dimensions[0].key)
 assert.equal(ray.pins[0].contentHash,gse.contentHash)
 assert.ok(personalityStarAssessmentHref(ray,'en',{en:entries}))
 assert.ok(!PERSONALITY_STAR_AXES.some(a=>a.key===bfas.key))
 const seed=readFileSync(new URL('../supabase/migrations/20261207042013_hh_v14_gse_bfas_original_2026.sql',import.meta.url),'utf8')
 assert.deepEqual(JSON.parse(seed.split('$hh_gse_bfas$')[1]),definitions)
})
