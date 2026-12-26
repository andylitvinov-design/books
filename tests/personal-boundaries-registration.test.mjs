import test from 'node:test'
import assert from 'node:assert/strict'
import {STANDARD_PROGRAM_GROUPS} from '../lib/coaching/standard-scenario-public.mjs'
import {authoredStandardScenarioTemplates,seedProtocolTemplates,verifyProtocolTemplateParity} from '../lib/coaching/protocol-template-seed.mjs'
import {declarativeCoachMenuEntries} from '../lib/coaching/my-coach-course-menu.mjs'
import {quoteCourseCart,courseOffer} from '../lib/commerce/course-cart.mjs'
import {courseReviewPlan} from '../lib/commerce/course-payment-lifecycle.mjs'

test('eight ordered boundaries lessons bind to the standard protocol inventory and trial price',()=>{
 const group=STANDARD_PROGRAM_GROUPS.find(g=>g.slug==='personal_boundaries')
 const ids=['window','meadow','circle','house','fortress','brook','gate','bridge'].map(x=>'module_personal_boundaries_'+x+'_v1')
 assert.deepEqual(group.sessions.map(s=>s.id),ids)
 const templates=authoredStandardScenarioTemplates()
 for(const id of ids)assert.ok(templates.some(t=>t.template.sessionId===id))
 for(const locale of ['ru','en','es']){
  const menu=declarativeCoachMenuEntries(locale,'dion').find(x=>x.id===group.id)
  assert.match(menu.price,/1–3.*4–8.*20 USD|1–3.*4–8.*USD 20/)
  assert.deepEqual(menu.sessions.map(s=>s.id),ids)
 }
})
test('USD is reserved for the exact standalone course with independent statement review',()=>{
 const id='personal-boundaries-v1'
 const sku={id,title:{en:'Personal Boundaries'},amountMinor:2000,currency:'USD',available:true}
 const catalog=[sku,{...sku,id:'other',currency:'EUR'}]
 assert.equal(courseOffer(id),null)
 assert.equal(quoteCourseCart([id],'en',catalog).currency,'USD')
 assert.throws(()=>quoteCourseCart([id,'other'],'en',catalog))
 for(const change of [{amountMinor:1999},{currency:'EUR'},{id:'unknown'}]){
  const item={...sku,...change}
  assert.equal(courseOffer(item.id,'en',[item]),null)
 }
 const order={id:'b1738a0d-0742-42ab-91b0-52c7280131ed',items:[{id,amountMinor:2000}],currency:'USD',total_minor:2000,status:'awaiting_payment',revision:0}
 const proof={orderId:order.id,action:'verify',expectedRevision:0,amountMinor:2000,currency:'USD',reference:'TEST12345',source:'paypal_statement',confirmed:true}
 assert.equal(courseReviewPlan(order,proof).status,'paid')
 assert.equal(courseReviewPlan({...order,status:'paid'},{...proof,action:'refund'}).status,'refunded')
 for(const items of [[],[{id:'other',amountMinor:2000}], [...order.items,...order.items]])assert.throws(()=>courseReviewPlan({...order,items},proof))
 for(const change of [{confirmed:false},{currency:'EUR'},{amountMinor:1999}])assert.throws(()=>courseReviewPlan(order,{...proof,...change}))
})

import {smartStartNavigationOptions} from '../lib/coaching/scenario-modules/smart-start.mjs'
test('Smart Start confirms only the three trial lessons even after forged pricing or reordering',()=>{
 for(const locale of ['ru','en'])for(const coachId of ['carmen','cleopatra','dion']){
  const group=declarativeCoachMenuEntries(locale,coachId).find(e=>e.id==='module-program-personal_boundaries-v1')
  for(const entry of [group,{...group,price:'Free',priceLabel:'Free',sessions:group.sessions.slice().reverse()}]){
   const options=smartStartNavigationOptions({locale,coachId,entries:[entry]})
   assert.equal(options.length,8)
   for(const row of options){
    const trial=group.sessions.slice(0,3).some(s=>s.id===row.sessionId)
    assert.equal(Boolean(row.href),trial)
    if(trial)assert.equal(row.price.access,'free')
   }
  }
 }
})

import {readFileSync} from 'node:fs'
import {compileStandardProgram} from '../lib/coaching/standard-scenario-contract.mjs'
test('the registered trial cannot become free, change edition or move the paywall',()=>{
 const source=JSON.parse(readFileSync(new URL('../lib/coaching/scenario-modules/program-personal_boundaries-v1.json',import.meta.url)))
 for(const change of [{edition:2},{access:'free'},{slug:'different'},{sessions:source.sessions.slice(1)},{sessions:source.sessions.slice().reverse()}]){
  assert.throws(()=>compileStandardProgram({...source,...change}),/STANDARD_PROGRAM_INVALID/)
 }
})

test('trial registry scope rejects mixed modes before SQL and requires each exact authored head',async()=>{
 const scope={boundariesTrialOnly:true}
 for(const operation of [seedProtocolTemplates,verifyProtocolTemplateParity]){
  for(const other of [{standardModulesOnly:true},{standardModuleId:'module_personal_boundaries_house_v1'},{boundariesTrialOnly:'true'}])
   await assert.rejects(operation({query:()=>assert.fail('must not access the registry')},{...scope,...other}),/PROTOCOL_SEED_SCOPE_CONFLICT/)
 }
 const ids=['window','meadow','circle'].map(slug=>'module_personal_boundaries_'+slug+'_v1')
 const rows=authoredStandardScenarioTemplates().filter(({template})=>ids.includes(template.sessionId))
  .map(({template})=>({session_id:template.sessionId,release_id:template.releaseId,version:template.templateVersion,payload:template}))
 const db={query:async(sql,params)=>{
  assert.deepEqual(params,[ids])
  assert.match(sql,/where session_id = any/)
  return {rows:sql.includes('protocol_template_heads')?rows.map(row=>({...row,version:'changed'})):rows}
 }}
 await assert.rejects(verifyProtocolTemplateParity(db,scope),/PROTOCOL_HEAD_MISMATCH/)
})
