// Synthetic guest and signed-in browser acceptance for the same Work/My Space
// mobile hierarchy as Live. Never uses private profile/health/real-account data.
// Browser screenshots/overlays are visual evidence only when this script runs.
import assert from 'node:assert/strict'
import {guideText,guideTag} from '../lib/app/daybook-guide.mjs'
import {verifyCoachDraftOutboxStorage} from './verify-coach-draft-outbox-browser.mjs'
import { createRequire } from 'node:module'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
const require = createRequire(import.meta.url)
const { chromium, webkit } = require(process.env.HH_PLAYWRIGHT_PACKAGE || 'playwright')
const origin = process.env.HH_PRACTICE_QA_ORIGIN || 'http://127.0.0.1:3119'
if (!/^http:\/\/(?:127\.0\.0\.1|localhost):\d+$/.test(origin)) throw Error('Synthetic browser test requires loopback')
const out = 'artifacts/practice-visual'
await mkdir(out, { recursive:true })

const bootstrap = {
  account:{id:'synthetic-practice-qa-account',onboardingState:'complete'},
  results:[],runs:[],requests:[],consents:[],services:[],
}
const practitioner = {
  practitioner:{profile:{displayName:''},draftProfile:{displayName:''}},
  services:[],requests:[],
}
const title={en:'Practitioner Profile',ru:'Профиль мастера',es:'Perfil profesional'}
const reply=(route,status,data)=>route.fulfill({
  status,contentType:'application/json',body:JSON.stringify(data),
})
const report=[]

const measure=page=>page.evaluate(()=>{
  const root=document.querySelector('[data-practice-showcase]')
  const el=selector=>root?.querySelector(selector)
  const rect=node=>{
    if(!node)return null
    const r=node.getBoundingClientRect()
    return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom}
  }
  const dock=document.querySelector('[data-hh-unified-dock]')
  return {
    viewport:document.documentElement.clientWidth,
    documentWidth:document.documentElement.scrollWidth,
    state:root?.dataset.authState,
    heading:el('[data-work-profile-scenic-hero] h1')?.textContent?.trim(),
    header:rect(el('[data-practice-workspace-heading]')),
    language:rect(el('[data-profile-language-switch]')),
    modes:rect(el('[data-profile-mode-switch]')),
    hero:rect(el('[data-work-profile-scenic-hero]')),
    service:rect(el('[data-work-primary-action="services"]')),
    grid:rect(el('[data-work-primary-grid]')),
    cards:[...root.querySelectorAll('[data-work-primary-grid] [data-work-card]')].map(rect),
    reports:rect(el('[data-work-card="reports"]')),
    account:rect(el('[data-work-account-actions]')),
    create:rect(el('[data-work-create-buttons]')),
    dock:rect(dock),
    dockPosition:dock?getComputedStyle(dock).position:'missing'
  }
})

