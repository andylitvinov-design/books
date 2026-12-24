import test from 'node:test'
import assert from 'node:assert/strict'
import { ASSESSMENT_DEFINITIONS, getAssessmentDefinition } from '../lib/assessments/definitions.js'
import { MONITORING_CATALOG } from '../data/assessments/catalog.js'
import { scoreAssessment } from '../lib/assessments/scoring.js'
import { assertAssessmentSourceIntegrity, approvedLegacySourceKeys } from './helpers/legacy-source-fingerprint.mjs'
import { verifiedHistoryResult } from '../lib/assessments/verified-history.js'
import { syntheticTraumaContext } from './helpers/trauma-context-fixtures.mjs'
import { PRIORITY_METHODS_2026 } from '../data/assessments/priority-methods-2026.js'
import { PROFESSIONAL_SCALE_RESOURCES } from '../data/assessments/professional-scale-resources-2026.js'

const ALL = ASSESSMENT_DEFINITIONS
const register = new Map(ALL.map(d => [d.key + ':' + d.version + ':' + d.instrumentLocale, d]))
const identity = d => d.key + '/' + d.version + '/' + d.instrumentLocale
const bound = (q, d, edge) => q[edge] ?? d.answerScale?.[edge]
const two = n => Math.round(n * 100) / 100
const OVERLAP_KEYS = new Set([
  'itq-adult', 'pcl-5', 'hh-monthly-profile', 'compassion-scale',
  'mhc-sf', 'mspss', 'hh-resource-pulse', 'phq-4', 'cdc-hrqol-4',
  'ders-16', // Its five nonoverlapping components also contribute to the total.
])
const eligibleMethod = new Set(['mean','sum','value','capped_sum','healthy_days',
  'official-age-mode-lookup','classic-shaded-count','person-mean-centered'])
