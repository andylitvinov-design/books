import {K10_NSW_DEFINITIONS} from '../data/assessments/k10-nsw-four-weeks-v1.mjs'
import {NATIVE_COURSE_COMPLETION_DEFINITIONS} from '../data/assessments/native-course-completion-v1.mjs'
import {BRS_NATIVE_DEFINITIONS} from '../data/assessments/brs-native-v1.mjs'
import {SELF_DISCOVERY_RU_COMPLETION_DEFINITIONS} from '../data/assessments/self-discovery-ru-completion-v1.mjs'
import {CATALOG_RU_IDS} from '../data/assessments/catalog-ru-20261210.mjs'
import {V16_RU_CANONICAL_IDS} from '../data/assessments/v16-russian-canonical-definitions.mjs'
import {V14_LOCALIZED_IDS} from '../data/assessments/v14-localized-pins.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { ASSESSMENT_DEFINITIONS, getAssessmentDefinition } from '../lib/assessments/definitions.js'
import { MONITORING_CATALOG } from '../data/assessments/catalog.js'
import { scoreAssessment } from '../lib/assessments/scoring.js'
import { buildAssessmentResultReport } from '../lib/assessments/result-report.js'
import { interpretationForDimension } from '../lib/assessments/interpretation-registry.js'
import { syntheticTraumaContext } from './helpers/trauma-context-fixtures.mjs'

const enabled = new Set(MONITORING_CATALOG.filter(item => item.startable).map(item => item.key + ':' + item.version))
const runnable = ASSESSMENT_DEFINITIONS.filter(def => enabled.has(def.key + ':' + def.version))
const answersFor = (definition, profile) => Object.fromEntries(definition.questions.map((question, index) => {
  const edge = profile === 'mixed' ? (index % 2 ? 'max' : 'min') : profile
  return [question.id, question[edge] ?? definition.answerScale[edge]]
}))
const score = (definition, profile = 'min') => scoreAssessment(definition, answersFor(definition, profile), syntheticTraumaContext(definition))
const numericOnly = value => /^.*: [\d.]+ \([\d.]+–[\d.]+\)\.$/.test(value)

