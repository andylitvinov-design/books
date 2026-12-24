// Signed-in *synthetic* Messages UI only. No Google, production, customer data or real sends.
import assert from 'node:assert/strict'
import {verifyWrittenCoachMessenger} from './verify-written-coach-chat-browser.mjs'
import {createRequire} from 'node:module'
import {mkdir,writeFile} from 'node:fs/promises'
const require=createRequire(import.meta.url)
const {chromium,webkit}=require(process.env.HH_PLAYWRIGHT_PACKAGE||'playwright')
const origin=process.env.HH_MESSAGES_QA_ORIGIN||'http://127.0.0.1:3127'
if(!/^http:\/\/(?:127\.0\.0\.1|localhost):\d+$/.test(origin))
  throw new Error('Loopback browser environment only')
const dir='artifacts/messages-wellness'
await mkdir(dir,{recursive:true})
const accountId='11111111-1111-4111-8111-111111111111'
const orderId='22222222-2222-4222-8222-222222222222'
const requestId='33333333-3333-4333-8333-333333333333'
const crmThreadId='44444444-4444-4444-8444-444444444444'
const crmThread={
  id:crmThreadId,contactId:'55555555-5555-4555-8555-555555555555',
  name:'Synthetic Telegram Contact',channel:'telegram',lifecycle:'lead',
  unreadCount:11,needsReply:true,reply:{ok:true},lastInboundAt:'2026-10-28T11:33:00Z',
}

const synthetic={
  id:orderId,status:'in_progress',createdAt:'2026-10-27T14:02:00Z',
  practitionerName:'Test Practitioner',unread:1,serviceCopy:{
    ru:{title:'Тестовый разбор'},en:{title:'Synthetic review'},es:{title:'Revisión sintética'}},
  message:'Synthetic-only enquiry, no private data',durationMinutes:45,
}
const client={
  id:requestId,requestKind:'practice',contact:{displayName:'Synthetic Client'},
  createdAt:'2026-10-27T15:12:00Z',lastConversationAt:'2026-10-28T11:22:00Z',
  message:'Synthetic-only client enquiry',needsReply:true,newMessageCount:1,status:'requested',
}
const json=(route,status,body)=>route.fulfill({status,contentType:'application/json',
  headers:{'Cache-Control':'no-store'},body:JSON.stringify(body)})
