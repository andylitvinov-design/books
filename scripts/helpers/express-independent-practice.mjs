// Isolated browser acceptance only: no live audio, no production account, no external service.
import assert from 'node:assert/strict'
import {expect} from '@playwright/test'
import {expressSessionPractice} from '../../lib/coaching/express-relax-practice.mjs'
import {expressRelaxExercisesHref} from '../../lib/coaching/express-relax-completion.mjs'
export async function verifyExpressIndependentPractice(context,origin){
 const page=await context.newPage()
 try{
  await page.setViewportSize({width:390,height:844})
  for(const coachId of ['mira','max','harry','genie','alex','sofia','merlin']){
   const lang='ru',practicePlan=expressSessionPractice(lang,coachId)
   const response=await page.goto(origin+expressRelaxExercisesHref(lang,coachId),{waitUntil:'domcontentloaded'})
   assert.equal(response.status(),200,coachId)
   const root=page.locator('[data-express-session-practice="'+coachId+'"]')
   await expect(root).toBeVisible();await expect(root).toHaveAttribute('data-practice-edition',practicePlan.edition)
   await expect(root.locator('h1')).toHaveText(practicePlan.title)
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile overflow: '+coachId)
   await root.locator('[data-practice-timer-action]').click();await expect(root.locator('[data-practice-timer]')).toHaveAttribute('data-running','true')
   await root.locator('[data-practice-timer-action]').click();await expect(root.locator('[data-practice-timer]')).toHaveAttribute('data-running','false')
   await root.locator('[data-practice-stop]').click();await expect(root).toHaveAttribute('data-practice-phase','stopped');await expect(root.locator('[data-practice-save]')).toHaveCount(0)
   await root.locator('[data-practice-restart]').click()
   for(const slide of practicePlan.slides){
    await expect(root.locator('[data-practice-exercise]')).toHaveAttribute('data-practice-exercise',slide.id)
    await expect(root.locator('[data-practice-exercise] h2')).toHaveText(slide.title)
    await root.locator('[data-practice-next]').click()
   }
   await expect(root).toHaveAttribute('data-practice-phase','finished')
   await root.locator('[data-practice-usefulness]').selectOption('7')
   const write=page.waitForRequest(req=>req.method()==='POST'&&new URL(req.url()).pathname.endsWith('/daybook-journal'))
   await root.locator('[data-practice-save]').click()
   const payload=(await write).postDataJSON(),record=JSON.parse(payload.text)
   assert.equal(record.type,'practice');assert.equal(record.coachId,coachId);assert.equal(record.practiceEdition,practicePlan.edition)
   await expect(root.locator('[data-practice-saved]')).toBeVisible()
  }
  for(const lang of ['en','es']){
   const practicePlan=expressSessionPractice(lang,'merlin')
   const response=await page.goto(origin+expressRelaxExercisesHref(lang,'merlin'),{waitUntil:'domcontentloaded'})
   assert.equal(response.status(),200,lang);await expect(page.locator('[data-express-session-practice="merlin"] h1')).toHaveText(practicePlan.title)
  }
 }finally{await page.close()}
}
