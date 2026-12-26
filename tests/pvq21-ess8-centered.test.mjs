import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {NATIVE_PVQ21_ESS8_DEFINITIONS as definitions, NATIVE_PVQ21_ESS8_CATALOG} from '../data/assessments/native-pvq21-ess8-v1.mjs'
import {NATIVE_COURSE_UNVALIDATED_IDS} from '../data/assessments/native-course-completion-v1.mjs'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {getAssessmentDefinition, getDefinitionById} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {scorePvq21Ess8, pvq21AttainableValues, isAttainablePvq21Value} from '../lib/assessments/pvq21-scoring.mjs'
import {exactInterpretationDefinition} from '../lib/assessments/interpretation-context.js'
import {interpretationBandModel} from '../lib/assessments/interpretation-registry.js'
import {getTestScaleGuide} from '../lib/assessments/scale-guides.js'
import {auditTestKey} from '../lib/assessments/test-kinds.js'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'

// Independent source-numbered oracle: never derive the expected key from the
// implementation or the definition being tested. Every numeric case below
// reaches the real registered scoreAssessment, not a test-only mock scorer.
const SOURCE_KEY = {
  self_direction:[1,11], stimulation:[6,15], hedonism:[10,21], achievement:[4,13],
  power:[2,17], security:[5,14], conformity:[7,16], tradition:[9,20],
  benevolence:[12,18], universalism:[3,8,19],
}
const round = n => {const v=Math.round(n*100)/100;return v===0?0:v}
const name = key => key.slice('values.pvq21.'.length)
const answers = (definition, values) => Object.fromEntries(definition.questions.map((q,i)=>[q.id,values[i]]))
function splitSum(count,sum) {
  const values=Array(count).fill(1);let remaining=sum-count
  for(let i=0;i<count;i++){const add=Math.min(5,remaining);values[i]+=add;remaining-=add}
  assert.equal(remaining,0)
  return values
}
function expectedValues(raw) {
  const recoded=raw.map(value=>7-value),total=recoded.reduce((sum,value)=>sum+value,0)
  return Object.fromEntries(Object.entries(SOURCE_KEY).map(([key,items])=>{
    const sum=items.reduce((acc,index)=>acc+recoded[index-1],0)
    // One rational numerator independently verifies the two-mean subtraction
    // and catches rounding a component mean before centering.
    return [key,round((21*sum-items.length*total)/(21*items.length))]
  }))
}
const allZero = definition => scoreAssessment(definition,answers(definition,Array(21).fill(3)))

test('PVQ21 registers exact paired ESS8 EN/RU editions with published Russian provenance and source-specific ShareAlike rights',()=>{
  assert.deepEqual(definitions.map(d=>d.instrumentLocale),['en','ru'])
  const english=definitions[0]
  for(const d of definitions){
    const {contentHash,...body}=d
    assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(body)).digest('hex'))
    assert.equal(getDefinitionById(d.id),d)
    assert.equal(getAssessmentDefinition('pvq-21','v1',d.instrumentLocale),d)
    assert.equal(d.questions.length,21)
    assert.deepEqual(d.questions.map(q=>q.id),Array.from({length:21},(_,i)=>'pvq21.'+String(i+1).padStart(2,'0')))
    assert.equal(d.responseAnchors.length,6)
    assert.deepEqual(d.answerScale,{min:1,max:6})
    assert.deepEqual(d.optionalContext,[])
    assert.equal(d.scoring.dimensions.length,10)
    assert.equal(d.scoring.overallScore,false)
    for(const [i,q] of d.questions.entries()){
      assert.equal(q.required,true)
      assert.deepEqual(Object.keys(q.originalForms),['H1','H2'])
      assert.equal(q.sourceItem,String.fromCharCode(65+i))
      const expected=d.instrumentLocale==='ru'
        ? `Он: ${q.originalForms.H1}\nОна: ${q.originalForms.H2}`
        : `He/him: ${q.originalForms.H1}\nShe/her: ${q.originalForms.H2}`
      assert.equal(q.text,expected)
    }
    assert.equal(d.source.license,'CC-BY-SA-4.0')
    assert.match(d.source.rightsScope,/source-specific grant|source-specific|specific grant/i)
    assert.match(d.source.rightsConflictTransparency,/noncommercial/)
    assert.match(d.source.rightsConflictTransparency,/CC BY-NC-ND/)
    assert.match(d.source.modifications,/Gender is neither collected nor inferred/)
    assert.match(d.source.validationLimitations,/combined-form adaptation/)
    assert.ok(d.source.sourceFiles.every(source=>/^[a-f0-9]{64}$/.test(source.sha256)))
    assert.equal(NATIVE_COURSE_UNVALIDATED_IDS.includes(d.id),false,
      'Published ESS Russian wording must not be relabelled as an editorial item translation')
    if(d.instrumentLocale==='ru'){
      assert.match(d.source.translationStatus,/published-ESS8-CESSI-2016-Russian/)
      assert.equal(d.source.translationSourceDefinitionId,english.id)
      assert.equal(d.source.translationSourceContentHash,english.contentHash)
      assert.equal(canonicalJSON(d.scoring),canonicalJSON(english.scoring),
        'Source registration requires byte-identical scoring metadata; translated labels belong in presentation rows')
      assert.match(d.source.questionnaireUrl,/ESS8_questionnaires_RU\.pdf$/)
      assert.match(d.source.languageNote,/не проходило отдельной психометрической валидации/)
    }
  }
  assert.deepEqual(definitions[0].responseAnchors,['Very much like me','Like me','Somewhat like me','A little like me','Not like me','Not like me at all'])
  assert.deepEqual(definitions[1].responseAnchors,['Очень похож на меня','В значительной степени похож на меня','Немного похож на меня','Совсем чуть-чуть похож на меня','Не похож на меня','Совсем не похож на меня'])
})

