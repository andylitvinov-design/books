import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {BUSINESS_EFFICIENCY_CATALOG} from '../data/discovery/business-efficiency-v1.mjs'
import {instrumentCatalog,employeeTestHref,russianCbiAccountPin,exactRussianCbiAccountEntry,isExactRussianCbiRun} from '../lib/app/business-effectiveness-instruments.mjs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const keys=['cbi-work','cbi-client']
test('two exact account pins match already merged RU course metadata; personal stays course-only',()=>{
 for(const key of keys){
  const row=russianCbiAccountPin(key,'ru')
  const pin=BUSINESS_EFFICIENCY_CATALOG.methods.find(m=>m.key===key).pins.find(p=>p.locale==='ru')
  assert.deepEqual([row.definitionId,row.contentHash,row.version,row.items,row.edition],[pin.id,pin.contentHash,pin.version,pin.questionCount,pin.translationVersion])
  assert.equal(employeeTestHref(key,'ru'),'/ru/app/tests?beCbi='+key)
  assert.equal(employeeTestHref(key,'en'),'/en/client?startTests='+key)
  assert.equal(employeeTestHref(key,'es'),null)
 }
 const personal=instrumentCatalog('ru','employee').find(row=>row.key==='cbi-personal')
 assert.equal(personal.accountRestriction,'course_only')
 assert.equal(personal.mode,'review_hold')
 assert.equal(employeeTestHref('cbi-personal','ru'),null)
 assert.equal(russianCbiAccountPin('cbi-personal','ru'),null)
 assert.equal(employeeTestHref('uwes-9','ru'),null)
})
function sample(key){
 const p=russianCbiAccountPin(key,'ru')
 return {key,selectable:true,catalog:{access:'account',rightsStatus:'cleared'},definition:{id:p.definitionId,key,version:p.version,instrumentLocale:'ru',contentHash:p.contentHash,questions:Array(p.items).fill({})}}
}
test('account selection fails closed on missing registration, fallback, incorrect hash or version, permission, count',()=>{
 for(const key of keys){
  const e=sample(key),id=e.definition.id
  assert.equal(exactRussianCbiAccountEntry(key,'ru',[e],[id]),e)
  for(const x of [{...e,selectable:false},{...e,catalog:{access:'guest',rightsStatus:'cleared'}},{...e,catalog:{access:'account',rightsStatus:'review'}},...Object.entries({id:'wrong',key:'other',version:'v2',instrumentLocale:'en',contentHash:'wrong',questions:[]}).map(([k,v])=>({...e,definition:{...e.definition,[k]:v}}))]){
   assert.equal(exactRussianCbiAccountEntry(key,'ru',[x],[id]),null)
  }
  assert.equal(exactRussianCbiAccountEntry(key,'ru',[e],[]),null)
  assert.equal(exactRussianCbiAccountEntry(key,'en',[e],[id]),null)
 }
})
test('only the exact owned active run may navigate, and existing server performs publication check',()=>{
 const e=sample('cbi-work'),d=e.definition
 const r={id:'synthetic',accountId:'owner',definitionId:d.id,definitionKey:d.key,definitionVersion:d.version,instrumentLocale:'ru',contentHash:d.contentHash,status:'draft'}
 assert.equal(isExactRussianCbiRun(r,e,'owner'),true)
 for(const [key,val] of Object.entries({accountId:'other',definitionId:'wrong',definitionKey:'other',definitionVersion:'v2',instrumentLocale:'en',contentHash:'wrong',status:'submitted'}))assert.equal(isExactRussianCbiRun({...r,[key]:val},e,'owner'),false)
 const ui=read('components/app/account-test-battery.jsx')
 const workspace=read('components/app/app-workspace.jsx')
 assert.match(workspace,/searchParams.has\('beCbi'\)/)
 assert.match(workspace,/<BusinessCbiAccountEntry key=/)
 assert.match(ui,/export function AccountTestBattery\(\{ data, locale,/)
 assert.match(ui,/onClick=\{start\}/)
 assert.match(ui,/isExactRussianCbiRun\(run,entry,accountId\)/)
 assert.match(ui,/operation.current \|\|= crypto.randomUUID\(\)/)
 const repo=read('lib/app/repository.js')
 assert.match(repo,/requiresPublished = CBI_WORK_CLIENT_RU_DEFINITIONS.some\(edition=>edition.id===id\)/)
 assert.match(repo,/requiresPublished && row.status !== 'published'/)
 assert.match(repo,/V16_RU_CANONICAL_IDS.includes\(definition.id\) && !v16CourseLaunch && !v14Pin/)
})
test('canonical account registration requires published exact definitions and result provenance is unchanged',async()=>{
 const {registeredAccountLocalizedIds}=await import('../lib/app/personality-v14-registration.mjs')
 const {getDefinitionById,provenance}=await import('../lib/assessments/definitions.js')
 for(const key of keys){
  const p=russianCbiAccountPin(key,'ru'),d=getDefinitionById(p.definitionId)
  const row={id:d.id,content_hash:d.contentHash,status:'published',definition:d}
  assert.deepEqual(registeredAccountLocalizedIds([row]),[d.id])
  assert.deepEqual(registeredAccountLocalizedIds([{...row,status:'draft'}]),[])
  assert.deepEqual(registeredAccountLocalizedIds([{...row,content_hash:'sha256:wrong'}]),[])
  assert.deepEqual(registeredAccountLocalizedIds([{...row,definition:{...d,translationVersion:'wrong'}}]),[])
  assert.deepEqual([provenance(d).definitionId,provenance(d).instrumentLocale,provenance(d).contentHash],[p.definitionId,'ru',p.contentHash])
 }
})
