import {verifyMyCoachHome} from './verify-my-coach-home-entry.mjs'
// Optional browser acceptance using the existing installed browser and isolated dev server.
// No paid preview, provider, real OAuth or additional scheduled CI.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdir} from 'node:fs/promises'
const require=createRequire(import.meta.url)
const {chromium,webkit}=require(process.env.HH_PLAYWRIGHT_PACKAGE||'playwright')
const origin=process.env.HH_PUBLIC_QA_ORIGIN||'http://127.0.0.1:3100'
if(!/^http:\/\/(?:127\.0\.0\.1|localhost):\d+$/.test(origin))throw Error('Use isolated local server')
const out='artifacts/coaching-mobile/program-comparison'
await mkdir(out,{recursive:true})
const railNames = {
 en: {mira:'Mira', max:'Max', sofia:'Sofia', alex:'Alex', merlin:'Merlin', harry:'Harry', genie:'Samir', caesar:'Caesar'},
 ru: {mira:'Мира', max:'Макс', sofia:'София', alex:'Алекс', merlin:'Мерлин', harry:'Гарри', genie:'Самир', caesar:'Цезарь'},
 es: {mira:'Mira', max:'Max', sofia:'Sofía', alex:'Alex', merlin:'Merlín', harry:'Harry', genie:'Samir', caesar:'César'},
}

async function assertCoachFirstFold(page,label) {
 await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))})
 await page.waitForFunction(()=>[...document.querySelectorAll('[data-my-coach-rail] button img')].slice(0,6).every(img=>img.complete&&img.naturalWidth>0))
 const fold=await page.evaluate(()=>{
  const rail=document.querySelector('[data-my-coach-rail]')
  const dock=document.querySelector('[data-hh-unified-dock]')
  const ai=dock?.querySelector('[data-unified-dock-item="chats"] svg')
  const r=rail.getBoundingClientRect()
  const vv=window.visualViewport
  const bottom=Math.min((vv?.offsetTop??0)+(vv?.height??innerHeight),dock?.getBoundingClientRect().top??innerHeight,ai?.getBoundingClientRect().top??innerHeight)
  const action=document.querySelector('[data-my-coach-hero-start]')
  const t=action.getBoundingClientRect()
  const hit=(el,x,y)=>el.contains(document.elementFromPoint(x,y))
  const cards=[...rail.querySelectorAll('button')].slice(0,6).map(button=>{
   const c=button.getBoundingClientRect(),p=button.querySelector('img').getBoundingClientRect(),n=button.querySelector('strong').getBoundingClientRect()
   return {name:button.innerText.trim(),width:c.width,height:c.height,inside:c.left>=Math.max(0,r.left)-1&&c.right<=Math.min(innerWidth,r.right)+1&&c.top>=0&&c.bottom<=bottom+1&&p.width>0&&p.height>0&&n.bottom<=c.bottom+1,hit:hit(button,p.left+p.width/2,p.top+p.height/2)&&hit(button,n.left+n.width/2,n.top+n.height/2)}
  })
  return {railBottom:r.bottom,bottom,scrollY,overflow:document.documentElement.scrollWidth-innerWidth,heroHeight:document.querySelector('[data-my-coach-hero]').getBoundingClientRect().height,cards,actionHit:t.top>=0&&t.bottom<=bottom&&hit(action,t.left+t.width/2,t.top+t.height/2)}
 })
 assert.ok(fold.scrollY<=1&&fold.overflow<=1&&fold.railBottom<=fold.bottom+2&&fold.actionHit&&fold.cards.length===6&&fold.cards.every(c=>c.width>=44&&c.height>=44&&c.inside&&c.hit),label+': six full tappable coach cards and conversation CTA before scroll: '+JSON.stringify(fold))
 return fold
}

async function assertCourseFirstFold(page,label){
 await page.waitForFunction(()=>parseFloat(document.body.style.getPropertyValue('--hh-unified-nav-height'))>0)
 await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))})
 const fold=await page.evaluate(()=>{
  const hero=document.querySelector('[data-course-landing-hero]'),action=hero?.querySelector('[data-compact-hero-action]'),dock=document.querySelector('[data-hh-unified-dock]'),testIcon=dock?.querySelector('[data-unified-dock-item="chats"] svg')
  if(!hero||!action||!dock)return null
  const r=action.getBoundingClientRect(),vv=visualViewport
  const bottom=Math.min((vv?.offsetTop??0)+(vv?.height??innerHeight),dock.getBoundingClientRect().top,testIcon?.getBoundingClientRect().top??innerHeight)
  const hit=[.25,.5,.75].every(p=>action.contains(document.elementFromPoint(r.left+r.width*p,r.top+r.height/2)))
  return {bottom,actionBottom:r.bottom,actionTop:r.top,actionHeight:r.height,hit,scrollY,overflow:document.documentElement.scrollWidth-innerWidth}
 })
 assert.ok(fold&&fold.scrollY<=1&&fold.overflow<=1&&fold.actionTop>=0&&fold.actionHeight>=44&&fold.actionBottom<=fold.bottom+1&&fold.hit,label+': complete tappable first-fold CTA '+JSON.stringify(fold))
}