test('all runnable compact reports provide semantic summaries rather than numeric-only introductions', () => {
  let checked = 0
  for (const definition of runnable) for (const profile of ['min', 'max', 'mixed']) {
    const result = score(definition, profile)
    for (const locale of ['en', 'ru']) {
      const report = buildAssessmentResultReport(result, locale)
      if (report.reportKind === 'bach' || definition.administration) continue
      for (const section of report.sections) {
        assert.equal(typeof section.summary, 'string', definition.id + '/' + section.key)
        assert.ok(section.summary.length > 40)
        assert.equal(numericOnly(section.summary), false, 'A repeated score is not an explanation')
        assert.ok(section.steps.length >= 2, 'Existing practical steps remain available')
        assert.ok(section.meaning.length >= section.summary.length, 'Detailed explanation is retained')
        if (definition.key.startsWith('hh-')) assert.ok(section.limitations.some(note => locale === 'ru'
          ? /авторский опросник Holistic House/.test(note) && /валидированной клинической/.test(note)
          : /original Holistic House/.test(note) && /validated clinical/.test(note)))
        checked++
      }
    }
  }
  // Four new one-scale IPIP forms and a four-scale ONS form extend the old
  // 2574 source/language/response-case checks; the six NEО facets add 36 further checks.
  // Preserve the old source baseline and explicitly count each appended edition.
  const releaseLocalized = [...BRS_NATIVE_DEFINITIONS.filter(def=>def.instrumentLocale!=='en'),...SELF_DISCOVERY_RU_COMPLETION_DEFINITIONS]
  const releaseLocalizedIds = new Set(releaseLocalized.map(def=>def.id))
  const localized = runnable.filter(def => V14_LOCALIZED_IDS.includes(def.id) && !releaseLocalizedIds.has(def.id))
  const releaseLocalizedInReports = runnable.filter(def=>V14_LOCALIZED_IDS.includes(def.id)&&releaseLocalizedIds.has(def.id))
  const dimensions = def=>def.scoring?.dimensions?.length ?? def.factors?.length ?? def.questions.length
  assert.deepEqual(Object.fromEntries(releaseLocalizedInReports.map(def=>[def.key+':'+def.instrumentLocale,dimensions(def)])),{
    'brs:ru':1,'brs:es':1,'k6:ru':1,'mspss:ru':4,'scs-sf:ru':1,'brief-maia-2:ru':8,
  })
  const newSource = [...BRS_NATIVE_DEFINITIONS.filter(def=>def.instrumentLocale==='en'),...NATIVE_COURSE_COMPLETION_DEFINITIONS]
  const newSourceIds = new Set(newSource.map(def=>def.id))
  const newSourceInReports = runnable.filter(def=>newSourceIds.has(def.id))
  assert.equal(newSourceInReports.length,19)
  assert.deepEqual(Object.fromEntries(newSourceInReports.map(def=>[def.key,dimensions(def)])),{
    brs:1,'bscs-13':1,'csi-4':1,'ders-16':6,'flourishing-scale':1,'psy-flex-6':1,'pvq-21':10,swls:1,'three-item-loneliness':1,'vq-10':2,
  })
  const nswIds=new Set(K10_NSW_DEFINITIONS.map(def=>def.id))
  const nswInReports=runnable.filter(def=>nswIds.has(def.id))
  assert.deepEqual(nswInReports.map(def=>[def.instrumentLocale,dimensions(def)]).sort(),[['en',1],['ru',1]])
  const tipiRu=runnable.filter(d=>d.key==='tipi-10'&&d.instrumentLocale==='ru')
  assert.deepEqual(tipiRu.map(d=>[d.id,dimensions(d)]),[['78154a2c-4192-48d0-867e-02255baef3b6',5]])
  const addedDimensions = [...releaseLocalizedInReports,...newSourceInReports,...nswInReports,...tipiRu].reduce((sum,def)=>sum+dimensions(def),0)
  assert.equal(localized.length, 50)
  const localizedDimensions = localized.reduce((sum, def) => sum + (def.scoring?.dimensions?.length ?? def.factors?.length ?? def.questions.length), 0)
  assert.equal(localizedDimensions, 72)
  const v16=runnable.filter(def=>V16_RU_CANONICAL_IDS.includes(def.id))
  assert.equal(v16.length,21)
  // RU ERQ has two dimensions, both held pending commercial/translation rights.
  // Check the exact remaining per-instrument dimensions, not just a smaller aggregate.
  const expectedV16Dimensions = {
    'brcs': 1,
    'cbi-personal': 1,
    'cdc-healthy-days-symptoms': 5,
    'cdc-hrqol-4': 6,
    'gse-10': 1,
    'ipip-aspect-assertiveness-10': 1,
    'ipip-aspect-openness-10': 1,
    'ipip-aspect-withdrawal-10': 1,
    'ipip-emotion-decision-making-9': 1,
    'ipip-locus-of-control-powerful-others-10': 1,
    'ipip-negative-expressivity-10': 1,
    'ipip-positive-expressivity-9': 1,
    'ipip-via-r-bravery-4': 1,
    'ipip-via-r-capacity-for-love-4': 1,
    'ipip-via-r-fairness-4': 1,
    'ipip-via-r-forgiveness-4': 1,
    'ipip-via-r-honesty-4': 1,
    'ipip-via-r-perspective-4': 1,
    'ipip-via-r-self-regulation-4': 1,
    'ipip-via-r-social-intelligence-4': 1,
    'phq-15': 1,
  }
  assert.deepEqual(Object.fromEntries(v16.map(def=>[def.key,def.scoring?.dimensions?.length??def.factors?.length??def.questions.length])),expectedV16Dimensions)
  assert.ok(!v16.some(def=>def.key==='erq'))
  const v16Dimensions=v16.reduce((sum,def)=>sum+(def.scoring?.dimensions?.length??def.factors?.length??def.questions.length),0)
  assert.equal(v16Dimensions,30)
  const catalogRu=runnable.filter(def=>CATALOG_RU_IDS.includes(def.id))
  const catalogRuDimensions=catalogRu.reduce((sum,def)=>sum+def.scoring.dimensions.length,0)
  assert.equal(catalogRu.length,26)
  assert.equal(catalogRuDimensions,55)
  assert.equal(checked - (addedDimensions+localizedDimensions+v16Dimensions+catalogRuDimensions) * 2 * 3, 2574 + (4 + 4 + 8 + 8 + 6 + 2 + 1) * 2 * 3)
  assert.equal(checked - addedDimensions * 6, 3180+(3+30+55+1)*6)
})