test('real PVQ21 scorer matches the independent rational formula for every selected/rest sum and both instrument languages',()=>{
  let calls=0
  for(const d of definitions){
    for(let response=1;response<=6;response++){
      const result=scoreAssessment(d,answers(d,Array(21).fill(response)));calls++
      assert.ok(result.dimensions.every(dimension=>dimension.value===0))
    }
    for(const [key,items] of Object.entries(SOURCE_KEY)){
      const spec=d.scoring.dimensions.find(row=>row.key==='values.pvq21.'+key)
      assert.deepEqual(spec.items,items.map(i=>'pvq21.'+String(i).padStart(2,'0')))
      const count=items.length,rest=21-count,observed=new Set()
      for(let selected=count;selected<=6*count;selected++)for(let other=rest;other<=6*rest;other++){
        const a=splitSum(count,selected),b=splitSum(rest,other);let ai=0,bi=0
        const recoded=Array.from({length:21},(_,i)=>items.includes(i+1)?a[ai++]:b[bi++])
        const raw=recoded.map(value=>7-value), expected=expectedValues(raw)
        const result=scoreAssessment(d,answers(d,raw));calls++
        assert.equal(result.dimensions.length,10)
        for(const dim of result.dimensions){
          assert.equal(dim.value,expected[name(dim.key)])
          assert.equal(dim.direction,'non-normative')
          assert.equal(dim.dimensionClass,'values')
        }
        observed.add(result.dimensions.find(row=>row.key===spec.key).value)
      }
      const domain=pvq21AttainableValues(d,spec)
      assert.deepEqual(domain,[...observed].sort((a,b)=>a-b))
      assert.equal(domain.length,count===2?363:181)
      assert.equal(domain[0],spec.min);assert.equal(domain.at(-1),spec.max)
      assert.ok(domain.includes(0));assert.equal(domain.includes(0.01),false)
    }
  }
  assert.equal(calls,21932)
})

test('PVQ21 reports accept all 6896 attainable values and describe negative, zero and positive priorities neutrally in EN/RU',()=>{
  let checked=0
  for(const d of definitions){
    const zero=allZero(d)
    for(const base of zero.dimensions){
      for(const value of pvq21AttainableValues(d,base)){
        const dimension={...base,value},result={...zero,dimensions:zero.dimensions.map(row=>row.key===base.key?dimension:row)}
        assert.equal(exactInterpretationDefinition(result,dimension),d)
        for(const locale of ['en','ru']){
          const model=interpretationBandModel(result,dimension,locale)
          assert.equal(model.verified,true)
          assert.equal(model.reliableDirection,true)
          assert.equal(model.basis,'descriptive')
          assert.equal(model.presentationDirection,'neutral')
          assert.equal(model.recommendedReview,false)
          assert.deepEqual(model.bands,[])
          assert.deepEqual(model.answerBands,[])
          assert.equal(model.currentBand,null)
          assert.match(model.summary,locale==='ru'?/7 минус ответ/:/7 minus the response/)
          assert.match(model.summary,locale==='ru'?/относительный приоритет/:/relative priority/)
          assert.match(model.actions[0],locale==='ru'?/Не стремитесь максимизировать/:/Do not aim to maximise/)
          assert.match(model.limitations.join(' '),locale==='ru'?/не означает отсутствия ценности/:/does not mean a value is absent/)
          assert.match(model.limitations.join(' '),locale==='ru'?/из одинаковых ответов/:/uniform answers/)
          assert.doesNotMatch(model.summary,/averages responses about difficulties and coping|среднее ответов о трудностях и способах совладания/)
          assert.doesNotMatch(model.actions[0],/a difficulty and a coping response separately|отдельно отметьте трудность и способ совладания/)
        }
        checked++
      }
    }
  }
  assert.equal(checked,6896)
})