async function intercept(page){
 await page.route('**/api/app/**',async route=>{
   const url=new URL(route.request().url()),path=url.pathname
   if(route.request().method()!=='GET')return json(route,403,{error:'SYNTHETIC_READ_ONLY'})
   if(path==='/api/app/session')
     return json(route,200,{authenticated:true,accountId})
   if(path==='/api/app/messages/my-orders')
     return json(route,200,{accountId,orders:[synthetic],hasPractice:true,hasMore:false})
   if(path==='/api/app/messages/requests')
     return json(route,200,url.searchParams.get('view')==='owner'
       ?{accountId,ownerMessenger:true}
       :{accountId,ownerMessenger:true,ownerAuthorized:true,hasPractice:true,
         requests:[client],businessEnquiries:[],services:[],freeExpressV2Enabled:false})
   if(path==='/api/app/crm/messenger')
     return json(route,200,{accountId,threads:[crmThread],
       messages:url.searchParams.has('thread')?[{
         id:'66666666-6666-4666-8666-666666666666',text:'Synthetic Telegram message',
         direction:'in',createdAt:'2026-10-28T11:33:00Z',status:'received',
       }]:[],followups:[],channels:[],nextThreadsCursor:null,nextMessagesCursor:null})
   if(path==='/api/app/direct-messages')
     return json(route,200,{accountId,threads:[]})
   if(path==='/api/app/practitioner-client-messages')
     return json(route,200,{requestId:url.searchParams.get('requestId'),actorRole:'client',
       canReply:true,canNote:false,unseenCount:0,messages:[],nextCursor:null})
   return json(route,401,{error:'SYNTHETIC_FIXTURE_ONLY'})
 })
}
const report=[]
const labels={
 ru:{orders:'Мои заказы',clients:'Мои клиенты',name:'Тестовый разбор'},
 en:{orders:'My orders',clients:'My clients',name:'Synthetic review'},
 es:{orders:'Mis pedidos',clients:'Mis clientes',name:'Revisión sintética'},
}
for(const browserType of [chromium,webkit]){
 const browser=await browserType.launch({headless:true})
 try{
  for(const locale of ['ru','en','es'])for(const width of [320,354,390,430]){
   const key=[browserType.name(),locale,width].join('-')
   const page=await browser.newPage({viewport:{width,height:844},
     deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'})
   const errors=[],incidentalPrefetch=[]
   page.on('pageerror',e=>{
     const message=String(e.message||'')
     // On WebKit, speculative prefetch of the unrelated public Practice link
     // can report an access-control message while the protected Messenger and
     // its tests remain healthy. Record only this exact external-to-Messages
     // route warning separately, never ignore Messenger/hydration errors.
     // WebKit can warn about a speculative, cross-CSP request for the
     // *public* Practice destination under localhost while this isolated
     // browser uses 127.0.0.1. The Spanish navigation may point to the
     // English fallback. Accept only these three exact harmless warnings,
     // never suppress private Messages failures or arbitrary JS errors.
     const harmlessPracticePrefetch=['en','ru','es'].some(lang=>
       message==='/localhost:3127/'+lang+'/practice due to access control checks.')
     if(browserType.name()==='webkit'&&harmlessPracticePrefetch){
       incidentalPrefetch.push(message)
       return
     }
     errors.push(message)
   })
   try{
    await intercept(page)
    const result=await page.goto(origin+'/'+locale+'/app/messages?section=orders',
      {waitUntil:'domcontentloaded',timeout:90000})
    assert.equal(result?.status(),200,key+' route')
    const root=page.locator('[data-orders-clients-hub]')
    await root.waitFor({state:'visible',timeout:40000})
    const orderTab=root.getByRole('tab',{name:new RegExp(labels[locale].orders)})
    await orderTab.waitFor({state:'visible',timeout:30000})
    const orderCard=root.locator('#hh-orders-panel [data-order-card="'+orderId+'"]')
    try{await orderCard.waitFor({state:'visible',timeout:35000})}
    catch(error){
      const snapshot=await page.evaluate(()=>({
        url:location.pathname+location.search,
        visible:document.querySelector('#hh-orders-panel')?.innerText?.slice(0,900),
      })).catch(()=>({unavailable:true}))
      console.error('MESSAGES_BROWSER_DIAGNOSTIC',key,JSON.stringify(snapshot),
        'errors',JSON.stringify(errors))
      await page.screenshot({path:dir+'/'+key+'-failure.png',fullPage:false}).catch(()=>{})
      throw error
    }
    assert.equal(await page.locator('[data-sitewide-personal-review-banner]').count(),0,
      key+' private Messenger must not show marketing ribbon')
    assert.equal(await orderTab.getAttribute('aria-selected'),'true',key+' order default')
    const metrics=await page.evaluate(()=>{
      const doc=document.documentElement
      const root=document.querySelector('[data-orders-clients-hub]')
      const box=el=>{if(!el)return null;const r=el.getBoundingClientRect()
        return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height}}
      return {clientWidth:doc.clientWidth,scrollWidth:doc.scrollWidth,
        heading:box(root.querySelector('header')),intro:box(root.querySelector('[class*="introCard"]')),
        tabs:box(root.querySelector('[role="tablist"]')),
        search:box(root.querySelector('input[type="search"]')),
        card:box(root.querySelector('[data-order-card]'))}
    })
    assert.ok(metrics.scrollWidth<=metrics.clientWidth+3,key+' horizontal overflow '+JSON.stringify(metrics))
    assert.ok(metrics.tabs.bottom<=metrics.heading.top+4&&
      metrics.heading.bottom<=metrics.intro.top+4&&metrics.intro.bottom<=metrics.search.top+4,
      key+' section order '+JSON.stringify(metrics))
    assert.ok(metrics.card.width>200&&metrics.card.right<=width+3,
      key+' order card fits '+JSON.stringify(metrics))
    if(width===390)await page.screenshot({path:dir+'/'+key+'-orders.png',fullPage:false})
    const shell=()=>page.evaluate(()=>{
      const root=document.querySelector('[data-orders-clients-hub]')
      const header=root.querySelector('header').getBoundingClientRect()
      const tabs=root.querySelector('[data-chat-top-tabs]').getBoundingClientRect()
      return {top:header.top,height:header.height,tabsTop:tabs.top,tabsHeight:tabs.height,
        subtitle:root.querySelector('header p')?.textContent}
    })
    const orderShell=await shell()
    const sameShell=(next,name)=>{
      for(const measure of ['top','height','tabsTop','tabsHeight'])
        assert.ok(Math.abs(orderShell[measure]-next[measure])<=2,
          key+' '+name+' '+measure+' jumped: '+JSON.stringify({orderShell,next}))
      assert.equal(next.subtitle,orderShell.subtitle,key+' '+name+' header subtitle changed')
    }
    await root.getByRole('tab',{name:new RegExp(labels[locale].clients)}).click()
    const customer=page.locator('[data-embedded="true"][data-simple-messages]')
    await customer.waitFor({state:'visible',timeout:30000})
    await customer.getByRole('button',{name:/Synthetic Client/}).waitFor({state:'visible',timeout:25000})
    assert.equal(await root.getByRole('tab',{name:new RegExp(labels[locale].clients)})
      .getAttribute('aria-selected'),'true')
    assert.equal(await customer.locator('[role="tablist"]').count(),0,
      key+' no nested tabs')
    sameShell(await shell(),'clients')
    const aiTab=root.getByRole('tab',{name:locale==='ru'?'ИИ':locale==='es'?'IA':'AI',exact:true})
    await aiTab.click()
    await root.locator('#hh-ai-panel').waitFor({state:'visible',timeout:15000})
    // The AI view is intentionally viewport-pinned; unlike list folders, its
    // header must not be compared to the page-flow position of Orders.
    const aiComposer=root.locator('#hh-ai-panel textarea').first()
    await aiComposer.waitFor({state:'visible',timeout:15000})
    const aiGeometry=await aiComposer.evaluate(el=>{
      const r=el.getBoundingClientRect()
      const hub=el.closest('[data-orders-clients-hub]').getBoundingClientRect()
      return {composerBottom:r.bottom,hubBottom:hub.bottom,position:getComputedStyle(el.closest('[data-orders-clients-hub]')).position}
    })
    assert.equal(aiGeometry.position,'fixed',key+' AI chat viewport pinned')
    const more=root.locator('[data-hh-ai-more] > summary')
    await more.waitFor({state:'visible',timeout:15000})
    await more.click()
    const popup=root.locator('[data-hh-ai-composer-popup]')
    await popup.waitFor({state:'visible',timeout:15000})
    const native=await popup.evaluate(el=>typeof el.showPopover==='function')
    if(native){
      await page.waitForFunction(()=>{
        const el=document.querySelector('[data-hh-ai-composer-popup]')
        if(!el?.matches(':popover-open'))return false
        const r=el.getBoundingClientRect(),v=window.visualViewport
        const x=v?.offsetLeft||0,y=v?.offsetTop||0,w=v?.width||innerWidth,h=v?.height||innerHeight
        return r.left>=x-2&&r.top>=y-2&&r.right<=x+w+2&&r.bottom<=y+h+2
      },null,{timeout:10000})
      await page.keyboard.press('Escape')
      await popup.waitFor({state:'hidden',timeout:10000})
      assert.equal(await more.evaluate(el=>document.activeElement===el),true,key+' Escape returns focus')
    }else await more.click()

    assert.ok(aiGeometry.composerBottom<=aiGeometry.hubBottom+3,
      key+' visible composer '+JSON.stringify(aiGeometry))
    // A separate, optional native transcription edits the draft and never submits.
    await page.evaluate(()=>{
      class MockRecognition {
        start(){queueMicrotask(()=>{
          const event={results:[{isFinal:true,0:{transcript:'Synthetic dictated segment'}}]}
          this.onresult?.(event);this.onresult?.(event);this.onend?.()
        })}
        stop(){this.onend?.()}
        abort(){this.onend?.()}
      }
      Object.defineProperty(window,'SpeechRecognition',{value:MockRecognition,configurable:true,writable:true})
    })
    await aiComposer.fill('Existing draft')
    await more.click()
    await popup.waitFor({state:'visible',timeout:10000})
    page.once('dialog',dialog=>dialog.accept())
    await popup.locator('[data-hh-dictation-mic]').click()
    await page.waitForFunction(()=>document.querySelector('#hh-ai-panel textarea')?.value==='Existing draft Synthetic dictated segment')
    assert.equal(await aiComposer.inputValue(),'Existing draft Synthetic dictated segment',key+' optional native dictation remains editable')
    if(await popup.isVisible()){
      if(native)await page.keyboard.press('Escape')
      else await more.click()
    }
    await aiComposer.fill('')
    const directions=root.locator('[data-hh-genie-extra-directions]')
    async function openDirections(){
      await aiComposer.blur()
      if(!await directions.evaluate(el=>el.open))await directions.locator('summary').press('Enter')
      await root.locator('[data-hh-genie-extra-directions][open]').waitFor({state:'visible'})
    }
    await openDirections()
    await directions.locator('[data-hh-alchemist-topic]').first().click()
    assert.ok((await aiComposer.inputValue()).length>20,key+' topic prepares an editable prompt')
    assert.equal(await root.locator('[data-hh-chat-turn="user"]').count(),0,key+' topic does not submit the prompt')
    await aiComposer.fill('One line\n'.repeat(12))
    const multiline=await aiComposer.evaluate(el=>({
      height:el.getBoundingClientRect().height,
      bottom:el.getBoundingClientRect().bottom,
      visualBottom:(window.visualViewport?.offsetTop||0)+(window.visualViewport?.height||window.innerHeight)
    }))
    assert.ok(multiline.height>44&&multiline.height<=102,
      key+' multiline composer grows within cap '+JSON.stringify(multiline))
    assert.ok(multiline.bottom<=multiline.visualBottom+3,
      key+' editable field stays in viewport '+JSON.stringify(multiline))
    // Headless WebKit has no native software keyboard: focus alone must not
    // hide the dock or apply keyboard-only compact layout.
    await page.waitForFunction(()=>document.querySelector('.hh-messages-page')?.dataset.hhMobileKeyboardOpen==='false')
    assert.equal(await root.getAttribute('data-keyboard-open'),'false',
      key+' keyboard state follows visual viewport, not focus alone')
    await aiComposer.fill('Synthetic unsent AI draft')
    const chatMenu=root.locator('[data-hh-ai-chat-menu]')
    if(await chatMenu.getAttribute('aria-expanded')==='false')await chatMenu.click()
    await root.locator('[data-chat-top-tabs] button[aria-controls="hh-personal-chats-panel"]').click()
    await root.locator('#personal-chats-tab-orders').click()
    await aiTab.click()
    assert.equal(await aiComposer.inputValue(),'Synthetic unsent AI draft',
      key+' AI draft survives switching folders')
    await openDirections()
    const shortcuts=directions.locator('[data-hh-chat-shortcut]')
    const links=await shortcuts.evaluateAll(nodes=>nodes.map(node=>({
      key:node.dataset.hhChatShortcut, href:node.getAttribute('href'),
      left:node.getBoundingClientRect().left,right:node.getBoundingClientRect().right,
    })))
    assert.deepEqual(links.map(link=>link.key),['ai','page','orders','clients'])
    assert.deepEqual(links.map(link=>link.href),[
      '/'+locale+'/app/messages?section=ai','/'+locale+'/app/portrait',
      '/'+locale+'/app/messages?section=orders','/'+locale+'/app/messages?section=clients',
    ])
    assert.ok(links.every(link=>link.left>=-2&&link.right<=width+2),key+' AI shortcuts fit mobile viewport')
    if(await chatMenu.getAttribute('aria-expanded')==='false')await chatMenu.click()
    await root.getByRole('tab',{name:new RegExp(labels[locale].clients)}).click()
    await customer.waitFor({state:'visible',timeout:15000})
    // The list header returns to its stable page-flow geometry after AI.
    sameShell(await shell(),'clients return')
    const clientWidth=await page.evaluate(()=>document.documentElement.scrollWidth)
    assert.ok(clientWidth<=width+3,key+' clients overflow '+clientWidth)
    if(width===390)await page.screenshot({path:dir+'/'+key+'-clients.png',fullPage:false})
    await customer.getByRole('button',{name:/Synthetic Client/}).click()
    assert.equal(await customer.getAttribute('data-detail-open'),'true',key+' client detail')
    const fullscreen=await customer.locator('[class*="window"]').first().evaluate(el=>{
      const r=el.getBoundingClientRect()
      const nav=document.querySelector('[data-hh-unified-dock]')
      return {position:getComputedStyle(el).position,top:r.top,width:r.width,height:r.height,
        visualHeight:window.visualViewport?.height||window.innerHeight,
        navDisplay:nav?getComputedStyle(nav).display:'missing'}
    })
    assert.equal(fullscreen.position,'fixed',key+' selected chat is full-screen')
    assert.ok(Math.abs(fullscreen.height-fullscreen.visualHeight)<=4,
      key+' full visual viewport '+JSON.stringify(fullscreen))
    assert.ok(fullscreen.width>=width-2,key+' conversation is edge to edge')
    assert.equal(fullscreen.navDisplay,'none',key+' dock hidden while chat open')
    if(width===390)await page.screenshot({path:dir+'/'+key+'-client-dialog.png',fullPage:false})
    // Going back to the list is explicit, like Telegram, rather than reaching
    // behind an open chat to click the old Orders/Clients navigation.
    await customer.locator('[class*="personBar"] button[class*="back"]').click()
    assert.equal(await customer.getAttribute('data-detail-open'),'false',
      key+' back restores the client list')

    await customer.getByRole('button',{name:/Synthetic Telegram Contact/}).click()
    const crmDraft=customer.locator('#crm-messenger-compose')
    await crmDraft.waitFor({state:'visible',timeout:15000})
    await crmDraft.fill('Synthetic unsent draft')
    const crmToolbar=customer.locator('[class*="detailConversation"] [class*="compose"]').first()
    const crmSend=crmToolbar.locator(':scope > button').last()
    const chatGeometry=await crmSend.evaluate(el=>{
      const send=el.getBoundingClientRect()
      const frame=el.closest('[class*="window"]')?.getBoundingClientRect()
      const bot=document.querySelector('[data-salesbot-operator-mode="manual-only"]')
      const assistant=bot?.getBoundingClientRect()
      const textarea=document.querySelector('#crm-messenger-compose')?.getBoundingClientRect()
      return {sendRight:send.right,sendBottom:send.bottom,frameBottom:frame?.bottom,
        textareaTop:textarea?.top,assistantTop:assistant?.top,assistantBottom:assistant?.bottom}
    })
    assert.ok(chatGeometry.sendBottom<=chatGeometry.frameBottom+2,
      key+' Send remains within chat '+JSON.stringify(chatGeometry))
    assert.ok(Math.abs(chatGeometry.assistantTop-chatGeometry.textareaTop)<=6,
      key+' AI stays inline beside the input '+JSON.stringify(chatGeometry))
    if(width===390)await page.screenshot({path:dir+'/'+key+'-crm-compose.png',fullPage:false})
    await page.setViewportSize({width,height:430})
    await page.waitForFunction(()=>{
      const el=document.querySelector('[data-simple-messages][data-detail-open="true"] [class*="window"]')
      return el&&Math.abs(el.getBoundingClientRect().height-
        (window.visualViewport?.height||window.innerHeight))<=4
    })
    const compactSend=await crmSend.evaluate(el=>({
      bottom:el.getBoundingClientRect().bottom,
      visualBottom:(window.visualViewport?.offsetTop||0)+(window.visualViewport?.height||window.innerHeight),
    }))
    assert.ok(compactSend.bottom<=compactSend.visualBottom+3,
      key+' Send fits reduced visual viewport '+JSON.stringify(compactSend))
    await page.setViewportSize({width,height:844})
    await customer.locator('[class*="personBar"] button[class*="back"]').click()
    await root.locator('[data-chat-top-tabs] button[aria-controls="hh-personal-chats-panel"]').click()
    await root.locator('#personal-chats-tab-orders').click()
    const orderButton=root.locator('#hh-orders-panel [data-order-card="'+orderId+'"]')
    await orderButton.click()
    const orderChat=root.locator('[class*="conversation"]').first()
    await orderChat.waitFor({state:'visible',timeout:25000})
    await orderChat.locator('textarea').first().waitFor({state:'visible',timeout:30000})
    assert.equal(await orderChat.locator('input[type="file"]').count()>=2,true,
      key+' photo/audio/video composer')
    const send=orderChat.locator('[class*="compose"] > button').last()
    const geometry=await send.evaluate(element=>{
      const r=element.getBoundingClientRect()
      const nav=document.querySelector('[data-hh-unified-dock]')
      const navTop=nav&&getComputedStyle(nav).display!=='none'
        ?nav.getBoundingClientRect().top:window.innerHeight
      return {bottom:r.bottom,navTop}
    })
    assert.ok(geometry.bottom<=geometry.navTop+3,
      key+' Send stays above navigation '+JSON.stringify(geometry))
    if(width===390)await page.screenshot({path:dir+'/'+key+'-chat.png',fullPage:false})
    assert.equal(new URL(page.url()).pathname,'/'+locale+'/app/messages',
      key+' must remain on private Messenger route')
    // Owner-approved Chats list: synthetic owner-scoped previews only.
    await page.route('**/api/app/my-coach/chats',route=>{
      if(route.request().method()!=='GET')return json(route,403,{error:'SYNTHETIC_READ_ONLY'})
      const at='2026-12-12T10:00:00Z'
      return json(route,200,{accountId,coaches:['harry','max','genie','alex'].map((coachId,i)=>({
       coachId,sessions:[{id:[orderId,requestId,crmThreadId,accountId][i],state:'saved',at}],
       latest:{role:'assistant',text:['fixture-alpha','fixture-beta','fixture-gamma','fixture-delta'][i],at},
       readStatus:i%2===0?'unread':'read'
      })),courses:[],coachesPartial:false,coursesPartial:false})
    })
    await page.goto(origin+'/'+locale+'/app/messages?section=chats',{waitUntil:'domcontentloaded',timeout:90000})
    const inbox=root.locator('[data-personal-chats]')
    const rows=inbox.locator('[data-personal-coach]')
    await page.waitForFunction(()=>document.querySelectorAll('[data-personal-chats] [data-personal-coach]').length===4,null,{timeout:30000})
    const search=inbox.locator('[data-personal-chat-search]')
    const unread=inbox.locator('[data-personal-chat-unread-filter]')
    const help=root.locator('[data-hh-chats-inline-help]')
    await help.waitFor({state:'visible'})
    const chatsMetrics=await page.evaluate(()=>{
      const hub=document.querySelector('[data-orders-clients-hub]')
      const box=el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}}
      const controls=[...hub.querySelectorAll('[data-hh-ai-assistant-actions] button,[data-hh-messenger-language-switcher] label,[data-personal-chat-unread-filter],[data-personal-chat-call]')].filter(el=>el.getClientRects().length)
      const dock=document.querySelector('[data-hh-unified-dock]')
      const launcher=document.querySelector('[data-hh-ihelp-trigger]')
      return {overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
       controls:controls.map(box),dockVisible:!!dock&&getComputedStyle(dock).display!=='none',
       launcherVisible:!!launcher&&getComputedStyle(launcher).display!=='none'}
    })
    assert.ok(chatsMetrics.overflow<=3,key+' Chats overflow '+JSON.stringify(chatsMetrics))
    assert.ok(chatsMetrics.controls.every(b=>b.width>=43.5&&b.height>=43.5&&b.left>=-2&&b.right<=width+2),key+' Chats touch targets '+JSON.stringify(chatsMetrics))
    assert.equal(chatsMetrics.launcherVisible,false,key+' no floating iHelp overlap')
    assert.equal(chatsMetrics.dockVisible,true,key+' original dock visible')
    if(width===390)await page.screenshot({path:dir+'/'+key+'-personal-chats.png',fullPage:false})
    await search.fill('fixture-alpha')
    assert.equal(await rows.count(),1,key+' search matches preview')
    assert.equal(await rows.first().getAttribute('data-personal-coach'),'harry')
    await search.fill('')
    await unread.click()
    assert.equal(await unread.getAttribute('aria-pressed'),'true')
    assert.equal(await rows.count(),2,key+' real unread filter')
    await unread.click()
    assert.equal(await rows.count(),4,key+' clear unread filter')
    await search.fill('no-matching-fixture')
    await inbox.locator('[data-personal-chat-no-matches]').waitFor({state:'visible'})
    assert.equal(await rows.count(),0,key+' empty search result')
    await search.fill('')
    assert.equal(await rows.count(),4,key+' clear search')
    await inbox.locator('#personal-chats-tab-courses').click()
    assert.equal(await inbox.locator('#personal-chats-panel-courses').isVisible(),true,key+' courses tab')
    await inbox.locator('#personal-chats-tab-coaches').click()
    assert.equal(await rows.count(),4,key+' coaches tab')
    await help.click()
    await root.locator('[aria-controls="hh-ai-panel"][aria-selected="true"]').waitFor({state:'attached'})
    await root.locator('#hh-ai-panel').waitFor({state:'visible'})
    report.push({key,status:'pass',metrics,clientWidth,chatsMetrics,
      incidentalPublicPracticePrefetchWarnings:incidentalPrefetch.length})
    if(errors.length)throw Error(key+' page errors: '+JSON.stringify(errors))
    if(width===390)report.push(...await verifyWrittenCoachMessenger(browser,origin,locale,{width,dir}))
   }finally{await page.close()}
  }
 }finally{await browser.close()}
}
await writeFile(dir+'/results.json',JSON.stringify(report,null,2))
console.log('Messages wellness synthetic screenshots / geometry:',report.length)