async function verifyCoachPicker(page, lang) {
 const rail = page.locator('[data-my-coach-rail]')
 const choices = rail.getByRole('button')
 assert.equal(await choices.count(), Object.keys(railNames[lang]).length)
 const visible = await rail.evaluate(row => {
  const frame = row.getBoundingClientRect()
  return [...row.querySelectorAll('button')].filter(button => {
   const card = button.getBoundingClientRect()
   return card.left >= Math.max(0, frame.left) - 1 && card.right <= Math.min(innerWidth, frame.right) + 1
  }).map(button => {
   const box = button.getBoundingClientRect()
   const photo = button.querySelector('img').getBoundingClientRect()
   const label = document.createRange()
   label.selectNodeContents(button.querySelector('strong'))
   const text = label.getBoundingClientRect()
   return {name:button.innerText.trim(), top:box.top, width:box.width, height:box.height,
    photoVisible:photo.width > 0 && photo.height > 0 && photo.top >= box.top - 1,
    captionFits:text.left >= box.left - 1 && text.right <= box.right + 1 &&
     text.top >= photo.bottom - 1 && text.bottom <= box.bottom + 1}
  })
 })
 const firstSix = (await choices.allInnerTexts()).slice(0, 6).map(name => name.trim())
 assert.deepEqual(visible.map(card => card.name), firstSix, 'Six complete cards are visible before swiping')
 for (const card of visible) {
  assert.ok(Math.abs(card.top - visible[0].top) <= 1 && card.width >= 44 && card.height >= 44 &&
   card.photoVisible && card.captionFits, 'Complete portrait, caption and 44px touch target: ' + JSON.stringify(card))
 }
 for (const [id, name] of Object.entries(railNames[lang])) {
  const choice = rail.getByRole('button', {name, exact:true})
  assert.equal((await choice.innerText()).trim(), name)
  await choice.click()
  await page.locator('[data-my-coach-hero="' + id + '"] [data-my-coach-hero-start="' + id + '"]').waitFor()
  assert.equal(await choice.getAttribute('aria-pressed'), 'true')
  assert.equal(await rail.locator('button[aria-pressed="true"]').count(), 1)
 }
}

