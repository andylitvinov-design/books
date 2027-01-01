import assert from 'node:assert/strict'
import {coachModuleMotionMedia,coachModuleStaticMedia} from '../lib/coaching/coach-module-media.mjs'
import {PUBLIC_COACH_RAIL_IDS} from '../lib/coaching/persona-registry-public.mjs'

// The bare root can now show a welcome chooser. Follow its visible coach
// link and verify the existing public catalog without reducing any checks.
export async function verifyMyCoachHome(page,locale,{checkPortraits=false}={}){
 const target='/'+locale+'/my-coach'
 if(new URL(page.url()).pathname==='/'){
  const welcome=page.locator('[data-home-quick-start]')
  await welcome.waitFor({state:'visible',timeout:30000})
  assert.equal(await welcome.getAttribute('lang'),locale)
  const link=welcome.locator('a[href="'+target+'"]')
  assert.equal(await link.count(),1)
  await link.click()
 }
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
 assert.equal(await root.locator('[data-my-coach-landing-mode="relax"]').getAttribute('aria-pressed'),'true')
 assert.equal(await root.locator('[data-my-coach-landing-mode]').count(),4)
 assert.equal(await root.locator('[data-my-coach-landing-mode="all"]').count(),0)
 assert.equal(await root.locator('[data-my-coach-landing-mode="magic"]').count(),1)
 assert.equal(await root.locator('[data-my-coach-course-link]').count(),2)
 assert.equal(await page.locator('[data-home-dialogue-entry], [data-home-program-entrance], [data-home-intent-form], [data-home-featured-workspace]').count(),0)
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'My Coach home must not overflow')
 return root
}

async function verifyRailPortraits(page, rail) {
 const cards = rail.getByRole('button')
 const count = await cards.count()
 assert.ok(count > 0, 'Coach rail must contain coach choices')
 assert.equal(count, PUBLIC_COACH_RAIL_IDS.length, 'Coach rail must contain the full public roster')
 const position = await rail.evaluate(node => ({
   left: node.scrollLeft, top: node.scrollTop, x: window.scrollX, y: window.scrollY,
 }))
 try {
   for (let index = 0; index < count; index++) {
     const card = cards.nth(index)
     const portrait = card.locator('[data-persona]')
     assert.equal(await portrait.count(), 1, 'Coach choice must have exactly one portrait slot')
     const id = await portrait.getAttribute('data-persona')
     assert.ok(id, 'Coach choice must identify its persona')
     assert.equal(id, PUBLIC_COACH_RAIL_IDS[index], 'Unexpected or duplicate coach at slot ' + index)
     const still = coachModuleStaticMedia(id)
     const photo = card.locator('img')
     // An independently admitted voice may have only its authored persona symbol.
     if (still && !still.directoryPortrait && !coachModuleMotionMedia(id)?.poster) {
       const symbol = portrait.locator(':scope > span')
       assert.equal(await photo.count(), 0, 'Unadmitted portrait for ' + id)
       assert.ok(await symbol.isVisible(), 'Missing persona symbol for ' + id)
       assert.equal((await symbol.innerText()).trim(), still.symbol, 'Wrong persona symbol for ' + id)
       continue
     }
     assert.equal(await photo.count(), 1, 'Coach choice must have exactly one portrait for ' + id)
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
