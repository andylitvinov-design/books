import assert from 'node:assert/strict'
import { coachModuleMotionMedia, coachModuleStaticMedia } from '../lib/coaching/coach-module-media.mjs'
import { PUBLIC_COACH_RAIL_IDS } from '../lib/coaching/persona-registry-public.mjs'

// The root aliases must resolve to the actual existing public catalog, not a
// duplicate renderer. No account, microphone, provider or paid action is started.
export async function verifyMyCoachHome(page,locale,{checkPortraits=false}={}){
 const target='/'+locale+'/my-coach'
 await page.waitForURL(url=>url.pathname===target,{timeout:30000})
 const root=page.locator('main[data-my-coach-catalog]')
 await root.waitFor({state:'visible',timeout:30000})
 assert.equal(await root.count(),1)
 assert.equal(await root.getAttribute('lang'),locale)
 assert.equal(await page.locator('[data-my-coach-page]').count(),1)
 assert.equal((await root.locator('#my-coach-heading').innerText()).trim(),'My Coach')
 assert.equal(await root.locator('header select').inputValue(),locale)
 await root.locator('[data-my-coach-hero]').waitFor({state:'visible'})
 const rail=root.locator('[data-my-coach-rail]')
 await rail.waitFor({state:'visible'})
 if(checkPortraits) await verifyRailPortraits(page,rail)
 assert.equal(await root.locator('[data-my-coach-landing-mode="all"]').getAttribute('aria-pressed'),'true')
 assert.equal(await root.locator('[data-my-coach-landing-mode]').count(),4)
 assert.equal(await root.locator('[data-my-coach-course-link]').count(),2)
 assert.equal(await page.locator('[data-home-dialogue-entry], [data-home-program-entrance], [data-home-intent-form], [data-home-featured-workspace]').count(),0)
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'My Coach home must not overflow')
 return root
}

async function verifyRailPortraits(page, rail) {
 const cards = rail.getByRole('button')
 assert.equal(await cards.count(), PUBLIC_COACH_RAIL_IDS.length, 'Coach rail must contain the full public roster')
 const position = await rail.evaluate(node => ({
   left: node.scrollLeft, top: node.scrollTop, x: window.scrollX, y: window.scrollY,
 }))
 try {
   for (const id of PUBLIC_COACH_RAIL_IDS) {
     const visual = rail.locator(`button [data-persona="${id}"]`)
     assert.equal(await visual.count(), 1, 'Missing or duplicate coach visual for ' + id)
     const photo = visual.locator('img')
     const staticMedia = coachModuleStaticMedia(id)
     if (staticMedia && !staticMedia.directoryPortrait && !coachModuleMotionMedia(id)?.poster) {
       assert.equal(await photo.count(), 0, 'Unexpected image for symbol-only coach ' + id)
       assert.equal((await visual.innerText()).trim(), staticMedia.symbol, 'Missing coach symbol for ' + id)
       continue
     }
     assert.equal(await photo.count(), 1, 'Missing or duplicate coach portrait for ' + id)
     const src = await photo.getAttribute('src')
     assert.ok(src, 'Coach portrait source missing for ' + id)
     try {
       await photo.scrollIntoViewIfNeeded({ timeout: 15000 })
       const handle = await photo.elementHandle()
       try {
         await page.waitForFunction(img => img.complete && img.naturalWidth > 0, handle, { timeout: 15000 })
         const usable = await handle.evaluate(async img => {
           await img.decode()
           return img.naturalWidth > 0 && img.naturalHeight > 0
         })
         assert.ok(usable, 'Empty decoded portrait')
       } finally { await handle.dispose() }
     } catch (error) {
       throw new Error('Unable to load and decode coach portrait ' + src + ': ' + error.message, { cause: error })
     }
   }
 } finally {
   await rail.evaluate((node, saved) => {
     node.scrollTo({ left: saved.left, top: saved.top, behavior: 'instant' })
     window.scrollTo({ left: saved.x, top: saved.y, behavior: 'instant' })
   }, position)
 }
}