for(const engine of [chromium,webkit]){
 const browser=await engine.launch()
 try{
  for(const [lang,width,height] of [['ru',320,568],['en',320,660],['en',390,660],['en',390,844],['ru',390,844],['es',430,700]]){
   const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'})
   try{
    const page=await ctx.newPage()
    await page.route('**/api/app/bootstrap?view=portrait',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({account:{id:'12345678-1234-4234-8234-123456789012',onboardingState:'active'},results:[],runs:[],requests:[],consents:[],services:[]})}))
    await page.route('**/api/app/clarity-course/clock',route=>{assert.equal(route.request().headers()['x-hh-account-id'],'12345678-1234-4234-8234-123456789012');return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({clock:{currentDay:1,complete:false,days:[{day:1,status:'paused',elapsedMs:816000,remainingMs:384000},{day:2,status:'not_started',elapsedMs:0,remainingMs:1200000},{day:3,status:'not_started',elapsedMs:0,remainingMs:1200000}]}})})})
    await page.goto(origin+(lang==='en'?'/':'/'+lang),{waitUntil:'domcontentloaded'})
    await verifyMyCoachHome(page,lang)
    const landingFilters=page.locator('[data-my-coach-landing-kind-switch]')
    const landingMode=mode=>landingFilters.locator('[data-my-coach-landing-mode="'+mode+'"]')
    await landingFilters.waitFor()
    await page.waitForFunction(() => parseFloat(document.body.style.getPropertyValue('--hh-unified-nav-height')) > 0)
    // Independent direct page load: no scrollIntoView, picker click or focus first.
    await page.goto(origin+'/'+lang+'/my-coach',{waitUntil:'domcontentloaded'})
    await landingFilters.waitFor()
    await page.waitForFunction(() => parseFloat(document.body.style.getPropertyValue('--hh-unified-nav-height')) > 0)
    const compact=await assertCoachFirstFold(page,'direct cold load '+lang+' '+width+'x'+height)
    if(width===390&&height===660){
     await page.setViewportSize({width,height:844})
     const expanded=await assertCoachFirstFold(page,'expanded viewport')
     assert.ok(expanded.heroHeight>compact.heroHeight,'hero grows when more viewport is available')
     await page.setViewportSize({width,height})
     const restored=await assertCoachFirstFold(page,'compact viewport restored')
     assert.ok(Math.abs(restored.heroHeight-compact.heroHeight)<=2,'hero returns to the compact size')
    }
    assert.equal(await landingMode('all').getAttribute('aria-pressed'),'true')
    assert.ok(await page.locator('header select').isVisible())
    assert.ok(await page.getByRole('button',{name:'iHelp',exact:true}).isVisible())
    assert.ok(await landingFilters.evaluate(el=>{
     const heading=document.getElementById('my-coach-heading').getBoundingClientRect()
     const group=el.getBoundingClientRect()
     return heading.right<=group.left&&group.right<=innerWidth&&Math.abs((heading.top+heading.bottom-group.top-group.bottom)/2)<2&&document.documentElement.scrollWidth<=innerWidth+1
    }))
    await landingMode('ai').click()
    assert.equal(await landingMode('ai').getAttribute('aria-pressed'),'true')
    assert.equal(await page.locator('[data-my-coach-mode="ai"]').getAttribute('aria-pressed'),'true')
    assert.ok(await page.locator('[data-my-coach-hero]').isVisible())
    assert.ok(!(await page.locator('[data-my-coach-real-people]').isVisible()))
    await landingMode('human').click()
    assert.equal(await landingMode('human').getAttribute('aria-pressed'),'true')
    assert.equal(await page.locator('[data-my-coach-hero]').count(),0)
    assert.ok(await page.locator('[data-my-coach-human-card]').isVisible())
    await landingMode('all').click()
    assert.equal(await landingMode('all').getAttribute('aria-pressed'),'true')
    assert.ok(await page.locator('[data-my-coach-hero]').isVisible())
    assert.ok(await page.locator('[data-my-coach-real-people]').isVisible())
    assert.equal(await page.locator('[data-my-coach-free-course]').count(),0)
    const programs=page.locator('[data-my-coach-program-details]')
    assert.equal(await programs.innerText(),({en:'Express Relax',ru:'Экспресс-релакс',es:'Relax exprés'})[lang])
    assert.equal(await page.locator('[data-my-coach-selected-course-details]').getAttribute('href'),'/'+lang+'/my-coach/programs/express-relax')
    assert.equal(await programs.getAttribute('aria-expanded'),'false')
    assert.ok(await page.locator('[data-my-coach-hero]').evaluate(hero=>{
     const b=hero.previousElementSibling?.querySelector('[data-my-coach-program-details]')
     const talk=hero.querySelector('[data-my-coach-hero-start]')
     const media=hero.querySelector('[data-coach-motion-context="hero"]')
     if(!b||!talk||!media)return false
     const h=hero.getBoundingClientRect(),y=b.getBoundingClientRect(),t=talk.getBoundingClientRect(),m=media.getBoundingClientRect()
     return getComputedStyle(b).flexDirection==='row'&&y.height>=44&&y.height<=60&&y.width>y.height*2&&t.bottom<h.bottom-5&&y.bottom<=h.top+1&&y.bottom<=document.querySelector('[data-my-coach-rail]').getBoundingClientRect().top&&m.width>=h.width-3&&m.height>=h.height-3
    }), 'single compact horizontal programs action above full-width hero')
    await assertCoachFirstFold(page,'after filter changes '+lang+' '+width+'x'+height)
    await page.screenshot({path:out+'/landing-'+engine.name()+'-'+lang+'-'+width+'x'+height+'.png'})
    await verifyCoachPicker(page,lang)
    const selectedCoach=await page.locator('[data-my-coach-hero]').getAttribute('data-my-coach-hero')
    const coachQuery=selectedCoach==='mira'?'':'?coach='+selectedCoach
    await page.evaluate(()=>window.scrollTo(0,0))
    const hero=page.locator('[data-my-coach-hero]')
    const before=await hero.boundingBox()
    await programs.click()
    const options=page.locator('[data-my-coach-course-option]')
    const courseIds=['express-relax','basic-coaching','dreams-coaching','bright-mind-coaching','advanced-anti-stress','personality-assessment']
    assert.deepEqual(await options.evaluateAll(entries=>entries.map(entry=>entry.dataset.myCoachCourseOption)),courseIds)
    assert.equal(await programs.getAttribute('aria-expanded'),'true')
    const after=await hero.boundingBox()
    assert.ok(['x','y','width','height'].every(key=>Math.abs(before[key]-after[key])<2),'opening does not shift or resize portrait')
    const overlay=await page.locator('#my-coach-course-options').boundingBox()
    assert.ok(overlay.y<after.y+after.height&&overlay.y+overlay.height>after.y&&overlay.width>=after.width-4,'menu overlays the full portrait width')
    for(const id of courseIds){
     const row=options.locator('[data-course-row-actions]').filter({has:page.locator('[data-my-coach-course-choose="'+id+'"]')})
     const join=row.locator('[data-my-coach-course-choose="'+id+'"]'),detail=row.locator('[data-my-coach-course-details="'+id+'"]')
     assert.equal(await detail.getAttribute('href'),'/'+lang+'/my-coach/programs/'+id+coachQuery)
     assert.match(await join.innerText(),({en:/Join/,ru:/Начать/,es:/Unirse/})[lang])
     assert.ok(await row.evaluate(el=>{const a=el.children[0].getBoundingClientRect(),b=el.children[1].getBoundingClientRect();return a.bottom<=b.top+1&&Math.abs(a.left-b.left)<2&&Math.abs(a.width-b.width)<2&&a.height>=44&&b.height>=44}))

    }
    for(const id of ['express-relax']){
     const price=options.locator('[data-my-coach-course-option="'+id+'"] [data-coach-promotional-price]')
     assert.equal(await price.count(),1,'introductory price retained for '+id)
     assert.match(await price.innerText(),/99/)
    }
    const originalURL=page.url()
    await page.locator('[data-my-coach-course-choose="basic-coaching"]').click()
    assert.equal(page.url(),originalURL)
    assert.equal(await programs.innerText(),({en:'Basic Coaching',ru:'Базовый коучинг',es:'Coaching básico'})[lang])
    await programs.click()
    await page.locator('[data-my-coach-course-choose="advanced-anti-stress"]').click()
    assert.equal(await programs.getAttribute('aria-expanded'),'false')
    assert.equal(page.url(),originalURL)
    assert.equal(await page.locator('[data-my-coach-selected-course-details]').getAttribute('href'),'/'+lang+'/my-coach/programs/advanced-anti-stress'+coachQuery)
    await programs.click()
    assert.equal(await page.locator('[data-my-coach-course-choose="advanced-anti-stress"]').getAttribute('aria-pressed'),'true')
    await page.keyboard.press('Escape')
    assert.equal(await programs.getAttribute('aria-expanded'),'false')
    await page.goto(origin+'/'+lang+'/my-coach/programs'+coachQuery,{waitUntil:'domcontentloaded'})
    const cards=page.locator('[data-coach-comparison-program]')
    // Professional Discovery is a standalone programme in the comparison, not a coach menu option.
    assert.deepEqual(await cards.evaluateAll(entries=>entries.map(entry=>entry.dataset.coachComparisonProgram)),[...courseIds,'professional-discovery'])
    for(const id of courseIds){
     const link=cards.locator('[data-coach-comparison-launch="'+id+'"]')
     assert.equal(await link.getAttribute('href'),'/'+lang+'/my-coach/programs/'+id+coachQuery)
     assert.ok(await link.isVisible())
    }
    const businessCard=page.locator('[data-coach-comparison-program="professional-discovery"]')
    assert.equal(await businessCard.count(),1)
    assert.ok((await businessCard.innerText()).includes(({ru:'Бизнес-эффективность',en:'Business Effectiveness',es:'Eficacia empresarial'})[lang]))
    const businessCourse=businessCard.locator('[data-business-testing-entry]')
    assert.equal(await businessCourse.getAttribute('href'),'/'+lang+'/app/daybook/courses/business-efficiency')
    assert.ok(await businessCourse.isVisible())
    const employeeEntry=businessCard.locator('[data-professional-discovery-entry]'),employerEntry=businessCard.locator('[data-business-conditions-entry]')
    assert.equal(await employeeEntry.getAttribute('href'),'/'+lang+'/my-coach/programs/professional-discovery')
    assert.equal(await employerEntry.getAttribute('href'),'/'+lang+'/my-coach/programs/professional-discovery/organization')
    assert.ok(await employeeEntry.isVisible())
    assert.ok(await employerEntry.isVisible())
    assert.equal(await page.locator('[data-hh-unified-dock] [data-unified-dock-item="coach"]').getAttribute('aria-current'),'page')
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
    await page.screenshot({path:out+'/'+engine.name()+'-'+lang+'-'+width+'.png',fullPage:true})
    await cards.locator('[data-coach-comparison-launch="bright-mind-coaching"]').click()
    await page.waitForURL('**/'+lang+'/my-coach/programs/bright-mind-coaching'+coachQuery)
    await page.locator('[data-bright-selected="tao"]').waitFor()
    assert.equal(await page.locator('[data-bright-mind-v2]').count(),1)
    assert.equal(await page.locator('[data-course-session-details] details').count(),4)
    const firstBrightLesson=page.locator('#course-session-bright_tao_01 details')
    await firstBrightLesson.locator('summary').click()
    assert.equal(await firstBrightLesson.getAttribute('open'),'')
    await firstBrightLesson.locator('summary').click()
    assert.equal(await firstBrightLesson.getAttribute('open'),null)
    assert.equal(await page.locator('[data-bright-profile-example] tbody tr').count(),6)
    assert.equal(await page.locator('[data-bright-mind-book]').count(),1)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Bright Mind v2 must fit viewport')

    assert.equal(await page.locator('[data-bright-tradition]').count(),5)
    assert.equal(await page.locator('[data-course-session-details] li').count(),4)
    assert.equal(await page.locator('[data-bright-mind-timeline] li').count(),6)
    assert.equal(await page.locator('[data-bright-tradition][data-planned="true"]').count(),2)
    assert.equal(await page.locator('[data-course-landing-start]').count(),0)
    await page.locator('[data-bright-tradition="olympus"]').click()
    await page.locator('[data-bright-selected="olympus"]').waitFor()
    assert.equal(await page.locator('#course-session-bright_olympus_01').count(),1)
    assert.equal(await page.locator('#course-session-bright_tao_01').count(),0)
    await page.locator('[data-bright-tradition="kemet"]').click()
    await page.locator('[data-bright-selected="kemet"]').waitFor()
    assert.equal(await page.locator('#course-session-bright_kemet_01').count(),1)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
    await page.goto(origin+'/'+lang+'/my-coach/programs'+coachQuery,{waitUntil:'domcontentloaded'})
    await cards.locator('[data-coach-comparison-launch="basic-coaching"]').click()
    await page.waitForURL('**/'+lang+'/my-coach/programs/basic-coaching'+coachQuery)
    await page.locator('[data-coach-course-launch="basic-coaching"]').waitFor()
    await assertCourseFirstFold(page,'basic-coaching '+lang+' '+width+'x'+height)
    await page.screenshot({path:out+'/basic-coaching-'+engine.name()+'-'+lang+'-'+width+'x'+height+'.png'})
    assert.match(await page.locator('[data-course-landing-start]').first().getAttribute('href'),/clarityDay=1/)
    for(const [id,count,minutes,price] of [['express-relax',7,5,null],['dreams-coaching',6,20,null],['advanced-anti-stress',8,20,20],['personality-assessment',16,null,null]]){
     await page.goto(origin+'/'+lang+'/my-coach/programs/'+id+coachQuery,{waitUntil:'domcontentloaded'})
     const view=page.locator('[data-coach-course-launch="'+id+'"]')
     await view.waitFor()
     if(id==='express-relax'){
      assert.equal(await view.locator('h1').innerText(),({en:'Express Relax',ru:'Экспресс-релакс',es:'Relax exprés'})[lang])
      const expected=await view.locator('[data-express-relax-coach="'+selectedCoach+'"]').count()?selectedCoach:'mira'
      for(const selector of ['[data-course-landing-start]','[data-express-landing-finish] a']){
       const url=new URL(await view.locator(selector).getAttribute('href'),origin)
       assert.equal(url.searchParams.get('coach'),expected)
       assert.equal(url.searchParams.get('expressRelax'),expected)
      }
     }
     if(id!=='personality-assessment'){
      await assertCourseFirstFold(page,id+' '+lang+' '+width+'x'+height)
      await page.screenshot({path:out+'/'+id+'-'+engine.name()+'-'+lang+'-'+width+'x'+height+'.png'})
     }
     assert.equal(await view.locator('[data-course-count]').getAttribute('data-course-count'),String(count))
     assert.equal(await view.locator('[data-course-session-details] li').count(),count)
     if(minutes)assert.equal(await view.locator('[data-course-minutes]').getAttribute('data-course-minutes'),String(minutes))
     if(id==='dreams-coaching'){
      assert.match(await view.locator('[data-course-price]').innerText(),/Free|Бесплатно|Gratis/)
      assert.equal(await view.locator('[data-dreams-lesson]').count(),6)
     }
     if(price){assert.match(await view.locator('[data-course-price]').innerText(),new RegExp(String(price)));assert.equal(await view.locator('[data-course-landing-start]').count(),0)}
     if(id==='advanced-anti-stress'){
      await view.locator('[data-course-pace="relaxed-style"]').click()
      await view.locator('[data-course-pace="relaxed-style"][aria-current="page"]').waitFor()
      assert.equal(await view.locator('[data-course-minutes]').getAttribute('data-course-minutes'),'30')
      assert.match(await view.locator('[data-course-price]').innerText(),/30/)
      assert.equal(await view.locator('[data-course-session-details] li').count(),8)
      assert.match(await view.locator('[data-public-coach-timing] li').last().innerText(),/30:00/)
      await view.locator('[data-course-pace="standard"]').click()
      await view.locator('[data-course-pace="standard"][aria-current="page"]').waitFor()
      assert.equal(await view.locator('[data-course-minutes]').getAttribute('data-course-minutes'),'20')
     }
     if(id==='personality-assessment'){
      assert.equal(await view.locator('[data-course-module]').count(),4)
      assert.deepEqual(await view.locator('[data-course-module]').evaluateAll(groups=>groups.map(g=>g.querySelectorAll('li').length)),[4,4,4,4])
      assert.equal(await view.locator('[data-assessment-v13-lesson]').count(),16)
      assert.ok(await view.locator('[data-assessment-v13-about]').isVisible())
      const modules=view.locator('[data-course-module]')
      for(const moduleCard of await modules.all()){
       const summary=moduleCard.locator(':scope > summary')
       assert.ok(await summary.evaluate(el=>{const image=el.querySelector('img').getBoundingClientRect(),text=el.querySelector('span').getBoundingClientRect();return image.right<=text.left&&image.height>60&&el.getBoundingClientRect().height>=44}))
      }
      const first=view.locator('[data-assessment-v13-lesson="1"]')
      const programme=view.locator('[data-course-session-details]')
      assert.equal(await programme.locator('details').count(),4,'only modules may disclose content')
      assert.equal(await programme.locator('[data-assessment-v13-test]').count(),0,'individual test details must not be rendered')
      assert.equal(await programme.locator('[data-assessment-v13-lesson] summary').count(),0)
      assert.deepEqual(await modules.evaluateAll(groups=>groups.map(group=>group.open)),[false,false,false,false],'all modules start collapsed')
      assert.equal(await first.isVisible(),false)
      await modules.first().locator(':scope > summary').click()
      await first.waitFor({state:'visible'})
      assert.equal(await modules.first().evaluate(el=>el.open),true)
      assert.ok(await first.locator('div').first().evaluate(el=>el.getBoundingClientRect().height>=44))
      assert.equal(await first.getByRole('link').getAttribute('href'),'/'+lang+'/app/daybook/self-discovery?version=13&lesson=1')
      await modules.first().locator(':scope > summary').click()
      await first.waitFor({state:'hidden'})
      assert.equal(await modules.first().evaluate(el=>el.open),false)
      assert.ok(await view.locator('[data-course-landing-hero]').evaluate(el=>el.getBoundingClientRect().height<550),'compact hero must not consume multiple screens')
      assert.ok(await modules.nth(2).locator(':scope > summary').evaluate(el=>el.getBoundingClientRect().height<=120),'collapsed module must remain compact')
      const second=view.locator('[data-course-module="2"]')
      await second.locator(':scope > summary').click()
      await second.locator('[data-assessment-v13-lesson="5"]').waitFor({state:'visible'})
      assert.equal(await second.evaluate(el=>el.open),true)
      assert.equal(await view.locator('[data-course-landing-start]').getAttribute('href'),'/'+lang+'/app/daybook/self-discovery?version=13')
      assert.equal(await view.locator('[data-assessment-v13-hub]').getAttribute('href'),'/'+lang+'/app/daybook/self-discovery?version=13')
     }
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id+' landing must fit viewport')
    }
    await page.goto(origin+'/'+lang+'/my-coach/programs/clarity'+coachQuery,{waitUntil:'domcontentloaded'})
    await page.waitForURL('**/'+lang+'/my-coach/programs/clarity'+coachQuery)
    const launch=page.locator('[data-coach-course-launch="clarity"]')
    await launch.waitFor()
    assert.ok(await launch.locator('[data-course-landing-hero]').evaluate(hero=>{
     const background=getComputedStyle(hero).backgroundImage
     const hints=document.querySelectorAll('link[rel="preload"][as="image"][fetchpriority="high"]')
     return [...hints].filter(link=>background.includes(link.href)).length===1
    }),'Clarity should preload the displayed header background exactly once')
    assert.equal(await page.locator('[data-sitewide-personal-review-banner]').count(),0)
    const daybook=launch.locator('[data-course-daybook]')
    assert.equal(await daybook.getAttribute('href'),'/'+lang+'/app/daybook?program=clarity')
    assert.equal(await daybook.innerText(),({en:'My Daybook',ru:'Мой дневник',es:'Mi diario'})[lang])
    assert.ok(await launch.locator('[data-course-nav]').evaluate(nav=>{const [left,right]=nav.querySelectorAll('a');const a=left.getBoundingClientRect(),b=right.getBoundingClientRect();const l=getComputedStyle(left),r=getComputedStyle(right);return Math.abs(a.y-b.y)<1&&a.right<=b.left&&b.right<=innerWidth&&l.font===r.font&&r.borderTopWidth==='0px'}))
    assert.equal(await launch.locator('[data-my-coach-hero]').getAttribute('data-my-coach-hero'),selectedCoach)
    const merlin=launch.locator('[data-course-coach-choice="merlin"]')
    await merlin.click()
    assert.equal(await launch.locator('[data-my-coach-hero]').getAttribute('data-my-coach-hero'),'merlin')
    assert.equal(await merlin.getAttribute('aria-pressed'),'true')
    assert.equal(await launch.locator('[data-course-greeting-start]').getAttribute('data-course-selected-coach'),'merlin')
    assert.equal(await launch.locator('[data-course-session-details] li').count(),3)
    await launch.locator('[data-course-session-progress="68"]').waitFor()
    await launch.locator('[data-course-all-coaches]').click()
    const directory=launch.locator('[data-course-coach-directory]')
    await directory.waitFor()
    assert.equal(await directory.locator('[data-course-directory-coach]').count(),8)
    await directory.locator('[data-course-coach-filter]').selectOption('creativity')
    assert.equal(await directory.locator('[data-course-directory-coach="genie"]').count(),1)
    await directory.locator('[data-course-directory-coach="genie"] [aria-expanded]').click()
    assert.equal(await directory.locator('[data-course-directory-coach="genie"] [aria-expanded]').getAttribute('aria-expanded'),'true')
    await page.screenshot({path:out+'/directory-'+engine.name()+'-'+lang+'-'+width+'.png',fullPage:true})
    await directory.locator('[data-course-directory-select="genie"]').click()
    await directory.waitFor({state:'detached'})
    assert.equal(await launch.locator('[data-my-coach-hero]').getAttribute('data-my-coach-hero'),'genie')
    assert.equal(await launch.locator('[data-course-greeting-start]').getAttribute('data-course-selected-coach'),'genie')
    assert.equal(await launch.locator('[data-course-session-progress]').getAttribute('data-course-session-progress'),'68')
    await launch.locator('[data-course-all-coaches]').click()
    await directory.waitFor()
    await page.keyboard.press('Escape')
    await directory.waitFor({state:'detached'})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
    await page.screenshot({path:out+'/launch-'+engine.name()+'-'+lang+'-'+width+'.png',fullPage:true})
    // Course CTA must open the existing cinematic greeting, not Daybook.
    // The explicit Daybook link remains separate; intercept its destination.
    await page.route('**/'+lang+'/app/daybook?program=clarity',route=>route.fulfill({status:200,contentType:'text/html',body:'<p>synthetic destination</p>'}))
    await launch.locator('[data-course-greeting-start]').click()
    await page.waitForURL('**/'+lang+'/coaching/sessions?**clarityDay=1')
    const selectedGate=page.locator('[data-my-coach-greeting-gate="genie"]')
    await selectedGate.waitFor()
    assert.equal(await selectedGate.getAttribute('data-greeting-phase'),'preview')
    assert.equal(await selectedGate.locator('[data-coach-greeting-course]').getAttribute('data-coach-greeting-course'),'clarity')
    assert.equal(await selectedGate.locator('[data-clarity-start]').count(),0)
    assert.equal(await page.locator('[data-sitewide-personal-review-banner]').count(),0)
    await page.goto(origin+'/'+lang+'/my-coach/programs/clarity',{waitUntil:'domcontentloaded'})
    await page.locator('[data-course-daybook]').click()
    await page.waitForURL('**/'+lang+'/app/daybook?program=clarity')
    // Actual pre-dialogue route. A local twelve-second PCM fixture supplies only
    // a synthetic greeting; no real provider, voice grant or account writes.
    const pcm=Buffer.alloc(44+12*8000*2)
    pcm.write('RIFF',0);pcm.writeUInt32LE(pcm.length-8,4);pcm.write('WAVEfmt ',8);pcm.writeUInt32LE(16,16);pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(1,22);pcm.writeUInt32LE(8000,24);pcm.writeUInt32LE(16000,28);pcm.writeUInt16LE(2,32);pcm.writeUInt16LE(16,34);pcm.write('data',36);pcm.writeUInt32LE(pcm.length-44,40)
    await page.route('**/api/coaching/intro/**',route=>route.fulfill({status:200,contentType:'audio/wav',body:pcm}))
    // Hold the application scripts so the real server-rendered first frame is observable.
    let releaseScripts
    const scriptsReady = new Promise(resolve => { releaseScripts = resolve })
    const chunkPattern = '**/_next/static/chunks/**'
    const holdScripts = async route => {
      if (route.request().resourceType() === 'script') await scriptsReady
      await route.continue()
    }
    await page.route(chunkPattern, holdScripts)
    const gate=page.locator('[data-my-coach-greeting-gate]')
    const play=gate.locator('[data-coach-greeting-play]')
    try {
      await page.goto(origin+'/'+lang+'/coaching/sessions?coach=merlin&greetingProgram=clarity',{waitUntil:'commit'})
      await play.waitFor({state:'attached'})
      assert.ok(await play.isDisabled(), 'Server-rendered Play must not discard an early tap')
      assert.ok((await play.textContent()).trim(), 'Show a loading label until Play is ready')
      assert.ok(await gate.locator('[data-coach-greeting-replay]').isDisabled())
      assert.ok(await gate.locator('[data-coach-greeting-player] button').first().isDisabled())
    } finally {
      releaseScripts()
      await page.unroute(chunkPattern,holdScripts)
    }
    await gate.waitFor()
    await page.waitForFunction(() => document.querySelector('[data-coach-greeting-play]')?.disabled === false)
    assert.equal(await gate.getAttribute('data-greeting-phase'),'preview')
    assert.equal(await gate.locator('[data-coach-greeting-live-start]:visible,[data-coach-greeting-relax]:visible').count(),0)
    assert.ok(await gate.locator('[data-coach-greeting-tiles]').isVisible())
    assert.ok(await gate.locator('[data-coach-greeting-player]').isVisible())
    await gate.locator('[data-coach-greeting-course-next]').click()
    assert.equal(await gate.locator('[data-coach-greeting-course]').getAttribute('data-coach-greeting-course'),'goal')
    assert.equal(await gate.getAttribute('data-my-coach-greeting-gate'),'merlin')
    await gate.locator('[data-coach-greeting-course-previous]').click()
    const beforePlayback=await gate.locator('[data-coach-greeting-cinema]').boundingBox()
    await gate.locator('[data-coach-greeting-play]').click()
    await page.locator('[data-greeting-phase="playing"]').waitFor()
    await page.waitForFunction(()=>Number(document.querySelector('[data-coach-greeting-player] input')?.value)>=2)
    assert.equal(await gate.locator('[data-coach-greeting-live-start]').isVisible(),false)
    await gate.locator('[data-coach-greeting-live-start]').waitFor({timeout:20000})
    assert.ok(Number(await gate.locator('[data-coach-greeting-player] input').inputValue())>=8)
    const afterReveal=await gate.locator('[data-coach-greeting-cinema]').boundingBox()
    assert.ok(Math.abs(beforePlayback.height-afterReveal.height)<=1&&Math.abs(beforePlayback.width-afterReveal.width)<=1,'Action reveal must not resize the cinema')
    const meet = gate.locator('[data-coach-greeting-quick-stack] [data-coach-greeting-acquaintance]')
    await meet.waitFor()
    const meetBox = await meet.boundingBox()
    const startBox = await gate.locator('[data-coach-greeting-live-start]').boundingBox()
    assert.ok(meetBox.height>=44 && startBox.height>=44)
    assert.ok(meetBox.x>=0 && meetBox.x+meetBox.width<=startBox.x && startBox.x+startBox.width<=width)
    const relaxBox=await gate.locator('[data-coach-greeting-quick-stack] [data-coach-greeting-relax]').boundingBox()
    assert.ok(relaxBox&&relaxBox.height>=44&&relaxBox.y>=meetBox.y+meetBox.height)
    assert.ok(Math.abs(relaxBox.y+relaxBox.height-startBox.y-startBox.height)<=1)
    assert.equal(await gate.getAttribute('data-greeting-phase'),'playing')
    assert.equal(await gate.locator('[data-coach-greeting-live-start]').getAttribute('type'),'button')
    assert.equal(await gate.locator('[data-coach-greeting-live-start]').getAttribute('href'),null)
    assert.ok(await gate.locator('[data-coach-greeting-tiles]').isVisible())
    await page.locator('[data-greeting-phase="complete"]').waitFor({timeout:15000})
    assert.ok(await gate.locator('[data-coach-greeting-live-start]').isVisible())
    await page.screenshot({path:out+'/greeting-'+engine.name()+'-'+lang+'-'+width+'.png',fullPage:true})
    await gate.locator('[data-coach-greeting-replay]').click()
    assert.ok(await gate.locator('[data-coach-greeting-live-start]').isVisible())
    await gate.locator('[data-coach-greeting-course-next]').click()
    await gate.locator('[data-coach-greeting-next]').click()
    await page.waitForURL('**/coaching/sessions?**greetingProgram=goal')
    await page.locator('[data-my-coach-greeting-gate]:not([data-my-coach-greeting-gate="merlin"])').waitFor()
    assert.equal(await gate.locator('[data-coach-greeting-course]').getAttribute('data-coach-greeting-course'),'goal')
    assert.equal(await gate.getAttribute('data-greeting-phase'),'preview')
    assert.equal(await gate.locator('[data-coach-greeting-live-start]:visible,[data-coach-greeting-relax]:visible').count(),0)
   }finally{await ctx.close()}
  }
 }finally{await browser.close()}
}
