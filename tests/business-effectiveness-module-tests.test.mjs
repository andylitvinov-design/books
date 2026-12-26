import test from 'node:test'
import assert from 'node:assert/strict'
import {BE_REFLECTION_PINS as pins} from '../data/assessments/business-effectiveness-reflection-pins-v2.mjs'
import {practiceTests,modulePracticeTests,reflectionHref,businessCourseReflection,organizationHseFactors} from '../lib/app/business-effectiveness-module-tests.mjs'
import {discoveryCourseOutline} from '../lib/app/discovery-course-registry.mjs'
import {METRICS,MODULES,ORG} from '../lib/app/professional-discovery.mjs'
import {getAssessmentDefinition,getDefinitionById} from '../lib/assessments/definitions.js'
import {monitoringCatalogItem} from '../data/assessments/catalog.js'
test('all 48 linked original editions resolve through the existing exact-locale canonical guest runner',()=>{
 assert.equal(pins.length,48);assert.equal(new Set(pins.map(x=>x.key)).size,24)
 assert.equal(new Set(pins.map(x=>x.key+'|'+x.locale)).size,48)
 for(const row of pins){
  const d=getDefinitionById(row.definitionId),catalog=monitoringCatalogItem(row.key)
  assert.equal(d.key,row.key);assert.equal(d.instrumentLocale,row.locale)
  assert.equal(d.contentHash,row.contentHash);assert.equal(d.translationVersion,row.edition)
  assert.equal(d.scoringVersion,row.scoringVersion);assert.equal(d.questions.length,row.items)
  assert.ok(row.interpretationVersions.length>0)
  assert.equal(catalog.startable,true);assert.equal(catalog.rightsStatus,'cleared')
  assert.notEqual(catalog.guestEligible,false);assert.equal(catalog.instrumentLocale,'dynamic')
  assert.equal(getAssessmentDefinition(catalog.key,catalog.version,row.locale).id,row.definitionId)
  assert.equal(reflectionHref(row.key,row.locale),'/'+row.locale+'/client?startTests='+row.key)
  assert.equal(reflectionHref(row.key,'es'),null)
  assert.ok(row.metricIds.every(id=>METRICS.some(m=>m.id===id)))
 }
})
test('all sixteen metrics and four independent modules have relevant optional tests in EN and RU',()=>{
 for(const locale of ['en','ru']){
  for(const metric of METRICS){const list=practiceTests([metric.id],locale);assert.ok(list.some(t=>t.kind==='original'&&t.href));assert.ok(list.every(t=>t.relatedMetrics.includes(metric.id)&&(t.href.startsWith('/'+locale+'/client?startTests=')||(locale==='ru'&&t.mode==='account_personal_test'&&t.href==='/ru/app/tests?beCbi='+t.key&&['cbi-work','cbi-client'].includes(t.key)))))}
  const seen=new Set()
  for(const m of MODULES){const list=modulePracticeTests(m.id,locale);assert.ok(list.length>=3);assert.equal(new Set(list.map(t=>t.key)).size,list.length);for(const x of list)if(x.kind==='original')seen.add(x.key)}
  assert.equal(seen.size,24)
  assert.equal(practiceTests(['be.safety'],locale).some(t=>t.key==='hse-indicator-tool-35'),false)
 }
 assert.deepEqual(practiceTests(METRICS.map(x=>x.id),'es'),[])
 assert.ok(practiceTests(['be.recovery'],'es',{includeHeld:true}).every(t=>!t.href))
 assert.deepEqual(modulePracticeTests('unknown','ru'),[])
 assert.deepEqual(practiceTests(['org.safety'],'ru'),[])
})
test('CBI is exact-language and held methods cannot become active links',()=>{
 const en=modulePracticeTests('m1','en',{includeHeld:true}),ru=modulePracticeTests('m1','ru',{includeHeld:true})
 assert.ok(en.find(x=>x.key==='cbi-work')?.href)
 assert.equal(ru.find(x=>x.key==='cbi-work')?.href,'/ru/app/tests?beCbi=cbi-work')
 assert.equal(ru.find(x=>x.key==='cbi-client')?.href,'/ru/app/tests?beCbi=cbi-client')
 assert.equal(ru.find(x=>x.key==='cbi-personal')?.href,null)
 for(const l of ['en','ru','es'])for(const x of practiceTests(METRICS.map(m=>m.id),l,{includeHeld:true})){
  if(['recovery-experience-questionnaire-16','iwpq-18','uwes-9','mwms-19'].includes(x.key))assert.equal(x.href,null)
 }
})
test('organizational context only: HSE reference factors are not substituted for individual answers',()=>{
 for(const locale of ['en','ru','es']){
  assert.equal(organizationHseFactors('org.load',locale)[0].key,'demands')
  assert.equal(organizationHseFactors('org.support',locale).length,2)
  assert.deepEqual(organizationHseFactors('org.growth',locale),[])
  assert.deepEqual(organizationHseFactors('org.fairness',locale),[])
  assert.deepEqual(organizationHseFactors('be.energy',locale),[])
  for(const org of ORG)assert.ok(organizationHseFactors(org.id,locale).every(f=>f.itemIds.length>0&&!f.href))
 }
})

test('V1 lessons reference separate exact-language reflections for all eight potentially unavailable assessments',()=>{
 const expected=new Map([
  ['cbi-work','hh-sustainable-pace'],['cbi-client','hh-work-boundaries'],
  ['uwes-9','hh-meaning-compass'],['mwms','hh-motivation-spark'],
  ['erq','hh-emotion-clarity'],['edmondson-team-psychological-safety','hh-speaking-up'],
  ['copsoq-iii','hh-workload-weather'],['riasec-interest-profile','hh-values-direction']
 ])
 for(const locale of ['ru','en','es']){
  const outline=discoveryCourseOutline('business-efficiency',locale)
  assert.equal(outline.totals.tests,32)
  const activities=outline.modules.flatMap(m=>m.lessons.flatMap(l=>l.activities))
  const linked=activities.filter(a=>a.reflection)
  assert.equal(linked.length,locale==='es'?0:expected.size)
  for(const a of linked){
   const key=expected.get(a.key)
   const pin=pins.find(p=>p.key===key&&p.locale===locale)
   assert.equal(a.kind,'assessment')
   assert.deepEqual(a.reflection,{title:pin.title,href:reflectionHref(key,locale)})
   assert.equal(a.held,['uwes-9','mwms','edmondson-team-psychological-safety','copsoq-iii','riasec-interest-profile'].includes(a.key))
  }
 }
 assert.equal(businessCourseReflection('nonexistent','ru'),null)
})