function scoringShape(d) {
  return (d.scoring?.dimensions || []).map(s=>({
    key:s.key, method:s.method, items:s.items, reverseItems:s.reverseItems||[],
    min:s.min,max:s.max,multiplier:s.multiplier??1,
    direction:s.direction??null, dimensionClass:s.dimensionClass??null,
    ...(s.method==='person-mean-centered'?{centeringItems:s.centeringItems,responseRecode:s.responseRecode}:{}),
  }))
}
function itemShape(d) {
  return d.questions.map(q=>({
    id:q.id, min:bound(q,d,'min'),max:bound(q,d,'max'),
    keyed:q.keyed??null,direction:q.direction??null,
    hasAnchors:!!q.responseAnchors, count:q.responseAnchors?.length??null,
  }))
}
function analyze(d) {
  const issues=[], dimensions=d.scoring?.dimensions||[],
    byId=new Map(d.questions.map(q=>[q.id,q])),
    use=new Map(d.questions.map(q=>[q.id,0]))
  if (new Set(d.questions.map(q=>q.id)).size!==d.questions.length)
    issues.push('duplicate question ids')
  if(new Set(dimensions.map(s=>s.key)).size!==dimensions.length)
    issues.push('duplicate scale keys')
  for(const q of d.questions) {
    const min=bound(q,d,'min'),max=bound(q,d,'max')
    if(!Number.isInteger(min)||!Number.isInteger(max)||max<=min)
      issues.push('invalid response endpoints '+q.id)
    if(typeof q.text!=='string'||!q.text.trim())
      issues.push('empty item wording '+q.id)
    if(q.responseAnchors && q.responseAnchors.length!==max-min+1)
      issues.push('item answer anchor mismatch '+q.id)
  }
  if(Array.isArray(d.responseAnchors)&&d.answerScale &&
    d.responseAnchors.length!==d.answerScale.max-d.answerScale.min+1)
      issues.push('form answer anchor mismatch')
  let links=0, overlaps=0
  for(const spec of dimensions){
    const keys=spec.items||[]
    if(!eligibleMethod.has(spec.method))issues.push('unsupported method '+spec.key)
    if(!keys.length||new Set(keys).size!==keys.length)issues.push('empty/duplicate item list '+spec.key)
    if(!Number.isFinite(spec.min)||!Number.isFinite(spec.max)||spec.min>=spec.max)
      issues.push('invalid scale endpoints '+spec.key)
    if((spec.reverseItems||[]).some(key=>!keys.includes(key)))
      issues.push('invalid reversed item '+spec.key)
    const included=[]
    for(const id of keys){
      links++
      const q=byId.get(id)
      if(!q){issues.push('unregistered referenced question '+id);continue}
      const used=(use.get(id)||0)+1
      if(used>1)overlaps++
      use.set(id,used)
      included.push(q)
      if(q.direction && spec.direction && q.direction!==spec.direction &&
          !(spec.reverseItems||[]).includes(id))
        issues.push('question/scoring polarity mismatch '+spec.key+'/'+id)
    }
    if (included.length!==keys.length)continue
    if(['mean','sum','value'].includes(spec.method)){
      if(spec.method==='value'&&keys.length!==1)issues.push('value method has multiple source items')
      const multiplier=spec.multiplier??1
      if(!Number.isFinite(multiplier)||multiplier<=0||multiplier>100)
        issues.push('invalid multiplier '+spec.key)
      else {
        const minSum=included.reduce((n,q)=>n+bound(q,d,'min'),0)
        const maxSum=included.reduce((n,q)=>n+bound(q,d,'max'),0)
        const denom=spec.method==='mean'?keys.length:1
        if(spec.min!==two(minSum*multiplier/denom)||spec.max!==two(maxSum*multiplier/denom))
          issues.push('declared score min/max differs from source item bounds '+spec.key)
      }
    } else if (spec.method==='person-mean-centered'){
      // ESS21 priorities share the mean of every portrait. Their bounds are
      // smaller than +/-5 because the selected items also enter that mean.
      const count=d.questions.length, extent=two(5*(count-keys.length)/count)
      if(d.scoringKey!=='pvq21-ess8-centered'||count!==21||![2,3].includes(keys.length)||
         spec.min!==-extent||spec.max!==extent||spec.responseRecode!=='7-minus-response'||
         spec.direction!=='non-normative'||spec.dimensionClass!=='values'||
         JSON.stringify(spec.centeringItems)!==JSON.stringify(d.questions.map(q=>q.id))||
         spec.reverseItems!==undefined||spec.multiplier!==undefined)
        issues.push('incorrect PVQ21 person-mean-centering contract '+spec.key)
    } else if (spec.method==='capped_sum' || spec.method==='healthy_days'){
      if(keys.length!==2||spec.cap!==30||spec.min!==0||spec.max!==30)
        issues.push('incorrect 30-day scoring contract '+spec.key)
    }
  }
  const unscored=['configured','pvq21-ess8-centered'].includes(d.scoringKey)||d.administration
    ? [...use.entries()].filter(([,count])=>count===0).map(([id])=>id) : []
  if(unscored.length && !(d.key==='itq-adult'&&unscored.length===6))
    issues.push('unassigned questions '+unscored.join(', '))
  if(overlaps && !OVERLAP_KEYS.has(d.key))
    issues.push('unexpected overlapping total/subscale items')
  return {issues,links,dimensions:dimensions.length,unscored,overlaps}
}
test('five item-only source fingerprints are immutable and separately sealed against entire source changes',()=>{
  const keys=approvedLegacySourceKeys()
  assert.equal(keys.length,5)
  for(const key of keys){
    const def=ALL.find(item=>item.key===key&&item.version==='v1'&&item.instrumentLocale==='en')
    assert.ok(def,'Expected registered legacy source '+key)
    assert.equal(assertAssessmentSourceIntegrity(def),'legacy-source-fingerprint')
    assert.throws(()=>assertAssessmentSourceIntegrity({
      ...def,source:{...def.source,title:def.source.title+' altered'},
    }),/entire original v1 questionnaire has changed/)
    assert.throws(()=>assertAssessmentSourceIntegrity({
      ...def,contentHash:'sha256:'+'0'.repeat(64),
    }),/published source-item fingerprint has changed/)
  }
})