test('PVQ21 rejects missing/interviewer/invalid codes, forged definitions and impossible centered report values',()=>{
  let impossible=0
  for(const d of definitions){
    const good=answers(d,Array(21).fill(3)),zero=scoreAssessment(d,good)
    for(const value of [0,7,8,-1,2.5,'3',NaN,Infinity])
      assert.throws(()=>scoreAssessment(d,{...good,'pvq21.01':value}),{code:'INVALID_ANSWER'})
    for(const value of [null,undefined])
      assert.throws(()=>scoreAssessment(d,{...good,'pvq21.21':value}),{code:'REQUIRED_ANSWER'})
    assert.throws(()=>scoreAssessment(d,{}),{code:'REQUIRED_ANSWER'})
    assert.throws(()=>scoreAssessment(d,{...good,unexpected:3}),{code:'UNKNOWN_FIELD'})
    assert.throws(()=>scoreAssessment({...d,title:'Changed'},good),{code:'INVALID_PROVENANCE'})
    assert.throws(()=>scoreAssessment({...d,contentHash:'sha256:forged'},good),{code:'INVALID_PROVENANCE'})
    const badKey=structuredClone(d);badKey.scoring.dimensions[0].items=['pvq21.02','pvq21.11']
    assert.throws(()=>scorePvq21Ess8(badKey,good),{code:'INVALID_INSTRUMENT'})
    const badCenter=structuredClone(d);badCenter.scoring.dimensions[0].centeringItems=badCenter.scoring.dimensions[0].centeringItems.slice(1)
    assert.throws(()=>scorePvq21Ess8(badCenter,good),{code:'INVALID_INSTRUMENT'})
    const prematureRound=structuredClone(d);prematureRound.scoring.dimensions[0].method='mean'
    assert.throws(()=>scorePvq21Ess8(prematureRound,good),{code:'INVALID_INSTRUMENT'})
    for(const base of zero.dimensions){
      for(const value of [0.01,NaN,Infinity,base.max+0.01,base.min-0.01]){
        const dimension={...base,value},result={...zero,dimensions:zero.dimensions.map(row=>row.key===base.key?dimension:row)}
        assert.equal(isAttainablePvq21Value(d,dimension),false)
        assert.equal(exactInterpretationDefinition(result,dimension),null)
        impossible++
      }
    }
  }
  assert.equal(impossible,100)
})

test('PVQ21 preserves computation evidence without an overall score, duplicate raw-mean dimensions or independent-score assumptions',()=>{
  for(const d of definitions){
    const good=answers(d,Array(21).fill(3)),computed=scorePvq21Ess8(d,good)
    assert.equal(computed.computation.personMean,4)
    assert.equal(computed.computation.recodedTotal,84)
    assert.equal(Object.keys(computed.computation.rawMeans).length,10)
    const raw=Array(21).fill(6);raw[0]=raw[10]=1
    const high=scoreAssessment(d,answers(d,raw)),low=scoreAssessment(d,answers(d,raw.map(v=>7-v)))
    assert.equal(high.dimensions[0].value,4.52)
    assert.equal(low.dimensions[0].value,-4.52)
    assert.ok(high.dimensions.slice(1).every(dim=>dim.value===-0.48))
    assert.ok(low.dimensions.slice(1).every(dim=>dim.value===0.48))
    assert.equal(high.dimensions.some(dim=>/total|overall|raw_mean/.test(dim.key)),false)
    const baseline=allZero(d),changed=scoreAssessment(d,{...good,'pvq21.01':4})
    assert.equal(changed.dimensions.filter((dim,i)=>dim.value!==baseline.dimensions[i].value).length,10)
    assert.equal(changed.dimensions[0].value,-0.45)
    assert.ok(changed.dimensions.slice(1).every(dim=>dim.value===0.05))
  }
})

