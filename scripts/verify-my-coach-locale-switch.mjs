import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium, webkit, expect } from '@playwright/test'
import { verifyMyCoachEntry } from './helpers/verify-my-coach-entry.mjs'

const live = process.argv.includes('--live')
const origin = live ? 'https://holistichouse.vercel.app' : 'http://127.0.0.1:3129'
const evidence = 'tmp/home-locale-switch'
const results = []
const locales = ['en','ru','es']
const widths = [320,375,390,430,1365]
let app
await mkdir(evidence,{recursive:true})

async function checkSwitch(browser, engine, width, from, to) {
  const context = await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'})
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const source = origin+'/'+from+'/my-coach'
  const target = origin+'/'+to+'/my-coach'
  let release
  const gate = new Promise(resolve => { release=resolve })
  let select
  try {
    const response = await page.goto(from==='en' ? origin+'/' : origin+'/'+from, {waitUntil:'domcontentloaded'})
    assert.equal(response.status(),200)
    await verifyMyCoachEntry(page,expect,source,from)
    const control = page.locator('[data-my-coach-catalog] header select')
    await expect(control).toHaveValue(from)
    await expect(control.locator('option')).toHaveText(['EN','RU','ES'])
    await page.waitForFunction(()=>Object.keys(document.querySelector('[data-my-coach-catalog] header select')||{}).some(key=>key.startsWith('__reactProps$')))
    let held=0
    await page.route(target, async route => {
      if (route.request().isNavigationRequest() && route.request().resourceType()==='document') {
        held++
        await gate
      }
      await route.continue()
    })
    // My Coach uses a real document navigation so each locale receives its
    // own CSP. Hold that request to test the first interaction on slow loads.
    select = control.selectOption(to)
    select.catch(()=>{}) // observed below after the intercepted navigation resumes
    await expect.poll(()=>held,{timeout:10000}).toBe(1)
    assert.equal(page.url(),source,'previous locale remains committed while the target response is held')
    release()
    await select
    await verifyMyCoachEntry(page,expect,target,to)
    const rail = page.locator('[data-my-coach-rail]')
    await page.waitForFunction(()=>Object.keys(document.querySelector('[data-my-coach-rail] button')||{}).some(key=>key.startsWith('__reactProps$')))
    const alternate = rail.locator('button[aria-pressed="false"]').first()
    const id = await alternate.locator('[data-persona]').getAttribute('data-persona')
    await alternate.click()
    await expect(page.locator('[data-my-coach-hero]')).toHaveAttribute('data-my-coach-hero',id)
    await expect(page.locator('[data-my-coach-hero-start]')).toHaveAttribute('data-my-coach-hero-start',id)
    await page.waitForLoadState('load')
    await expect(rail.locator('button[aria-pressed="true"] [data-persona]')).toHaveAttribute('data-persona',id)
    await page.goBack({waitUntil:'domcontentloaded'})
    await expect(page).toHaveURL(source)
    await expect(page.locator('[data-my-coach-catalog] header select')).toHaveValue(from)
    assert.deepEqual(errors,[])
    results.push({engine,width,from,to,delayedDocument:true,firstCoach:id,back:true})
  } catch (error) {
    await page.screenshot({path:`${evidence}/${engine}-${width}-${from}-${to}-failure.png`}).catch(()=>{})
    throw error
  } finally {
    release()
    await context.close()
    if(select)await select.catch(()=>{})
  }
}

try {
  if(!live){
    app=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-p','3129','-H','127.0.0.1'],{
      env:{...process.env,NODE_ENV:'production'},stdio:'inherit',
    })
    await expect.poll(async()=>{
      if(app.exitCode!==null)throw new Error('Local application exited: '+app.exitCode)
      try{return (await fetch(origin+'/en/my-coach')).status}catch{return 0}
    },{timeout:60000}).toBe(200)
  }
  for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
    const browser=await type.launch()
    try {
      for(const width of widths){
        for(const from of locales){
          const to=locales[(locales.indexOf(from)+1)%locales.length]
          await checkSwitch(browser,engine,width,from,to)
        }
      }
    } finally {await browser.close()}
  }
  assert.equal(results.length,widths.length*locales.length*2)
} finally {
  await writeFile(`${evidence}/${live?'live':'local'}-my-coach.json`,JSON.stringify({origin,results},null,2))
  app?.kill('SIGTERM')
}
