import test from 'node:test'
import assert from 'node:assert/strict'
import {BUSINESS_EFFECTIVENESS_REGISTRY_V2 as registry} from '../data/assessments/business-effectiveness-registry-v2.mjs'
import {instrumentCatalog,employeeTestHref,russianCbiAccountCatalogHref,russianCbiAccountPin,exactRussianCbiAccountEntry,hseSource,reviewedHseGroup} from '../lib/app/business-effectiveness-instruments.mjs'
import {METRICS,MODULES,CHECKINS,ORG} from '../lib/app/professional-discovery.mjs'
import {getDefinitionById} from '../lib/assessments/definitions.js'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
test('database-derived registry selects 15 exact instruments per language with no private held items',()=>{
 assert.equal(registry.length,45);assert.equal(new Set(registry.map(x=>x.key+'|'+x.locale)).size,45)
 for(const locale of ['en','ru','es']){
  const all=[...instrumentCatalog(locale,'employee'),...instrumentCatalog(locale,'organization')]
  assert.equal(all.length,15);assert.ok(all.every(x=>x.locale===locale))
  assert.equal(all.filter(x=>x.mode==='course').length,6)
  assert.equal(all.filter(x=>x.mode==='official_group_source').length,1)
  assert.ok(all.filter(x=>x.mode==='review_hold').every(x=>!x.questions&&!x.definitionId))
  for(const row of all.filter(x=>x.mode==='course')){
   const selectedModule=MODULES.find(m=>row.key==='hh-work-effectiveness-'+m.id)
   const expected=selectedModule?selectedModule.metricIds.map(id=>{const m=METRICS.find(x=>x.id===id);return {id,text:m.question[locale],direction:m.direction,weight:1}}):
    row.key==='hh-work-checkin-4'?CHECKINS.map(m=>({id:'checkin.'+m.id,text:m.title[locale],direction:m.direction,weight:1})):
    ORG.map(m=>({id:m.id,text:m.question[locale],direction:null,weight:1}))
   assert.deepEqual(row.questions,expected)
  }
 }
 assert.deepEqual(instrumentCatalog('de','employee'),[])
})
test('CBI preserves exact published English IDs and canonical guest launch eligibility',()=>{
 const entries=buildExplorerEntries({locale:'en',audience:'guest'})
 for(const row of instrumentCatalog('en','employee').filter(x=>x.mode==='existing_personal_test')){
  const d=getDefinitionById(row.definitionId)
  assert.equal(d.key,row.key);assert.equal(d.instrumentLocale,'en');assert.equal(d.contentHash,row.contentHash);assert.equal(d.questions.length,row.items)
  const item=entries.find(e=>e.key===row.key)
  assert.equal(item.selectable,true);assert.equal(item.guestEligible,true);assert.equal(item.definition.id,row.definitionId)
  assert.equal(employeeTestHref(row.key,'en'),'/en/client?startTests='+row.key)
  assert.equal(employeeTestHref(row.key,'es'),null)
 }
 assert.equal(employeeTestHref('uwes-9','en'),null)
})
test('HSE official item mapping and response-key identity in all locales, no personal launch',()=>{
 const sizes={demands:8,control:6,manager_support:5,peer_support:4,relationships:4,role:5,change:3}
 for(const locale of ['ru','en','es']){
  const h=hseSource(locale)
  assert.equal(h.items,35);assert.equal(h.reverseItems.length,12);assert.equal(h.dimensions.length,7)
  assert.equal(new Set(h.dimensions.flatMap(d=>d.itemIds)).size,35)
  for(const d of h.dimensions)assert.equal(d.itemIds.length,sizes[d.key])
  assert.equal(employeeTestHref(h.key,locale),null)
 }
 assert.equal(hseSource('de'),null)
})
test('HSE display rejects small/identifiable/extreme/unconfirmed aggregates and invalid values',()=>{
 for(const bad of ['',null,undefined,false,'NaN','1e0','6','0','1.001','4.999'])assert.equal(reviewedHseGroup(bad,20,true),null)
 assert.equal(reviewedHseGroup('2.56','10',true),2.6)
 assert.equal(reviewedHseGroup(3,9,true),null)
 assert.equal(reviewedHseGroup(3,100,false),null)
 assert.equal(reviewedHseGroup(3,'20.5',true),null)
 assert.equal(reviewedHseGroup(3,100,true),3)
})

test('Russian CBI uses only published exact account editions, never an English or guest fallback',()=>{
 for(const key of ['cbi-work','cbi-client']){
  const row=russianCbiAccountPin(key,'ru'),url=russianCbiAccountCatalogHref(key,'ru')
  assert.equal(url,'/ru/app/tests?beCbi='+key)
  assert.doesNotMatch(url,/\/client\?|startTests=/)
  assert.equal(employeeTestHref(key,'ru'),url)
  const d=getDefinitionById(row.definitionId)
  assert.equal(d.instrumentLocale,'ru');assert.equal(d.contentHash,row.contentHash);assert.equal(d.translationVersion,row.edition);assert.equal(d.questions.length,row.items)
  const account=buildExplorerEntries({locale:'ru',audience:'account',localizedAssessmentIds:[d.id]})
  assert.equal(exactRussianCbiAccountEntry(key,'ru',account,[d.id])?.definition.id,d.id)
  const unregistered=buildExplorerEntries({locale:'ru',audience:'account',localizedAssessmentIds:[]})
  assert.equal(exactRussianCbiAccountEntry(key,'ru',unregistered,[]),null)
  const guest=buildExplorerEntries({locale:'ru',audience:'guest',localizedAssessmentIds:[d.id]})
  assert.equal(exactRussianCbiAccountEntry(key,'ru',guest,[d.id]),null)
  assert.equal(russianCbiAccountCatalogHref(key,'en'),null)
  assert.equal(russianCbiAccountCatalogHref(key,'es'),null)
 }
 assert.equal(russianCbiAccountCatalogHref('cbi-personal','ru'),null)
 assert.equal(employeeTestHref('cbi-personal','ru'),null)
 assert.equal(instrumentCatalog('ru','employee').find(row=>row.key==='cbi-personal').accountRestriction,'course_only')
 assert.equal(russianCbiAccountCatalogHref('hse-indicator-tool-35','ru'),null)
 assert.equal(russianCbiAccountCatalogHref('cbi-client&start=1','ru'),null)
})