// Real IndexedDB and WebCrypto; exact adapter source, synthetic origin only.
// Unused transport dependencies throw if called. No provider or real account.
async function verifyNativeOutboxStorage(browser,browserName){
  const prefix=origin+'/__hh_native_outbox_fixture/'
  const adapter=await readFile(new URL('../lib/coaching/native-journal-outbox.mjs',import.meta.url),'utf8')
  const contracts=await readFile(new URL('../lib/assessments/contracts.js',import.meta.url),'utf8')
  const routes=new Map([
    ['index.html',['text/html','<!doctype html><meta charset="utf-8"><title>Synthetic outbox QA</title>']],
    ['lib/coaching/native-journal-outbox.mjs',['text/javascript',adapter]],
    ['lib/assessments/contracts.js',['text/javascript',contracts]],
    ['lib/app/daybook-journal-contract.mjs',['text/javascript','export function journalWrite(){throw Error("Unexpected transport contract")}']],
    ['lib/app/daybook-journal-save.mjs',['text/javascript','export function createJournalSaver(){throw Error("Unexpected transport")}']],
    ['lib/coaching/native-session-continuity.mjs',['text/javascript','export function nativeContinuitySupported(){throw Error("Unexpected session admission")}']],
    ['lib/coaching/native-rehearsal-reviewed-save.mjs',['text/javascript','export function readNativeCheckpoint(){throw Error("Unexpected journal parser")}']],
  ])
  const context=await browser.newContext({serviceWorkers:'block'})
  try{
    await context.route('**/*',route=>{
      const url=route.request().url(),entry=url.startsWith(prefix)?routes.get(url.slice(prefix.length)):null
      return entry?route.fulfill({status:200,contentType:entry[0],body:entry[1]}):route.abort()
    })
    const page=await context.newPage()
    await page.goto(prefix+'index.html')
    const first=await page.evaluate(async()=>{
      const {browserNativeJournalOutbox}=await import('./lib/coaching/native-journal-outbox.mjs')
      const outbox=browserNativeJournalOutbox(),scope=JSON.stringify(['synthetic-owner','anti-stress','anti_stress_mini','mira','en','fixture',null])
      const draft={id:'11111111-1111-4111-8111-111111111111',revision:0,text:'Synthetic reviewed example only',tags:['native-practice']}
      const op=await outbox.stage(scope,draft),same=await outbox.stage(scope,draft)
      const privateBox=browserNativeJournalOutbox({purpose:'express-analysis-consented'}),privateScope=JSON.stringify(['hh-express-analysis-protocol-v1','synthetic-owner','mira','en'])
      const privateDraft={...draft,text:'Synthetic consented intake example',tags:['express-analysis']},privateOp=await privateBox.stage(privateScope,privateDraft)
      const privateDB=await new Promise((resolve,reject)=>{const r=indexedDB.open('hh-express-analysis-outbox-v1',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
      const privateRow=await new Promise((resolve,reject)=>{const r=privateDB.transaction('operations').objectStore('operations').get(privateOp.recordKey);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
      privateDB.close()
      const purposeIsolation=(await outbox.list(privateScope)).length===0&&(await privateBox.list(scope)).length===0&&(await privateBox.list('different-owner')).length===0
      const privateProtected=privateRow.cryptoKey.extractable===false&&privateRow.ciphertext instanceof ArrayBuffer&&!Object.hasOwn(privateRow,'draft')&&!Object.hasOwn(privateRow,'text')
      const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('hh-native-reviewed-outbox-v1',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
      const row=await new Promise((resolve,reject)=>{const r=db.transaction('operations').objectStore('operations').get(op.recordKey);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
      db.close()
      let rejected=false
      try{await outbox.stage(scope,{...draft,text:'Changed draft'})}catch(e){rejected=e.code==='NATIVE_OUTBOX_CONFLICT'}
      return {scope,draft,op,privateScope,privateOp,purposeIsolation,privateProtected,identical:same.operationId===op.operationId,rejected,keyProtected:row.cryptoKey.extractable===false,encrypted:row.ciphertext instanceof ArrayBuffer&&!Object.hasOwn(row,'draft')&&!Object.hasOwn(row,'text'),wrongOwner:(await outbox.list('different-owner')).length}
    })
    assert.ok(first.identical&&first.rejected&&first.keyProtected&&first.encrypted,browserName+': immutable encrypted operation')
    assert.equal(first.wrongOwner,0)
    assert.ok(first.purposeIsolation&&first.privateProtected,browserName+': separate encrypted consented intake namespace')
    await page.close()
    const restored=await context.newPage()
    await restored.goto(prefix+'index.html')
    const second=await restored.evaluate(async({scope,op,privateScope,privateOp})=>{
      const {browserNativeJournalOutbox}=await import('./lib/coaching/native-journal-outbox.mjs')
      const outbox=browserNativeJournalOutbox(),rows=await outbox.list(scope)
      let wrongReceipt=false
      try{await outbox.remove(scope,{...op,operationId:'22222222-2222-4222-8222-222222222222'})}catch(e){wrongReceipt=e.code==='NATIVE_OUTBOX_CONFLICT'}
      const retained=(await outbox.list(scope)).length
      await outbox.remove(scope,op)
      const privateBox=browserNativeJournalOutbox({purpose:'express-analysis-consented'}),privateRows=await privateBox.list(privateScope)
      await privateBox.remove(privateScope,privateOp)
      return {rows,wrongReceipt,retained,remaining:(await outbox.list(scope)).length,privateRows,privateRemaining:(await privateBox.list(privateScope)).length}
    },first)
    assert.deepEqual(second.rows,[first.op],browserName+': recovered exact operation in new document')
    assert.ok(second.wrongReceipt)
    assert.equal(second.retained,1);assert.equal(second.remaining,0)
    assert.deepEqual(second.privateRows,[first.privateOp],browserName+': recovered consented intake operation after reload')
    assert.equal(second.privateRemaining,0)
    return {label:browserName+' native encrypted outbox',ok:true,fixture:'real IndexedDB and WebCrypto; synthetic document reload; no provider'}
  }finally{await context.close()}
}

for(const browserType of [chromium,webkit]){
  const browser=await browserType.launch({headless:true})
  try{
    report.push(await verifyNativeOutboxStorage(browser,browserType.name()))
    report.push(await verifyCoachDraftOutboxStorage(browser,browserType.name(),origin))
    for(const locale of ['ru','en','es']){
      const cases=[
        ...[320,354,390,430].map(width=>({width,session:'guest',ready:false})),
        {width:390,session:'synthetic-signed',ready:false},
      ]
      if(locale==='ru')cases.push({width:390,session:'synthetic-signed',ready:true})
      for(const item of cases){
        const label=[browserType.name(),locale,item.width,item.session,item.ready?'ready':'home'].join('-')
        const page=await browser.newPage({
          viewport:{width:item.width,height:844},deviceScaleFactor:1,
          isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block',
        })
        const errors=[]
        page.on('pageerror',error=>errors.push(error.message))
        await page.route('**/api/app/**',async route=>{
          const path=new URL(route.request().url()).pathname
          if(path==='/api/app/auth/providers')
            return reply(route,200,{google:true,telegram:true})
          if(item.session==='guest')return reply(route,401,{error:'UNAUTHORIZED'})
          if(path==='/api/app/bootstrap')return reply(route,200,bootstrap)
          if(path==='/api/app/practice')return reply(route,200,practitioner)
          if(path==='/api/app/auth/contact-profile')return reply(route,200,{displayName:''})
          return reply(route,401,{error:'SYNTHETIC_FIXTURE_ONLY'})
        })
        try{
          const address=origin+'/'+locale+'/practice'+(item.ready?'?ready=service':'')
          const response=await page.goto(address,{waitUntil:'domcontentloaded',timeout:90000})
          assert.equal(response?.status(),200,label+' public Work page HTTP')
          const root=page.locator('[data-practice-showcase]')
          await root.waitFor({state:'visible',timeout:35000})
          const state=item.session==='guest'?'guest':'signed'
          await page.waitForFunction(expected=>document.querySelector('[data-practice-showcase]')?.dataset.authState===expected,
            state,{timeout:35000})
          await page.evaluate(async()=>{await document.fonts.ready})

          const g=await measure(page)
          assert.equal(g.state,state,label+' real auth-state distinction')
          assert.equal(g.heading,title[locale],label+' scenic Work heading')
          assert.equal(await root.locator('[data-master-network-heading],[data-master-mode-switch]').count(),0,
            label+' no legacy double master header')
          assert.equal(await root.locator('[data-profile-mode="work"]').getAttribute('aria-current'),
            'page',label+' Work active')
          assert.equal(await root.locator('[data-profile-mode="live"]').getAttribute('href'),
            '/'+locale+'/my-page#profile',label+' reversible Profile')
          assert.equal(await root.locator('[data-profile-mode="daybook"]').getAttribute('href'),
            '/'+locale+'/my-page#daybook',label+' reversible Daybook')
          assert.equal(await root.locator('[data-profile-mode-switch] a').count(),3,label+' three cabinet tabs')
          assert.equal(await root.locator('[data-work-home-link]').getAttribute('href'),
            '/'+locale,label+' public Holistic House wordmark')
          assert.equal(await root.locator('[data-work-primary-grid] button').count(),4,
            label+' four functional core cards')
          for(const key of ['requests','clients','courseList','materials'])
            assert.equal(await root.locator('[data-work-card="'+key+'"]').count(),1,label+' '+key)
          assert.equal(await root.locator('[data-work-card="reports"]').count(),1,label+' reports action')
          assert.equal(await root.locator('[data-work-create-buttons] > button').count(),4,
            label+' four visible creation shortcuts')
          assert.equal(await root.locator('[data-work-create-tools]').isVisible(),false,
            label+' additional creation types initially hidden')
          assert.equal(await root.locator('[data-work-more-tools]').getAttribute('open'),null,
            label+' secondary tool grid hidden by default')
          assert.equal(await root.locator('[data-work-create-tools] > button').count(),
            3,label+' three further creation types retained, six in total')
          assert.equal(await root.locator('[data-work-more-tools] [class*="offerRail"] > button').count(),
            6,label+' six category links retained')
          assert.equal(await root.locator('[data-work-my-page]').getAttribute('href'),
            '/'+locale+'/my-page',label+' personal page retained')
          assert.equal(await root.locator('[data-work-settings]').count(),1,
            label+' separate account settings retained')
          assert.equal(await root.locator('[data-legacy-practice-bottom-nav] button').count(),
            5,label+' original legacy editor nav retained')
          assert.equal(await root.locator('[data-legacy-practice-bottom-nav]').isVisible(),false,
            label+' legacy nav is visually hidden')
          const unifiedDock=page.locator('[data-hh-unified-dock]')
          await unifiedDock.waitFor({state:'visible',timeout:15000})
          assert.equal(await unifiedDock.locator('[data-unified-dock-item]').count(),7,
            label+' shared seven-button navigation retained')
          assert.equal(await unifiedDock.locator('[data-unified-dock-item="profile"]').getAttribute('aria-current'),
            'page',label+' Profile selected')
          const localeNav=root.locator('[data-practice-workspace-heading] [data-profile-language-switch]')
          assert.equal(await localeNav.locator('a').count(),3,label+' EN/RU/ES options')
          for(const language of ['ru','en','es'])
            assert.equal(await localeNav.locator('a[lang="'+language+'"]').getAttribute('href'),
              '/'+language+'/practice',label+' language route')
          for(const key of ['header','language','modes','hero','service','grid','reports','account','create','dock'])
            assert.ok(g[key]&&g[key].width>0,label+' missing region '+key+': '+JSON.stringify(g))
          assert.ok(g.header.bottom<=g.modes.y+4&&g.modes.bottom<=g.hero.y+4,
            label+' header → mode → scenic hero')
          assert.ok(g.hero.bottom<=g.grid.y+4&&g.grid.bottom<=g.reports.y+4,
            label+' scenic hero → four cards → reports')
          assert.ok(g.reports.bottom<=g.account.y+80&&g.account.bottom<=g.create.y+4,
            label+' reports → paired account cards → four creations')
          assert.ok(g.hero.height>=220&&g.hero.height<=370,label+' mobile hero size')
          assert.equal(g.cards.length,4,label+' measured cards')
          for(const item of g.cards)
            assert.ok(item.width>0&&item.x>=-3&&item.right<=g.viewport+3,
              label+' card clipped on phone')
          assert.ok(g.documentWidth<=g.viewport+3,
            label+' unexpected horizontal overflow: '+JSON.stringify(g))
          assert.equal(g.dockPosition,'fixed',label+' global dock fixed')
          assert.equal(await root.locator('[data-work-presentation-disclosure] [data-profile-video-hero]').count(),0,
            label+' no heavy player mounted on first paint')
          assert.equal(await root.locator('[data-work-presentation-disclosure] > button').isVisible(),
            false,label+' presentation stays inside collapsed secondary tools')
          if(item.width===390&&!item.ready){
            await page.screenshot({path:out+'/'+label+'.png',fullPage:false})
            await page.screenshot({path:out+'/'+label+'-full.png',fullPage:true})
          }
          if(item.ready){
            await page.waitForURL(url=>url.pathname==='/'+locale+'/practice'&&!url.search,{timeout:10000})
            assert.equal(await root.locator('[data-practice-after-google]').count(),0,
              label+' no post-OAuth displacement')
            await root.locator('[data-work-create-button="service"]').click()
            await page.waitForURL(url=>url.pathname==='/'+locale+'/app/practice'&&
              url.searchParams.get('panel')==='services'&&url.searchParams.get('create')==='1',
              {timeout:35000})
          }else if(item.session==='guest'&&item.width===390){
            await root.locator('[data-work-primary-action="services"]').click()
            const dialog=root.getByRole('dialog')
            await dialog.waitFor({state:'visible',timeout:5000})
            await dialog.getByRole('button',{name:/Telegram/i}).waitFor({state:'visible',timeout:5000})
            await dialog.locator('button').last().click()
            await dialog.waitFor({state:'hidden',timeout:5000})
            await root.locator('[data-work-card="requests"]').click()
            await dialog.waitFor({state:'visible',timeout:5000})
            await page.keyboard.press('Escape')
            await dialog.waitFor({state:'hidden',timeout:5000})
            await root.locator('[data-work-more-tools] > summary').click()
            const videoToggle=root.locator('[data-work-presentation-disclosure] > button')
            await videoToggle.click()
            const video=root.locator('[data-work-presentation-disclosure] [data-profile-video-hero]')
            await video.waitFor({state:'visible',timeout:15000})
            if(locale==='ru'||locale==='en'){
              const presentation=video.locator('[data-profile-presentation-locale]')
              assert.equal(await presentation.count(),1,label+' requested real presentation player')
              assert.equal(await presentation.getAttribute('data-profile-presentation-locale'),
                locale,label+' media locale aligned')
            }else{
              assert.equal(await video.locator('video').count(),1,label+' ES scenic fallback')
              assert.match(await video.locator('source').getAttribute('src'),
                /sun-autumn-hills\.mp4/,label+' real scenic source')
            }
            await videoToggle.click()
            assert.equal(await video.count(),0,label+' closed video unmounted')
            const targetLanguage=locale==='ru'?'en':'ru'
            await localeNav.locator('summary').click()
            await localeNav.locator('a[lang="'+targetLanguage+'"]').click()
            await page.waitForURL(url=>url.pathname==='/'+targetLanguage+'/practice',{timeout:35000})
            assert.equal(await page.locator('[data-practice-showcase] [role="dialog"]:visible').count(),0,
              label+' guest language change does not require sign-in')
          }
          // Reuse the existing signed-in case for the personal cabinet.
          if(item.session==='synthetic-signed'&&!item.ready){
            const accountId='00000000-0000-4000-8000-000000000123',courseId='00000000-0000-4000-8000-000000000124',goalId='00000000-0000-4000-8000-000000000125',actionId='00000000-0000-4000-8000-000000000126'
            const journalEntries=[[1,1],[1,2],[1,3],[2,1]].map(([week,step],i)=>({
              id:'00000000-0000-4000-8000-000000000'+String(200+i),revision:1,kind:'note',locale:'en',timezone:'UTC',localDay:'2026-12-03',goalId,
              createdAt:'2026-12-03T12:00:00.000Z',updatedAt:'2026-12-03T12:00:00.000Z',
              tags:[guideTag('g2_'+week,1,'p'+step)],text:guideText({weekId:'g2_'+week,level:1,stepId:'p'+step,completed:true,answers:{answer:'Synthetic reflection'}})
            }))
            journalEntries.push({id:'00000000-0000-4000-8000-000000000210',revision:1,kind:'note',locale:'en',timezone:'UTC',localDay:'2026-12-03',goalId:null,
              createdAt:'2026-12-03T13:00:00.000Z',updatedAt:'2026-12-03T13:00:00.000Z',
              tags:['native-practice','relax-preferences','express-relax','express_relax_mira','express-relax-reviewed','relax-feedback-comfortable','relax-tension-v1','relax-topic-body'],
              text:'Synthetic Express note\nTension before: 7/10\nTension after: 3/10'})
            journalEntries.push({id:'00000000-0000-4000-8000-000000000211',revision:1,kind:'note',locale:'en',timezone:'UTC',localDay:'2026-12-03',goalId:null,createdAt:'2026-12-03T13:00:00.000Z',updatedAt:'2026-12-03T13:00:00.000Z',tags:['personal-progress-v1'],text:JSON.stringify({format:'hh-personal-progress-v1',type:'practice',coachId:'mira',minutes:null,usefulness:null})})
            await page.route('**/api/app/**',async route=>{
              const url=new URL(route.request().url()),path=url.pathname
              if(path==='/api/app/my-page')return reply(route,200,url.searchParams.get('view')==='courses'?{accountId,courses:[{key:'growth:'+courseId,kind:'growth',id:courseId,courseId:'anti-stress-skills',state:'active',done:1,total:14,percent:7}],partial:false}:{accountId,page:null,suggested:{name:'Synthetic Client',handle:'synthetic-client'},items:[],videos:[]})
              if(path==='/api/app/course/today')return reply(route,200,{courseId,cycle:{status:'active'},lesson:{id:'synthetic-lesson',title:'Synthetic course practice',durationMinutes:5},currentSession:null})
              if(path==='/api/app/clarity-course/runs')return reply(route,200,{runs:[],hasMore:false})
              if(path==='/api/app/coaching-life-plan')return reply(route,200,{goals:[{id:goalId,title:'Synthetic goal',status:'active'}],actions:[{id:actionId,goalId,description:'Synthetic confirmed action',status:'active',clientConfirmedAt:'2026-12-02T12:00:00Z',sourceReportId:'synthetic-report'}]})
              if(path==='/api/app/daybook-journal'){
                const method=route.request().method()
                if(method==='GET'&&url.searchParams.has('id')){
                  const entry=journalEntries.find(row=>row.id===url.searchParams.get('id'))
                  return entry?reply(route,200,{entry}):reply(route,404,{error:'NOT_FOUND'})
                }
                if(method==='POST'||method==='PATCH'){
                  const {operationId,...draft}=route.request().postDataJSON(),index=journalEntries.findIndex(row=>row.id===draft.id)
                  if((index<0?0:journalEntries[index].revision)!==draft.revision)return reply(route,409,{error:'REVISION_CONFLICT'})
                  const entry={...draft,revision:draft.revision+1,createdAt:'2026-12-03T14:00:00.000Z',updatedAt:'2026-12-03T14:00:00.000Z'}
                  if(index<0)journalEntries.push(entry);else journalEntries[index]=entry
                  return reply(route,200,{saved:true,entry})
                }
                return reply(route,200,{entries:journalEntries,nextCursor:null})
              }
              if(path==='/api/app/daybook-daily')return reply(route,200,{intention:{localDay:url.searchParams.get('day'),actionIds:[actionId]}})
              if(path==='/api/app/my-coach/protocol')return reply(route,200,{protocols:[]})
              if(path==='/api/app/my-coach/draft')return reply(route,200,{drafts:[]})
              if(path==='/api/app/bootstrap')return reply(route,200,{...bootstrap,account:{...bootstrap.account,id:accountId}})
              if(path==='/api/app/development-goals')return reply(route,200,{goals:{}})
              return reply(route,401,{error:'SYNTHETIC_FIXTURE_ONLY'})
            })
            await page.goto(origin+'/'+locale+'/my-page#daybook',{waitUntil:'domcontentloaded',timeout:90000})
            const hub=page.locator('[data-universal-my-page]'),daily=hub.locator('[data-my-page-daybook]')
            await daily.waitFor({state:'visible',timeout:35000})
            await daily.locator('[data-daybook-resume]').waitFor({state:'visible',timeout:35000})
            const select=daily.locator('[data-daybook-course-picker]')
            await select.click()
            assert.equal(await daily.locator('[data-daybook-course-choose="catalog:express-relax"]').getAttribute('aria-pressed'),'true',label+' Express is default, even with an owned goal')
            assert.equal(await daily.locator('[data-daybook-course-option="catalog:acquaintance"]').count(),0)
            assert.equal(await daily.locator('[data-daybook-course-details="catalog:clarity"]').getAttribute('href'),'/'+locale+'/my-coach/programs/clarity')
            await page.keyboard.press('Escape')
            const chooseCourse=async key=>{
              await select.click()
              await daily.locator('[data-daybook-course-choose="'+key+'"]').click()
              assert.equal(await select.getAttribute('aria-expanded'),'false')
            }
            const expressSessions=daily.locator('[data-daybook-session-navigation]')
            assert.equal(await expressSessions.locator('[data-daybook-session]').count(),7)
            assert.equal(await expressSessions.locator('[data-daybook-practice-check]').count(),7)
            assert.equal(await daily.locator('[data-daybook-personal-progress]').count(),0)
            assert.equal(await daily.locator('[data-daybook-reports]').getAttribute('href'),'/'+locale+'/app/daybook?program=express-relax&view=reports')
            assert.equal(await daily.locator('[data-daybook-task="exercise"]').count(),1)
            assert.equal(await daily.locator('[data-daybook-resources] a').count(),3)
            await expressSessions.locator('[data-daybook-session="1"][data-practices-complete="true"]').waitFor({state:'visible',timeout:35000})
            assert.equal(await expressSessions.locator('[data-daybook-session="2"]').getAttribute('aria-pressed'),'true')
            assert.equal(new URL(await daily.locator('[data-daybook-resume]').getAttribute('href'),origin).searchParams.get('expressRelax'),'harry')
            await daily.locator('[data-daybook-protocol]').click()
            const expressProtocol=daily.locator('[data-daybook-express-protocol]')
            await expressProtocol.waitFor({state:'visible'})
            assert.match(await expressProtocol.innerText(),/7\/10/)
            assert.match(await expressProtocol.innerText(),/3\/10/)
            assert.equal(new URL(await expressProtocol.locator('a').last().getAttribute('href'),origin).searchParams.get('expressSession'),'mira')
            await expressProtocol.locator('[data-protocol-correction-open]').click()
            const correction=expressProtocol.locator('[data-protocol-correction-editor]')
            await correction.locator('textarea').waitFor({state:'visible'})
            await correction.locator('textarea').fill('Synthetic correction')
            await correction.locator('button').click()
            await correction.locator('button').waitFor({state:'visible'})
            await correction.getByRole('status').filter({hasText:/Correction saved and verified|Корректировка сохранена и проверена|Corrección guardada y verificada/}).waitFor({state:'visible',timeout:10000})
            await daily.locator('[data-daybook-protocol]').click()
            await daily.locator('[data-daybook-protocol]').click()
            await expressProtocol.locator('[data-protocol-correction-open]').click()
            await correction.locator('textarea').waitFor({state:'visible'})
            assert.equal(await correction.locator('textarea').inputValue(),'Synthetic correction')
            await page.screenshot({path:out+'/daybook-express-'+label+'.png',fullPage:false})
            const onePractice=daily.locator('[data-daybook-task="exercise"]')
            assert.equal(await onePractice.count(),1,label+' one canonical practice link')
            assert.equal(await onePractice.getAttribute('href'),'/'+locale+'/app/daybook/practice/harry')
            const initialPracticeEvents=journalEntries.filter(r=>r.tags.includes('personal-progress-v1')).length
            await onePractice.click()
            const player=page.locator('[data-express-session-practice="harry"]')
            await player.waitFor({state:'visible',timeout:35000})
            assert.equal(await player.locator('[data-practice-slide]').getAttribute('data-practice-slide'),'1')
            assert.equal(await player.locator('[data-practice-previous]').isDisabled(),true)
            await player.locator('[data-practice-next]').click()
            await player.locator('[data-practice-slide="2"]').waitFor({state:'visible'})
            await player.locator('[data-practice-previous]').click()
            await player.locator('[data-practice-slide="1"]').waitFor({state:'visible'})
            await player.locator('[data-practice-stop]').click()
            await page.locator('[data-practice-phase="stopped"]').waitFor({state:'visible'})
            assert.equal(journalEntries.filter(r=>r.tags.includes('personal-progress-v1')).length,initialPracticeEvents)
            await player.locator('[data-practice-restart]').click()
            for(const step of [2,3]){await player.locator('[data-practice-next]').click();await player.locator('[data-practice-slide="'+step+'"]').waitFor({state:'visible'})}
            await page.screenshot({path:out+'/express-session-practice-'+label+'.png',fullPage:false})
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),label+' practice fits')
            await player.locator('[data-practice-next]').click()
            await page.locator('[data-practice-phase="finished"]').waitFor({state:'visible'})
            assert.equal(journalEntries.filter(r=>r.tags.includes('personal-progress-v1')).length,initialPracticeEvents)
            await player.locator('[data-practice-save]').click()
            await player.locator('[data-practice-saved]').waitFor({state:'visible',timeout:10000})
            const resultRows=journalEntries.filter(r=>r.tags.includes('personal-progress-v1'))
            assert.equal(resultRows.length,initialPracticeEvents+1)
            assert.deepEqual(JSON.parse(resultRows.at(-1).text),{format:'hh-personal-progress-v1',type:'practice',coachId:'harry',minutes:null,usefulness:null})
            assert.equal(resultRows.at(-1).revision,1)
            await player.locator('a.hh-design-primary-action').click()
            await daily.locator('[data-daybook-session="2"][data-practices-complete="true"]').waitFor({state:'visible',timeout:35000})

            await daily.locator('[data-daybook-reports]').click()
            const report=page.locator('[data-express-reports-screen]')
            await report.locator('[data-report-progress]').waitFor({state:'visible',timeout:35000})
            assert.equal(await report.locator('[data-report-gauge]').count(),3)
            assert.equal(await report.locator('[data-report-value="before"]').innerText(),'7/10')
            assert.equal(await report.locator('[data-report-value="now"]').innerText(),'3/10')
            assert.equal(await report.locator('[data-report-value="plan"]').innerText(),'—')
            await report.locator('[data-report-plan-edit] summary').click()
            await report.locator('[data-report-plan-input]').selectOption('0')
            await report.locator('[data-report-plan-save]').click()
            await report.locator('[data-report-value="plan"]').filter({hasText:'0/10'}).waitFor({state:'visible',timeout:10000})
            assert.equal(await report.locator('[data-report-value="plan"]').innerText(),'0/10')
            assert.equal(await report.locator('[data-report-method]').count(),7)
            assert.deepEqual(await report.locator('[data-report-section]').evaluateAll(els=>els.map(e=>e.dataset.reportSection)),['passport','recommendations','sessions'])
            assert.equal(await report.locator('[data-report-download]').count(),1)
            assert.equal(await report.locator('[data-report-download]').isEnabled(),true)
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+3),label+' reports fit mobile')
            await page.screenshot({path:out+'/daybook-reports-'+label+'.png',fullPage:false})
            await report.locator('header a').click()
            await daily.locator('[data-daybook-resume]').waitFor({state:'visible',timeout:35000})
            await chooseCourse('catalog:clarity')
            assert.equal(new URL(page.url()).pathname,'/'+locale+'/my-page',label+' selection stays in profile')
            assert.equal(await daily.locator('[data-daybook-resume]').getAttribute('href'),'/'+locale+'/my-coach/programs/clarity')
            await chooseCourse('growth:'+courseId)
            assert.equal(new URL(page.url()).pathname,'/'+locale+'/my-page',label+' owned selection stays in profile')
            assert.ok((await daily.locator('[data-daybook-resume]').getAttribute('href')).includes('courseId='+courseId+'&practice=today'),label+' exact resume route')
            await daily.locator('[data-daybook-task="homework"]').waitFor({state:'visible',timeout:35000})
            assert.ok((await daily.locator('[data-daybook-task="homework"]').getAttribute('href')).endsWith('goal='+goalId),label+' exact homework route')
            assert.equal(await hub.getAttribute('data-my-page-view'),'daybook')
            assert.ok((await daily.locator('[data-daybook-goal]').innerText()).includes('Synthetic goal'),label+' real selected goal')
            assert.equal(await daily.locator('button[data-daybook-choose-course]').count(),1,label+' in-profile course chooser')
            assert.equal(await daily.locator('[data-daybook-resources] a').count(),3,label+' three resource cards')
            for(const [id,route] of [['dao','/shamanica/guidance'],['video','/meditations'],['energy','/services/remote-energy-support']]){
              assert.equal(await daily.locator('[data-daybook-resource="'+id+'"]').getAttribute('href'),'/'+locale+route)
            }
            await daily.locator('[data-daybook-task="exercise"]').waitFor({state:'visible',timeout:35000})
            assert.equal(await daily.locator('[data-daybook-task="exercise"]').count(),1,label+' real exercise')
            assert.ok((await daily.locator('[data-daybook-task="exercise"]').innerText()).includes('Synthetic course practice'))
            const taskGeometry=await daily.locator('[data-daybook-task="exercise"]').evaluateAll(rows=>rows.map(row=>{
              const bounds=row.getBoundingClientRect();return {height:bounds.height,within:bounds.left>=0&&bounds.right<=document.documentElement.clientWidth+1}
            }))
            assert.ok(taskGeometry.every(x=>x.height>=43&&x.within),label+' all task controls fit and remain touch-sized')
            assert.ok(await daily.locator('[data-daybook-resources] a').evaluateAll(cards=>cards.every(card=>getComputedStyle(card).backgroundImage.includes('url('))),label+' resource artwork')
            assert.equal(await hub.locator('[data-profile-card="courses"]').isVisible(),false)
            assert.equal(await hub.locator('[data-profile-mode-switch] a').count(),3)
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+3))
            await page.screenshot({path:out+'/daybook-'+label+'.png',fullPage:false})
            await chooseCourse('goal:'+goalId)
            const sessions=daily.locator('[data-daybook-session-navigation]')
            await sessions.waitFor({state:'visible',timeout:35000})
            assert.equal(await sessions.locator('[data-daybook-session]').count(),8,label+' eight visible session choices')
            assert.equal(await sessions.locator('[data-daybook-session="2"]').getAttribute('aria-pressed'),'true',label+' resume first incomplete practice session')
            assert.equal(await daily.locator('[data-goal-practice]').count(),1)
            assert.equal(await daily.locator('[data-goal-practice="2"]').getAttribute('data-practice-complete'),'false')
            assert.equal(await daily.locator('[data-daybook-practice-progress]').innerText(),'1/3')
            assert.equal(await daily.locator('[data-daybook-protocol]').getAttribute('href'),'/'+(locale==='es'?'en':locale)+'/app/my-coaching-plan?tab=reports&goalSession=1')
            assert.equal(await daily.locator('[data-my-page-today] [data-daybook-choose-course]').count(),1)
            assert.deepEqual(await daily.locator('[data-daybook-primary-actions] a').evaluateAll(links=>links.map(a=>a.hasAttribute('data-daybook-protocol')?'protocol':'start')),['protocol','start'])
            assert.equal(await sessions.locator('[data-daybook-session="1"]').getAttribute('data-practices-complete'),'true')
            await page.screenshot({path:out+'/daybook-goal-'+label+'.png',fullPage:false})
            await sessions.locator('[data-daybook-next]').click()
            assert.equal(await daily.locator('[data-daybook-resume]').getAttribute('href'),'/'+locale+'/my-coach?goalCourse=goal_v2_3')
            assert.equal(await daily.locator('[data-daybook-protocol]').getAttribute('href'),'/'+(locale==='es'?'en':locale)+'/app/my-coaching-plan?tab=reports&goalSession=2')
            assert.equal(await daily.locator('[data-goal-practice]').count(),1)
            const practiceUrl=new URL(await daily.locator('[data-goal-practice="1"]').getAttribute('href'),origin)
            assert.equal(practiceUrl.searchParams.get('stage'),'3');assert.equal(practiceUrl.searchParams.get('step'),'1');assert.equal(practiceUrl.searchParams.get('goal'),goalId)
            await sessions.locator('[data-daybook-session-select]').selectOption('8')
            assert.equal(await sessions.locator('[data-daybook-next]').isDisabled(),true)
            await sessions.locator('[data-daybook-previous]').click()
            assert.equal(await sessions.locator('[data-daybook-session="7"]').getAttribute('aria-pressed'),'true')
            await sessions.locator('[data-daybook-session="1"]').click()
            assert.equal(await daily.locator('[data-daybook-practice-progress]').innerText(),'3/3')
            assert.equal(await daily.locator('[data-goal-practice][data-practice-complete="true"]').count(),1)
            assert.equal(await sessions.locator('[data-daybook-previous]').isDisabled(),true)
            assert.equal(await daily.locator('[data-daybook-protocol]').count(),0)
            // Preserve the actual document-width gate. On failure report only
            // layout geometry (no labels, form values, private notes or URLs).
            const firstSessionLayout=await page.evaluate(()=>{
              const root=document.documentElement,width=root.clientWidth,scroll=root.scrollWidth
              const overflow=scroll>width+3?[...document.querySelectorAll('*')].flatMap(node=>{
                const r=node.getBoundingClientRect()
                if(!r.width||!r.height||r.right<=width+3&&r.left>=-3)return []
                return [{tag:node.tagName.toLowerCase(),left:Math.round(r.left*10)/10,right:Math.round(r.right*10)/10,width:Math.round(r.width*10)/10,insideDaybook:Boolean(node.closest('[data-my-page-daybook]'))}]
              }).slice(0,20):[]
              return {width,scroll,overflow}
            })
            assert.ok(firstSessionLayout.scroll<=firstSessionLayout.width+3,label+' first-session document overflow '+JSON.stringify(firstSessionLayout))
            const firstSessionActions=await daily.locator('[data-daybook-primary-actions]').evaluate(node=>{
              const frame=node.getBoundingClientRect()
              return [...node.children].map(child=>{const r=child.getBoundingClientRect();return {height:r.height,within:r.left>=frame.left-1&&r.right<=frame.right+1}})
            })
            assert.equal(firstSessionActions.length,2,label+' retains both session actions')
            assert.ok(firstSessionActions.every(x=>x.within&&x.height>=43),label+' first-session controls fit and remain touch-sized')
            await chooseCourse('growth:'+courseId)
            assert.equal(await sessions.isVisible(),false,label+' selector does not leak into growth course')
            await hub.locator('[data-profile-mode="live"]').click()
            await hub.locator('[data-profile-card="courses"]').waitFor({state:'visible'})
            assert.equal(await daily.isVisible(),false)
            assert.equal(await hub.getAttribute('data-my-page-view'),'profile')
            await page.screenshot({path:out+'/profile-'+label+'.png',fullPage:false})
            await hub.locator('[data-profile-card="courses"]').click()
            await hub.locator('[data-my-page-courses]').waitFor({state:'visible'})
            await hub.locator('[data-my-page-course-key="growth:'+courseId+'"] button').first().click()
            assert.equal(await hub.locator('[data-my-course-resume]:visible').count(),1)
            await hub.locator('[data-profile-mode="daybook"]').click()
            await daily.locator('[data-daybook-task="journal"] a[href="#my-page-entry"]').click()
            await hub.locator('[data-my-page-private-feed] textarea').waitFor({state:'visible'})
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+3))
          }
          assert.deepEqual(errors,[],label+' no browser runtime exceptions')
          report.push({label,ok:true,geometry:g,fixture:'synthetic, no real OAuth or provider'})
        }catch(error){
          await page.screenshot({path:out+'/failure-'+label+'.png',fullPage:false}).catch(()=>{})
          throw new Error(label+': '+error.message,{cause:error})
        }finally{await page.close()}
      }
    }
  }finally{await browser.close()}
}
await writeFile(out+'/manifest.json',JSON.stringify({
  kind:'synthetic Work visual and route acceptance; not real auth/DB or physical Safari E2E',
  origin,cases:report,
},null,2)+'\n')
console.log('Work scenic dashboard, 4+6 actions and OAuth gate: '+report.length+' browser cases passed')
