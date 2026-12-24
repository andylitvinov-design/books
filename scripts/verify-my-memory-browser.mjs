// Synthetic isolated App R1 browser acceptance. No production services or provider calls.
// Requires the existing app-db-setup + synthetic OAuth double/loopback bridge,
// an already running isolated development app, and candidate migrations in checkout.
import {chromium,webkit,expect} from '@playwright/test'
import assert from 'node:assert/strict'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {assertIsolated,adminClient,actor,A,B,SB} from '../tests/helpers/app-db-setup.mjs'
import {installOAuthLoopbackBridge} from './helpers/business-oauth-loopback-proxy.mjs'
import {seal} from '../lib/app/crypto.js'
import {getAppConfig} from '../lib/app/config.js'
import {createAppRepository} from '../lib/app/repository.js'
assertIsolated()
assert.equal(process.env.NODE_ENV,'development')
assert.equal(process.env.HH_PME_SYNTHETIC_BROWSER_FIXTURE,'1')
assert.equal(process.env.HH_COACH_MEMORY_SELECTION_ENABLED,'true')
assert.equal(process.env.HH_CLIENT_MEMORY_ENABLED,'true')
const app=new URL(process.env.HH_TEST_APP_ORIGIN||'http://localhost:3100')
assert.equal(app.protocol,'http:');assert.ok(['localhost','127.0.0.1'].includes(app.hostname)&&app.port)
const auth=new URL(process.env.HH_APP_SUPABASE_URL);assert.equal(auth.protocol,'http:');assert.ok(['localhost','127.0.0.1'].includes(auth.hostname)&&auth.port)
const key=Buffer.from(process.env.HH_APP_ENCRYPTION_KEY||'','base64');assert.equal(key.length,32)
const config={test:true,encryptionKey:key,encryptionKeyId:process.env.HH_APP_ENCRYPTION_KEY_ID||'app-v1'}
const protocolId='81000000-0000-4000-8000-000000000001'
const secondProtocolId='81000000-0000-4000-8000-000000000002'
const original='A quiet walk before the meeting helps me.'
const secondOriginal='Calm music helps me settle.'
const revised='A brief walk helps me prepare.'
const protocol={id:protocolId,locale:'en',provenance:'client_reviewed_dialogue',completedAt:'2026-11-22T10:00:00.000Z',courseSessionId:'clarity_support',courseFieldReview:{version:'hh-coach-course-review-v1',courseSessionId:'clarity_support',events:[{fieldId:'resources',status:'confirmed',turnIndex:0,quote:original,revision:1}]},turns:[{role:'user',content:original}]}
const repo=createAppRepository(getAppConfig())
for(const syntheticActor of [actor(),actor(B,SB)]){
 await repo.ensureAccount(syntheticActor)
 await repo.onboarding(syntheticActor,{adult:true,necessary:true,marketing:false,uiLocale:'en',timezone:'America/Toronto',displayName:'Synthetic Test'})
}
const db=await adminClient()
try{
 // Only known synthetic actors in the fixed disposable database are touched.
 for(const name of ['client_ai_memory_protocol_refs','client_ai_memory_protocol_ref_versions','client_ai_memory_protocol_ref_ops'])assert.equal((await db.query("select to_regclass($1) as id",['app_private.'+name])).rows[0].id,null,'candidate schema must not already exist')
 const apply=async file=>db.query(await readFile(new URL('../supabase/migrations/'+file,import.meta.url),'utf8'))
 // The account-wide export also reads these existing private adapters.
 for(const file of ['20261020153500_hh_business_coaching_90_private.sql','20261020170611_hh_client_lab_reports_private_20261020.sql','20261023183700_hh_personal_coaching_sessions.sql','20261028161029_hh_account_personal_videos_private_20261028.sql','20261113173500_universal_my_page_v1.sql'])await apply(file)
 await apply('20261129135000_hh_coach_profile_owner_consent.sql')
 await apply('20261122133522_hh_my_coach_durable_protocol_archive_v1_20261122.sql')
 await apply('20261125144854_hh_my_coach_private_protocol_drafts_20261125.sql')
 await apply('20261023185000_hh_coaching_tradition_models_seed.sql')
 if(!(await db.query("select to_regclass('app_private.context_cloud_grants') as id")).rows[0].id)await apply('20261120190000_hh_context_cloud_grants.sql')
 if(!(await db.query("select 1 from pg_constraint where conrelid='app_private.context_cloud_grants'::regclass and conname='context_cloud_grants_journal_session_check'")).rowCount)await apply('20261123023514_hh_daybook_coach_excerpt_consent_20261123.sql')
 await apply('20261129141636_pme_protocol_memory_corrections.sql')
 for(const id of [A,B])assert.equal((await db.query('select id from app.accounts where id=$1',[id])).rowCount,1)
 for(const id of [A,B])await db.query('insert into app_private.client_ai_memory_settings(account_id,memory_enabled,sensitive_enabled) values($1,true,true) on conflict(account_id) do update set memory_enabled=true,sensitive_enabled=true',[id])
 const cipher=seal(protocol,{accountId:A,recordId:protocolId,field:'my_coach.protocol'},config)
 await db.query('insert into app_private.my_coach_protocol_records(account_id,protocol_id,protocol_ciphertext) values($1,$2,$3)',[A,protocolId,cipher])
 const second={...protocol,id:secondProtocolId,courseFieldReview:{...protocol.courseFieldReview,events:[{...protocol.courseFieldReview.events[0],quote:secondOriginal}]},turns:[{role:'user',content:secondOriginal}]}
 const secondCipher=seal(second,{accountId:A,recordId:secondProtocolId,field:'my_coach.protocol'},config)
 await db.query('insert into app_private.my_coach_protocol_records(account_id,protocol_id,protocol_ciphertext) values($1,$2,$3)',[A,secondProtocolId,secondCipher])
}finally{await db.end()}
const engine=process.env.HH_TEST_BROWSER==='webkit'?webkit:chromium
const browser=await engine.launch(process.env.HH_TEST_BROWSER_EXECUTABLE?{executablePath:process.env.HH_TEST_BROWSER_EXECUTABLE}:{})
const browserErrors=[]
const responseChecks=[]
const expectedHttpErrors=new Set()
const resourceConsoleErrors=[]
async function login(actor){
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
 await installOAuthLoopbackBridge(context,{appOrigin:app.origin,authOrigin:auth.origin,actor,clientNumber:actor==='a'?1:2})
 const page=await context.newPage()
 let authenticated=false
 page.on('response',response=>{
  if(!response.url().startsWith(app.origin+'/'))return
  const status=response.status(),path=new URL(response.url()).pathname,preAuth=!authenticated
  if(status<500&&status!==401)return
  responseChecks.push((async()=>{
   const body=await response.json().catch(()=>null)
   const expected=(preAuth&&status===401&&['/api/app/my-page','/api/app/auth/status'].includes(path)&&body?.error==='SIGN_IN_REQUIRED')||
    (status===503&&path==='/api/app/clarity-course/runs'&&body?.error==='CLARITY_RUN_UNAVAILABLE')
   if(expected)expectedHttpErrors.add(path+' '+status)
   else browserErrors.push('HTTP '+status+' '+path+' '+String(body?.error||'unknown'))
  })())
 })
 page.on('console',message=>{if(message.type()==='error'){
  const location=message.location().url
  if(message.text().includes('Failed to load resource')&&location)resourceConsoleErrors.push({location,text:message.text()})
  else browserErrors.push('console error: '+message.text())
 }})
 page.on('pageerror',error=>browserErrors.push('page error: '+error.message))
 await page.goto(app.origin+'/en/my-page',{waitUntil:'domcontentloaded'})
 await page.getByRole('button',{name:/Google/i}).click()
 await expect.poll(async()=>{try{return (await context.request.get(app.origin+'/api/app/auth/status')).status()}catch{return 0}},{timeout:30000}).toBe(200)
 authenticated=true
 await page.goto(app.origin+'/en/my-page#my-profile',{waitUntil:'domcontentloaded'})
 return {context,page}
}
async function searchHistory(page,panel,queryLabel,searchLabel){
 await panel.getByLabel(queryLabel).fill('quiet walk')
 const pending=page.waitForResponse(response=>
  response.request().method()==='POST'&&new URL(response.url()).pathname==='/api/app/my-coach/memory-search')
 await panel.getByRole('button',{name:searchLabel,exact:true}).click()
 const response=await pending
 assert.equal(response.status(),200)
 await expect(panel).toHaveAttribute('aria-busy','false',{timeout:30000})
}
try{
 const owner=await login('a')
 try{
  const panel=owner.page.locator('[data-my-page-personal-memory]');await expect(panel).toBeVisible({timeout:30000})
  await searchHistory(owner.page,panel,'Search past answers','Search history')
  await expect(panel.getByText(original,{exact:true})).toBeVisible()
  await panel.getByRole('button',{name:'Keep in My Memory'}).click()
  await expect(panel.getByText('Selected for private memory.')).toBeVisible()
  await panel.getByRole('button',{name:'Correct',exact:true}).click()
  assert.ok(await owner.page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'English correction form has horizontal overflow')
  await panel.getByLabel('Correct this memory').fill(revised)
  await panel.getByRole('button',{name:'Confirm correction'}).click()
  await expect(panel.getByText(revised,{exact:true})).toBeVisible()
  // Localized read/search/correction-form smoke uses the same account and does not mutate it.
  for(const copy of [
   {locale:'ru',title:'Моя память',query:'Поиск по прошлым ответам',search:'Найти в истории',load:'Показать выбранные записи',edit:'Исправить',heading:'Исправление записи памяти',cancel:'Отмена'},
   {locale:'es',title:'Mi memoria',query:'Buscar respuestas anteriores',search:'Buscar en el historial',load:'Ver memorias seleccionadas',edit:'Corregir',heading:'Corrige este recuerdo',cancel:'Cancelar'},
  ]){
   await owner.page.goto(app.origin+'/'+copy.locale+'/my-page#my-profile',{waitUntil:'domcontentloaded'})
   const localized=owner.page.locator('[data-my-page-personal-memory]');await expect(localized).toBeVisible({timeout:30000})
   await expect(localized.getByRole('heading',{name:copy.title,exact:true})).toBeVisible()
   await searchHistory(owner.page,localized,copy.query,copy.search)
   await expect(localized.getByText(original,{exact:true})).toBeVisible()
   await localized.getByRole('button',{name:copy.load,exact:true}).click()
   await expect(localized.getByText(revised,{exact:true})).toBeVisible()
   await localized.getByRole('button',{name:copy.edit,exact:true}).click()
   await expect(localized.getByLabel(copy.heading)).toBeVisible()
   assert.ok(await owner.page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'localized page has horizontal overflow: '+copy.locale)
   await localized.getByRole('button',{name:copy.cancel,exact:true}).click()
  }
  await owner.page.goto(app.origin+'/en/my-page#my-profile',{waitUntil:'domcontentloaded'})
  await expect(panel).toBeVisible({timeout:30000})
  await panel.getByRole('button',{name:'Show selected memories'}).click()
  await expect(panel.getByText(revised,{exact:true})).toBeVisible()
  const downloadPromise=owner.page.waitForEvent('download')
  await panel.getByRole('button',{name:'Download selected memories'}).click()
  const download=await downloadPromise;assert.equal(download.suggestedFilename(),'holistic-house-selected-memories.json')
  const chunks=[];for await(const chunk of await download.createReadStream())chunks.push(chunk)
  const exported=JSON.parse(Buffer.concat(chunks).toString('utf8'))
  assert.equal(exported.scope,'selected_memory');assert.equal(exported.exportStatus,'ok')
  assert.ok(exported.items.some(item=>item.value===revised&&item.valueSource==='owner_correction'))
  await owner.page.goto(app.origin+'/en/app/settings#hh-settings-more',{waitUntil:'domcontentloaded'})
  const accountExport=owner.page.getByRole('button',{name:'Export my app data'})
  await expect(owner.page.locator('#hh-settings-more')).toHaveAttribute('open','',{timeout:30000})
  await expect(accountExport).toBeVisible({timeout:30000})
  const accountDownloadPromise=owner.page.waitForEvent('download')
  const exportResponse=owner.page.waitForResponse(response=>
   response.request().method()==='GET'&&new URL(response.url()).pathname==='/api/app/export')
   .then(async response=>assert.equal(response.status(),200,
    response.ok()?undefined:JSON.stringify(await response.json().catch(()=>null))))
  const [accountDownload]=await Promise.all([accountDownloadPromise,exportResponse,accountExport.click()])
  assert.equal(accountDownload.suggestedFilename(),'holistic-house-data.json')
  const accountChunks=[];for await(const chunk of await accountDownload.createReadStream())accountChunks.push(chunk)
  const accountFile=JSON.parse(Buffer.concat(accountChunks).toString('utf8'))
  assert.equal(accountFile.format,'holistic-house-app-export-v1');assert.equal(accountFile.selectedMemory.exportStatus,'ok')
  assert.ok(accountFile.selectedMemory.items.some(item=>item.value===revised&&item.valueSource==='owner_correction'&&item.revision===1))
  assert.doesNotMatch(JSON.stringify(accountFile.selectedMemory),/ciphertext|request_hash|source_hash|encryptionKey/)
  await owner.page.goto(app.origin+'/en/my-page#my-profile',{waitUntil:'domcontentloaded'})
  await expect(panel).toBeVisible({timeout:30000})
  await panel.getByRole('button',{name:'Show selected memories'}).click()
  const outsider=await login('b')
  try{
   const other=outsider.page.locator('[data-my-page-personal-memory]');await expect(other).toBeVisible({timeout:30000})
   const otherList=outsider.page.waitForResponse(response=>{
    const req=response.request()
    if(req.method()!=='POST'||new URL(response.url()).pathname!=='/api/app/my-coach/memory-selection')return false
    try{return req.postDataJSON()?.action==='list'}catch{return false}
   })
   await other.getByRole('button',{name:'Show selected memories'}).click()
   const otherResponse=await otherList;assert.equal(otherResponse.status(),200)
   const otherData=await otherResponse.json();assert.equal(otherData.consentRequired,false);assert.deepEqual(otherData.items,[])
   await expect(other.getByText(revised,{exact:true})).toHaveCount(0)
  }finally{await outsider.context.close()}
  owner.page.once('dialog',d=>d.accept())
  await panel.getByRole('button',{name:'Forget selection'}).click()
  await expect(panel.getByText('Removed from memory. The original session remains in your Daybook.')).toBeVisible()
  await expect(panel.getByText(revised,{exact:true})).toHaveCount(0)
  await panel.getByLabel('Search past answers').fill('calm music')
  await panel.getByRole('button',{name:'Search history'}).click()
  await expect(panel.getByText(secondOriginal,{exact:true})).toBeVisible()
  await panel.getByRole('button',{name:'Keep in My Memory'}).click()
  await panel.getByRole('button',{name:'Correct',exact:true}).click()
  await panel.getByLabel('Correct this memory').fill('Synthetic second correction.')
  await panel.getByRole('button',{name:'Confirm correction'}).click()
  await expect(panel.getByText('Synthetic second correction.',{exact:true})).toBeVisible()
  const revoke=await owner.page.evaluate(async({id,operationId})=>{
   const response=await fetch('/api/app/client-memory',{method:'POST',headers:{'Content-Type':'application/json','X-HH-Account-ID':id},body:JSON.stringify({action:'consent',values:{memory_enabled:false},expectedRevision:0,operationId})})
   return response.status
  },{id:A,operationId:randomUUID()})
  assert.equal(revoke,200)
  const revokedExport=await owner.context.request.get(app.origin+'/api/app/export',{headers:{'X-HH-Account-ID':A}})
  assert.equal(revokedExport.status(),200)
  const revokedData=await revokedExport.json()
  assert.equal(revokedData.selectedMemory.exportStatus,'empty');assert.deepEqual(revokedData.selectedMemory.items,[])
  const verify=await adminClient();try{assert.equal((await verify.query('select protocol_id from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=$2',[A,protocolId])).rowCount,1);assert.equal((await verify.query('select 1 from app_private.client_ai_memory_protocol_ref_versions where account_id=$1',[A])).rowCount,0)}finally{await verify.end()}
  await Promise.all(responseChecks)
  for(const entry of resourceConsoleErrors){
   let path='';try{path=new URL(entry.location).pathname}catch{}
   const known=[401,503].some(status=>expectedHttpErrors.has(path+' '+status)&&entry.text.includes(String(status)))
   if(!known)browserErrors.push('console error: '+entry.text+' '+path)
  }
  assert.deepEqual(browserErrors,[],'unexpected browser or app errors')
 }catch(error){
  // This lane contains only fixed synthetic accounts/data. Bound diagnostics and
  // preserve the original assertion if screenshots or page inspection fail.
  try{
   const dir='artifacts/app-r1/memory-failure-'+(process.env.HH_TEST_BROWSER==='webkit'?'webkit':'chromium')
   await mkdir(dir,{recursive:true})
   await writeFile(dir+'/page.html',Buffer.from(await owner.page.content()).subarray(0,65536))
   await writeFile(dir+'/browser-errors.json',Buffer.from(JSON.stringify(browserErrors.slice(0,50),null,2)).subarray(0,16384))
   await owner.page.screenshot({path:dir+'/viewport.png',fullPage:false,timeout:5000})
  }catch(diagnosticError){console.error('Synthetic failure diagnostics unavailable:',diagnosticError.message)}
  throw error
 }finally{await owner.context.close()}
 console.log('PASS synthetic OAuth My Memory EN lifecycle and RU/ES read/search/correction form')
}finally{await browser.close()}