test('whole published library has exact provenance, no orphaned rubric or score-bound errors',()=>{
  assert.ok(ALL.length>=230)
  assert.ok(new Set(ALL.map(d=>d.id)).size===ALL.length)
  assert.equal(register.size,ALL.length)
  const summary={forms:0,scales:0,links:0,unscored:0,shared:0,
    authors:0,researchCandidates:0}
  for(const d of ALL) {
    const label=identity(d)
    assertAssessmentSourceIntegrity(d)
    const scored=analyze(d)
    assert.deepEqual(scored.issues,[],label)
    assert.ok(d.questions.length>0,label)
    assert.ok(d.scoringKey&&d.scoringVersion&&d.resultVersion,label)
    assert.ok(d.source?.title,label)
    summary.forms++
    summary.scales+=scored.dimensions
    summary.links+=scored.links
    summary.unscored+=scored.unscored.length
    summary.shared+=scored.overlaps
    if(d.key.startsWith('hh-'))summary.authors++
    else summary.researchCandidates++
  }
  assert.ok(summary.forms>=230)
  assert.ok(summary.scales>=417)
  assert.ok(summary.links>=2072)
  assert.equal(summary.unscored,6,'ITQ impairment context items are not part of a symptom sum')
  assert.ok(summary.shared>=128,'Some validated totals intentionally reuse subscale items')
  assert.ok(summary.authors>0&&summary.researchCandidates>0)
})

test('all 145 active catalog keys resolve to the intended immutable scorer and language',()=>{
  const active=MONITORING_CATALOG.filter(x=>x.startable)
  assert.equal(new Set(active.map(x=>x.key)).size,active.length,'No duplicate startable test IDs')
  assert.ok(active.length>=145)
  for(const card of active){
    const available=ALL.filter(d=>d.key===card.key&&d.version===card.version)
    assert.ok(available.length>0,'Catalog must not point to a nonexistent questionnaire '+card.key)
    assert.ok(available.every(d=>getAssessmentDefinition(d.key,d.version,d.instrumentLocale)===d))
    assert.ok(card.rightsStatus==='cleared','Uncleared research entry must not become runnable '+card.key)
    assert.ok(card.title && card.description,'Each test should say what it examines '+card.key)
  }
})

test('all exact EN/RU pairs preserve item numbers, responses and scoring geometry',()=>{
  const pairs=[]
  for(const d of ALL.filter(q=>q.instrumentLocale==='en')){
    const other=register.get(d.key+':'+d.version+':ru')
    if(!other)continue // English-only source is not an authorized Russian adaptation.
    pairs.push([d,other])
    assert.deepEqual(itemShape(d),itemShape(other),identity(d)+' answer semantics')
    assert.deepEqual(scoringShape(d),scoringShape(other),identity(d)+' scale scoring semantics')
    assert.equal(d.questions.length,other.questions.length)
  }
  assert.ok(pairs.length>=80,'All installed bilingual forms must be checked')
})

test('every registered version yields verified exact-source reports at both response endpoints',()=>{
  for(const d of ALL)for(const edge of ['min','max']){
    const answers=Object.fromEntries(d.questions.map(q=>[q.id,bound(q,d,edge)]))
    const originalJSON=JSON.stringify(answers)
    const scored=scoreAssessment(d,answers,syntheticTraumaContext(d))
    assert.equal(JSON.stringify(answers),originalJSON,'Read-only scorer may not mutate answers')
    assert.equal(verifiedHistoryResult(scored),true,identity(d)+' '+edge)
    assert.ok(scored.dimensions.length>0)
    assert.ok(scored.dimensions.every(row=>Number.isFinite(row.value)&&row.value>=row.min&&row.value<=row.max))
  }
})


test('research-only and rights-gated scale metadata never silently exposes a runnable test',()=>{
  const runnable=new Set(MONITORING_CATALOG.filter(x=>x.startable).map(x=>x.key))
  const installed=new Set(ALL.map(x=>x.key))
  assert.ok(PRIORITY_METHODS_2026.length>=15)
  for(const resource of PRIORITY_METHODS_2026){
    assert.ok(['permission_required','rights_review','open_reuse'].includes(resource.status))
    assert.equal(Array.isArray(resource.questions),false,'No actual protected item list may be imported as research metadata')
    if(resource.status!=='open_reuse'){
      assert.equal(runnable.has(resource.key),false,
        'Unlicensed/review-only reference must not become a new test '+resource.key)
      assert.equal(installed.has(resource.key),false,
        'Research metadata must not create registered scorer '+resource.key)
    }
  }
  for(const row of Object.values(PROFESSIONAL_SCALE_RESOURCES)){
    assert.equal(row.downloadType,'educational_scale_guide_only',
      row.key+' must remain an educational document, not an instrument PDF')
    assert.ok(!Array.isArray(row.questions),'Protected source item text must remain absent from educational references')
    assert.ok(typeof row.rightsNotice==='string' && row.rightsNotice.length>10)
  }
})