test('semantic descriptions preserve independent construct detail for decimal means', () => {
  const erq = getAssessmentDefinition('erq', 'v1', 'en')
  const answers = answersFor(erq, 'min')
  answers[erq.scoring.dimensions[0].items[0]] = 2
  const result = scoreAssessment(erq, answers)
  const report = buildAssessmentResultReport(result, 'en')
  assert.equal(result.dimensions[0].value, 1.17)
  assert.match(report.sections[0].summary, /change how a situation is understood/)
  assert.match(report.sections[1].summary, /hold back outward emotional expression/)
  assert.notEqual(report.sections[0].summary, report.sections[1].summary)
  assert.ok(report.sections[0].meaning.includes('1.17'))
  assert.match(report.sections[0].summary, /depends on context/)
})

test('equal PHQ-4 aggregate scores retain distinct mood and anxiety observations and next steps', () => {
  const definition = getAssessmentDefinition('phq-4', 'v1', 'en')
  const reports = ['symptoms.phq4.anxiety', 'symptoms.phq4.depression'].map(key => {
    const answers = answersFor(definition, 'min')
    for (const id of definition.scoring.dimensions.find(spec => spec.key === key).items) answers[id] = 3
    return buildAssessmentResultReport(scoreAssessment(definition, answers), 'en')
  })
  for (const report of reports) assert.equal(report.sections.find(section => section.key === 'symptoms.phq4.total').value, 6)
  for (const [index, key] of ['symptoms.phq4.anxiety', 'symptoms.phq4.depression'].entries()) {
    const section = reports[index].sections.find(item => item.key === key)
    const alternate = reports[1 - index].sections.find(item => item.key === key)
    assert.equal(section.value, 6)
    assert.equal(alternate.value, 0)
    assert.notEqual(section.summary, alternate.summary)
    assert.notDeepEqual(section.steps, alternate.steps)
    assert.match(section.summary, /do not diagnose/)
  }
})

test('split authorial difficulty and coping remain separate, optional reflections without severity bands', () => {
  for (const key of ['hh-money-pressure', 'hh-overthinking-loop', 'hh-screen-saturation']) {
    const definition = getAssessmentDefinition(key, 'v2', 'en')
    const answers = answersFor(definition, 'min')
    for (const id of definition.scoring.dimensions[0].items) answers[id] = 4
    for (const locale of ['en', 'ru']) {
      const report = buildAssessmentResultReport(scoreAssessment(definition, answers), locale)
      assert.equal(report.sections.length, 2)
      assert.deepEqual(report.sections.map(section => section.value), [4, 0])
      assert.ok(report.sections.every(section => section.bandBasis === 'descriptive' && !section.recommendedReview))
      assert.notEqual(report.sections[0].summary, report.sections[1].summary)
      assert.notEqual(report.sections[0].steps[1], report.sections[1].steps[1])
    }
  }
})

test('ASRS summary differentiates the 3/4 boundary without a diagnosis, severity or false reassurance', () => {
  const definition = getAssessmentDefinition('asrs-6', 'v1', 'en')
  for (const value of [3, 4]) {
    const answers = Object.fromEntries(definition.questions.map((question, index) => [question.id,
      index < value ? definition.scoring.positiveMinimumResponse[index] : 0]))
    const report = buildAssessmentResultReport(scoreAssessment(definition, answers), 'en')
    const summary = report.sections[0].summary
    assert.match(summary, value === 3 ? /below.*does not rule out ADHD/ : /at or above.*may be consistent/)
    assert.match(summary, /not a diagnosis or severity rating/)
    assert.match(summary, /regardless of the score/)
  }
})

test('rejected source identity never acquires a valid semantic explanation or authorial status', () => {
  for (const key of ['hh-money-pressure', 'gad-7', 'ipip-big-five-50']) {
    const definition = runnable.find(item => item.key === key)
    const result = score(definition, 'max')
    const rejected = { ...result, contentHash: 'not-the-registered-source' }
    for (const locale of ['en', 'ru']) for (const dimension of result.dimensions) {
      const classification = interpretationForDimension(rejected, dimension, locale)
      assert.equal(classification.basis, 'unavailable')
      assert.equal(classification.summary, classification.meaning)
      assert.equal(classification.source, null)
      assert.deepEqual(classification.actions, [])
      assert.doesNotMatch(classification.summary, /highest|lowest|выше|ниже|may be consistent/)
      assert.equal(classification.limitations.length, 1)
    }
  }
})
