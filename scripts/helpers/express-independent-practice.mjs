// Isolated browser acceptance only: no live audio, no production account, no external service.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {expect} from '@playwright/test'
import {expressSessionPractice} from '../../lib/coaching/express-relax-practice.mjs'
import {expressRelaxExercisesHref,expressRelaxSessionHref} from '../../lib/coaching/express-relax-completion.mjs'
export async function verifyExpressIndependentPractice(context,origin,ownerId,db){
 assert.equal(process.env.HH_APP_TEST_RUNTIME,'isolated')
 assert.ok(['127.0.0.1','localhost'].includes(new URL(origin).hostname))
 // The isolated IA DB did not include the personal-page dependencies. Apply
 // released owner-RLS migrations, never a mocked profile or production write.
 for(const [table,file] of [
  ['personal_videos','20261028161029_hh_account_personal_videos_private_20261028.sql'],
  ['user_pages','20261113173500_universal_my_page_v1.sql'],
 ]){
  const {rows}=await db.query('select to_regclass($1) as relation',['app_private.'+table])
  if(!rows[0].relation)await db.query(await readFile(new URL('../../supabase/migrations/'+file,import.meta.url),'utf8'))
 }
 const profile=await context.request.get(origin+'/api/app/my-page')
 assert.equal(profile.status(),200,'Real isolated owner My Page API must be available before Daybook navigation')
 assert.equal((await profile.json()).accountId,ownerId)
 const page=await context.newPage()
 try{
  await page.setViewportSize({width:390,height:844})
  // A client-side Next Link retains the previous document's restrictive CSP.
  // Test a real document navigation without starting any external voice.
  const verifyEntry=async(path,selector,coachId)=>{
   const response=await page.goto(origin+path,{waitUntil:'domcontentloaded'})
   assert.equal(response.status(),200,path)
   const link=page.locator(selector).first()
   await expect(link).toBeVisible({timeout:30000})
   await expect(link).toHaveAttribute('href',expressRelaxSessionHref('ru',coachId))
   await page.evaluate(()=>{window.__hhExpressEntryOldDocument=true})
   const destination=page.waitForRequest(req=>req.isNavigationRequest()&&req.frame()===page.mainFrame()&&new URL(req.url()).pathname==='/ru/coaching/sessions')
   await link.click()
   await destination
   await expect(page.locator('[data-my-coach-greeting-gate="'+coachId+'"] [data-express-relax-entry]')).toBeVisible({timeout:30000})
   assert.equal(await page.evaluate(()=>window.__hhExpressEntryOldDocument),undefined,'Express must start a fresh document with its own CSP')
   assert.equal(new URL(page.url()).searchParams.get('expressRelax'),coachId)
  }
  await verifyEntry('/ru/my-page#daybook','[data-journey-coach="mira"] [data-journey-step="live"]','mira')
  await verifyEntry('/ru/my-coach/programs/express-relax','[data-course-landing-start]','mira')
  for(const coachId of ['mira','max','harry','genie','alex','sofia','merlin']){
   const lang='ru',practicePlan=expressSessionPractice(lang,coachId)
   const response=await page.goto(origin+expressRelaxExercisesHref(lang,coachId),{waitUntil:'domcontentloaded'})
   assert.equal(response.status(),200,coachId)
   const root=page.locator('[data-express-session-practice="'+coachId+'"]')
   await expect(root).toBeVisible();await expect(root).toHaveAttribute('data-practice-edition',practicePlan.edition)
   const frame=page.locator('[data-discovery-golden]').filter({has:root})
   await expect(frame.locator('header > div > p')).toContainText(practicePlan.title)
   await expect(root.getByRole('heading',{level:1})).toHaveText(practicePlan.slides[0].title)
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile overflow: '+coachId)
   await root.locator('[data-practice-timer-action]').click();await expect(root.locator('[data-practice-timer]')).toHaveAttribute('data-running','true')
   await root.locator('[data-practice-timer-action]').click();await expect(root.locator('[data-practice-timer]')).toHaveAttribute('data-running','false')
   await frame.locator('[data-practice-stop]').click();await expect(root).toHaveAttribute('data-practice-phase','stopped');await expect(frame.locator('[data-practice-save]')).toHaveCount(0)
   await frame.locator('[data-practice-restart]').click()
   for(const slide of practicePlan.slides){
    await expect(root.locator('[data-practice-exercise]')).toHaveAttribute('data-practice-exercise',slide.id)
    await expect(root.locator('[data-practice-exercise] h1')).toHaveText(slide.title)
    await frame.locator('[data-practice-next]').click()
   }
   await expect(root).toHaveAttribute('data-practice-phase','finished')
   await root.locator('[data-practice-usefulness]').selectOption('7')
   const write=page.waitForRequest(req=>req.method()==='POST'&&new URL(req.url()).pathname.endsWith('/daybook-journal'))
   await frame.locator('[data-practice-save]').click()
   const payload=(await write).postDataJSON(),record=JSON.parse(payload.text)
   assert.equal(record.type,'practice');assert.equal(record.coachId,coachId);assert.equal(record.practiceEdition,practicePlan.edition)
   await expect(root.locator('[data-practice-saved]')).toBeVisible()
  }
  for(const lang of ['en','es']){
   const practicePlan=expressSessionPractice(lang,'merlin')
   const response=await page.goto(origin+expressRelaxExercisesHref(lang,'merlin'),{waitUntil:'domcontentloaded'})
   assert.equal(response.status(),200,lang)
   const root=page.locator('[data-express-session-practice="merlin"]')
   const frame=page.locator('[data-discovery-golden]').filter({has:root})
   await expect(frame.locator('header > div > p')).toContainText(practicePlan.title)
   await expect(root.getByRole('heading',{level:1})).toHaveText(practicePlan.slides[0].title)
  }
 }finally{await page.close()}
}