test('each of the 2,000+ assigned questionnaire responses changes its intended numeric scale by the exact keyed step',()=>{
  let checked=0,reverse=0,centered=0
  for(const d of ALL.filter(x=>['configured','pcl5-trauma','itq-adult-trauma','pvq21-ess8-centered'].includes(x.scoringKey))){
    if(d.scoringKey==='pvq21-ess8-centered'){
      // One raw answer increment reduces its recoded importance by one and
      // reduces the shared person mean by 1/21. It therefore changes ALL ten
      // priorities: -1/n+1/21 for its own value; +1/21 for the other nine.
      // Compare rounded final scores from unrounded means, not rounded deltas.
      const mid=Object.fromEntries(d.questions.map((q,i)=>[q.id,2+i%4]))
      const baseline=scoreAssessment(d,mid)
      const total=d.questions.reduce((sum,q)=>sum+7-mid[q.id],0)
      for(const question of d.questions){
        const afterInputs={...mid,[question.id]:mid[question.id]+1}
        const scored=scoreAssessment(d,afterInputs)
        for(const spec of d.scoring.dimensions){
          const own=spec.items.includes(question.id),count=spec.items.length
          const selected=spec.items.reduce((sum,id)=>sum+7-mid[id],0)
          const unrounded=selected/count-total/21
          const delta=1/21-(own?1/count:0)
          const before=baseline.dimensions.find(row=>row.key===spec.key)
          const after=scored.dimensions.find(row=>row.key===spec.key)
          assert.equal(before.value,two(unrounded))
          assert.equal(after.value,two(unrounded+delta),identity(d)+' '+spec.key+'/'+question.id+' centered change')
          assert.equal(Math.sign(after.value-before.value),own?-1:1)
          assert.equal(after.direction,'non-normative')
          assert.equal(after.min,before.min);assert.equal(after.max,before.max)
          checked++;centered++
        }
      }
      continue
    }
    const specs=(d.scoring?.dimensions||[]).filter(spec=>['mean','sum','value'].includes(spec.method))
    if(!specs.length)continue
    const mid=Object.fromEntries(d.questions.map(q=>[q.id,Math.floor((bound(q,d,'min')+bound(q,d,'max'))/2)]))
    const context=syntheticTraumaContext(d)
    const baseline=scoreAssessment(d,mid,context)
    for(const spec of specs){
      const before=baseline.dimensions.find(x=>x.key===spec.key)
      assert.ok(before,identity(d)+' missing dimension '+spec.key)
      for(const id of spec.items){
        const q=d.questions.find(q=>q.id===id)
        const direction=mid[id]<bound(q,d,'max')?1:-1
        const afterInputs={...mid,[id]:mid[id]+direction}
        const scored=scoreAssessment(d,afterInputs,context)
        const after=scored.dimensions.find(x=>x.key===spec.key)
        const inverted=(spec.reverseItems||[]).includes(id)
        const expectedSign=direction*(inverted?-1:1)
        const multiplier=spec.multiplier??1
        const expectedStep=multiplier/(spec.method==='mean'?spec.items.length:1)
        const actual=after.value-before.value
        assert.equal(Math.sign(actual),Math.sign(expectedSign),
          identity(d)+' '+spec.key+'/'+id+' reverse-key direction')
        assert.ok(Math.abs(Math.abs(actual)-expectedStep)<=.011,
          identity(d)+' '+spec.key+'/'+id+' expected '+expectedStep+' got '+actual)
        assert.equal(after.min,before.min)
        assert.equal(after.max,before.max)
        if(inverted)reverse++
        checked++
      }
    }
  }
  assert.ok(checked>=2000,'No assigned response may be an unscored placeholder')
  assert.ok(reverse>=200,'Reverse-keyed psychometric items must actually change direction')
  assert.equal(centered,ALL.filter(d=>d.scoringKey==='pvq21-ess8-centered').length*21*10,
    'Every PVQ response must change its selected priority and all nine centered companions')
})
