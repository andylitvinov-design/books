// Actual candidate UI and APIs on loopback; Google is an isolated protocol double.
import {chromium,webkit,expect} from '@playwright/test'
import assert from 'node:assert/strict'
import {assertIsolated,A,B} from '../tests/helpers/app-db-setup.mjs'
import {installOAuthLoopbackBridge} from './helpers/business-oauth-loopback-proxy.mjs'
assertIsolated()
assert.equal(process.env.NODE_ENV,'development')
assert.equal(process.env.HH_COURSE_CHECKOUT_SCHEMA_APPROVED,'true')
const origin=new URL(process.env.HH_TEST_APP_ORIGIN||'http://localhost:3100')
assert.equal(origin.protocol,'http:')
assert.ok(['localhost','127.0.0.1'].includes(origin.hostname)&&origin.port)
const authOrigin=process.env.HH_APP_SUPABASE_URL
const first='123e4567-e89b-42d3-a456-426614174100'
const repeat='123e4567-e89b-42d3-a456-426614174101'
const engine=process.env.HH_TEST_BROWSER==='webkit'?webkit:chromium
const browser=await engine.launch()
// A finite silent PCM greeting keeps this acceptance independent of media hosting;
// the real browser still has to start playback before the UI permits continuing.
const samples=8000*3, audio=Buffer.alloc(44+samples*2)
audio.write('RIFF',0);audio.writeUInt32LE(audio.length-8,4);audio.write('WAVEfmt ',8)
audio.writeUInt32LE(16,16);audio.writeUInt16LE(1,20);audio.writeUInt16LE(1,22)
audio.writeUInt32LE(8000,24);audio.writeUInt32LE(16000,28);audio.writeUInt16LE(2,32)
audio.writeUInt16LE(16,34);audio.write('data',36);audio.writeUInt32LE(samples*2,40)
let switches=0,returns=0,clientNumber=0
async function session(actor,locale,lesson){
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
 await installOAuthLoopbackBridge(context,{appOrigin:origin.origin,authOrigin,actor,clientNumber:++clientNumber})
 await context.route(origin.origin+'/api/coaching/intro/**',route=>route.fulfill({status:200,contentType:'audio/wav',body:audio}))
 const page=await context.newPage()
 const topic=`business_daybook_${lesson}`
 const path=`/${locale}/coaching/sessions?coach=mira&businessCourse=${topic}&businessRunId=${repeat}`
 const response=await page.goto(origin.origin+path,{waitUntil:'domcontentloaded'})
 assert.equal(response?.status(),200)
 await page.locator('[data-coach-greeting-next]').waitFor({state:'visible',timeout:30000})
 await expect(page.locator('[data-coach-greeting-play]')).toBeEnabled({timeout:30000})
 await page.locator('[data-coach-greeting-next]').click()
 await page.waitForURL(url=>url.searchParams.get('coach')!=='mira')
 let current=new URL(page.url())
 assert.equal(current.searchParams.get('businessCourse'),topic)
 assert.equal(current.searchParams.get('businessRunId'),repeat)
 switches++
 await expect(page.locator('[data-coach-greeting-play]')).toBeEnabled({timeout:30000})
 await page.locator('[data-coach-greeting-play]').click()
 const action=page.locator('[data-coach-greeting-cta-slot] [data-coach-greeting-live-start]')
 await expect(action).toBeVisible({timeout:30000})
 await expect(action).toBeEnabled({timeout:30000})
 await action.click()
 const google=page.getByRole('button',{name:/Google/i})
 await expect(google).toBeVisible({timeout:15000})
 await google.click()
 await expect.poll(async()=>{try{return (await context.request.get(origin.origin+'/api/app/auth/status')).status()}catch{return 0}},{timeout:30000}).toBe(200)
 await page.waitForURL(url=>url.pathname.endsWith('/coaching/sessions')&&url.searchParams.get('businessCourse')===topic,{timeout:30000})
 current=new URL(page.url())
 assert.equal(current.searchParams.get('businessRunId'),repeat)
 assert.equal(current.searchParams.get('businessCourse'),topic)
 returns++
 return {context,page}
}
try{
 for(const locale of ['en','ru','es'])for(let lesson=1;lesson<=8;lesson++){
  const {context}=await session('a',locale,lesson)
  await context.close()
 }
 assert.equal(switches,24);assert.equal(returns,24)
 const a=await session('a','en',2)
 try{
  let response=await a.context.request.get(origin.origin+`/api/app/business-course/lesson?run=${first}&lesson=1&view=report`,{headers:{'X-HH-Account-ID':A}})
  assert.equal(response.status(),200)
  const saved=await response.json()
  assert.equal(saved.binding.runId,first)
  assert.equal(saved.protocol.turns[0].content,'SYNTHETIC_BUSINESS_PRIVATE_TRANSCRIPT_5961')
  response=await a.context.request.get(origin.origin+`/api/app/business-course/lesson?run=${repeat}&lesson=1&view=report`,{headers:{'X-HH-Account-ID':A}})
  assert.equal(response.status(),200)
  assert.equal((await response.json()).protocol,null)
  response=await a.context.request.get(origin.origin+`/api/app/business-course/lesson?run=${first}&lesson=1&view=report`,{headers:{'X-HH-Account-ID':B}})
  assert.equal(response.status(),409)
 } finally {await a.context.close()}
 const b=await session('b','en',2)
 try{
  const response=await b.context.request.get(origin.origin+`/api/app/business-course/lesson?run=${first}&lesson=1&view=report`,{headers:{'X-HH-Account-ID':B}})
  assert.equal(response.status(),404)
 } finally {await b.context.close()}
 console.log('PASS isolated business UI/OAuth-double, account and report checks',process.env.HH_TEST_BROWSER,switches,returns)
}finally{await browser.close()}