test('PVQ21 bilingual guides retain ten named descriptive values without moral colours, clinical bands or score goals',()=>{
  assert.equal(NATIVE_PVQ21_ESS8_CATALOG.length,1)
  const catalog=NATIVE_PVQ21_ESS8_CATALOG[0]
  assert.equal(catalog.axis,'baseline')
  assert.deepEqual(catalog.analysisAxes,[])
  assert.equal(catalog.suggestedRepeatDays,null)
  const document=readFileSync(new URL('../docs/assessments/guides/pvq-21.md',import.meta.url),'utf8')
  for(const locale of ['en','ru']){
    const guide=getTestScaleGuide('pvq-21',locale)
    assert.equal(guide.scales.length,10)
    assert.deepEqual(guide.skillAxes,[])
    assert.equal(guide.questions,21)
    for(const scale of guide.scales){
      assert.equal(scale.type,'descriptive')
      assert.equal(scale.direction,'non-normative')
      assert.equal(scale.canChooseSkill,false)
      assert.equal(scale.skill,null)
      assert.deepEqual(scale.bands.rows,[])
      assert.ok(document.includes('`'+scale.key+'`'))
      assert.ok(scale.label.length>4)
      assert.ok(scale.action.length>30)
    }
  }
  assert.match(document,/363/);assert.match(document,/181/)
  assert.match(document,/CC BY-SA 4\.0/)
  assert.match(document,/Ниже нуля/)
  assert.match(document,/There is no overall score/)
})

test('PVQ21 key admission checks the exact centered algorithm and the real account explorer is selectable in EN/RU',()=>{
  const catalog=NATIVE_PVQ21_ESS8_CATALOG[0]
  for(const definition of definitions){
    assert.equal(auditTestKey({catalog,definition}).status,'ready')
    for(const mutate of [
      d=>{d.scoring.dimensions[0].centeringItems.pop()},
      d=>{d.scoring.dimensions[0].items=['pvq21.02','pvq21.11']},
      d=>{d.scoring.dimensions[0].direction='higher-is-better'},
      d=>{d.scoring.dimensions[0].method='mean'},
      d=>{d.scoring.dimensions[9].max=4.52},
      d=>{d.scoring.dimensions[0].reverseItems=[]},
    ]){
      const changed=structuredClone(definition);mutate(changed)
      assert.equal(auditTestKey({catalog,definition:changed}).status,'key_review')
    }
    const entry=buildExplorerEntries({locale:definition.instrumentLocale,audience:'account',localizedAssessmentIds:definitions.map(d=>d.id)}).find(row=>row.key==='pvq-21')
    assert.equal(entry.definition,definition)
    assert.equal(entry.keyAudit.status,'ready')
    assert.equal(entry.selectable,true)
    assert.equal(entry.guestEligible,false)
    assert.equal(entry.starterEligible,false)
    assert.equal(entry.explicitOptIn,true)
  }
})


test('PVQ fractional signed values persist in profile history while impossible decimals are rejected',async()=>{
  const {validateResult,createProfileSnapshot}=await import('../lib/profile/history.js')
  for(const locale of ['en','ru']){
    const definition=getAssessmentDefinition('pvq-21','v1',locale)
    const answers=Object.fromEntries(definition.questions.map((q,i)=>[q.id,[0,10].includes(i)?1:6]))
    const result={...scoreAssessment(definition,answers),id:'a2e65d65-3bcd-4916-9377-0fa050cb8f81',accountId:'49c5a9e9-03a5-490a-9c19-28c962038b11',measurementAt:'2026-12-14T12:00:00.000Z'}
    assert.ok(result.dimensions.some(d=>d.value===4.52))
    assert.ok(result.dimensions.some(d=>d.value<0&&!Number.isInteger(d.value)))
    assert.equal(validateResult(result),result)
    const snapshot=createProfileSnapshot({id:'e905c42d-6eb3-4673-bb6f-146380f6b349',accountId:result.accountId,generatedResult:result,createdAt:result.measurementAt})
    assert.deepEqual(snapshot.dimensions.map(d=>d.value),result.dimensions.map(d=>d.value))
    const changed={...result,dimensions:result.dimensions.map((d,i)=>i===0?{...d,value:0.01}:d)}
    assert.throws(()=>validateResult(changed),{code:'INVALID_RESULT'})
  }
})
