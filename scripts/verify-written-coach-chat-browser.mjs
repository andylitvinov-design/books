import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {normalizeMyCoachDraft} from '../lib/personal-coaching/protocol-draft.mjs'
const accountId='11111111-1111-4111-8111-111111111111'
const id='77777777-7777-4777-8777-777777777777'
// Actual shipped route, synthetic account only. Opening/typing cannot start a provider.
export async function verifyWrittenCoachMessenger(browser,origin,locale,{width=390,dir='artifacts/messages-wellness'}={}){
 if(!/^http:\/\/(?:127\.0\.0\.1|localhost):\d+$/.test(origin))throw Error('Loopback browser environment only')
 await mkdir(dir,{recursive:true})
 const reports=[],prefix=browser.browserType().name()+'-'+locale+'-'+width
 for(const restored of [false,true]){
  const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'})
  const actions=[],provider=[],errors=[]
  const item={id,revision:4,courseSessionId:'introductory',personaId:'mira',activeCoachId:'mira',turnCount:2,privateHandoff:true,locale}
  const normalized=normalizeMyCoachDraft({courseSessionId:'introductory',protocol:{id,personaId:'mira',locale,startedAt:'2026-12-14T12:00:00.000Z',completedAt:'2026-12-14T12:02:00.000Z',durationSeconds:120,turnLayout:'chronological',turns:[{role:'user',content:'Synthetic previous question.'},{role:'assistant',content:'Synthetic previous answer.'}]}})
  const recovery={id,revision:4,courseSessionId:'introductory',courseRunId:null,proof:'synthetic-exact-owner-revision-proof',modes:['continue','restart'],confirmed:[],previousCoach:'mira'}
  const json=(route,body,status=200)=>route.fulfill({status,json:body})
  try{
   await page.addInitScript(()=>{window.__hhCaptureAttempts=0;if(navigator.mediaDevices)Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{window.__hhCaptureAttempts++;throw Error('Synthetic fixture has no microphone')}})})
   await page.routeWebSocket('**/*',socket=>{if(!socket.url().includes('/_next/'))provider.push(socket.url());socket.close()})
   await page.route('**/*',route=>{
    const request=route.request(),url=new URL(request.url()),path=url.pathname
    if(url.origin!==origin){provider.push(url.origin);return route.abort()}
    if(!path.startsWith('/api/'))return request.method()==='GET'?route.continue():route.abort()
    if(path==='/api/app/bootstrap')return json(route,{account:{id:accountId,onboardingState:'active'},results:[],runs:[],requests:[],consents:[],services:[]})
    if(path==='/api/app/auth/status')return json(route,{authenticated:true,onboardingState:'active'})
    if(path==='/api/app/session')return json(route,{authenticated:true,accountId})
    if(path==='/api/app/my-coach/engines')return json(route,{schema:'HH_MY_COACH_ENGINES_V1',native_free_owner:false,clarity_live_ready:false,gemini_free:true,gemini_paid:true})
    if(path==='/api/app/my-coach/protocol'&&url.searchParams.get('view')==='greeting-identity')return json(route,{preferredName:'',hasPreviousProtocol:false,entryContext:{},entryMemoryEnabled:false})
    if(path==='/api/app/my-coach/chats')return json(route,{accountId,coachId:'mira',thread:{sessions:[],messages:[],readStatus:'read'},partial:false})
    if(path==='/api/app/my-coach/chat-protocols')return json(route,{accountId,coachId:'mira',cards:[],partial:false})
    if(path==='/api/app/my-coach/draft'){
     assert.equal(request.headers()['x-hh-account-id'],accountId)
     if(request.method()==='GET')return json(route,url.searchParams.get('view')==='summary'?{drafts:restored?[item]:[],nextCursor:null}:{profileV3Enabled:false,courseGateEnabled:false,courseGateRecallEnabled:false})
     const body=request.postDataJSON();actions.push(body)
     if(body.action==='prepare-resume'){
      assert.equal(body.id,id);assert.equal(body.revision,4)
      return json(route,{recovery})
     }
     if(body.action==='resume'){
      assert.equal(body.id,id);assert.equal(body.revision,4);assert.equal(body.confirmed,true);assert.equal(body.recoveryMode,'continue');assert.equal(body.recoveryProof,recovery.proof)
      return json(route,{draft:{...normalized,id,revision:5,privateCoachId:'mira'},continuity:{mode:'continue',chosenAt:new Date().toISOString()},courseRunId:null,courseOrdinal:null,profileV3Enabled:false,courseGateEnabled:false,courseGateRecallEnabled:false})
     }
     return json(route,{error:'SYNTHETIC_READ_ONLY'},403)
    }
    if(request.method()!=='GET')provider.push(path)
    return json(route,{error:'SYNTHETIC_OFFLINE'},503)
   })
   page.on('pageerror',error=>errors.push(error.message))
   const url=origin+'/'+locale+'/coaching/sessions?coach=mira&entry=written-chat'+(restored?'&chatDraft='+id:'')
   const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000})
   assert.equal(response.status(),200)
   const root=page.locator('[data-my-coach-live-dialogue="mira"][data-coach-written-chat="true"]')
   const footer=root.locator('[data-coach-chat-footer="entry"]')
   const field=footer.locator('[data-coach-entry-message]')
   await field.waitFor({state:'visible',timeout:40000})
   await page.waitForFunction(()=>!document.querySelector('[data-coach-channel-entry]')?.textContent?.includes('Checking selected session'))
   const assist=footer.locator('[data-coach-chat-assist]')
   assert.equal(await assist.isVisible(),true)
   const header=root.locator('[data-written-chat-header]')
   await header.waitFor({state:'visible'})
   assert.equal(await header.locator('img').count(),1,'actual selected coach portrait')
   assert.equal(await header.getByText('Holistic House',{exact:true}).count(),0,'written chat does not repeat the website brand')
   const relax=assist.locator('[data-coach-chat-relax-suggestion]')
   await relax.waitFor({state:'visible'})
   assert.equal(await relax.count(),1)
   assert.equal(await relax.getAttribute('href'),'/'+locale+'/coaching/sessions?coach=mira&expressRelax=mira')
   const label={ru:'Начать релакс-сессию',en:'Start relax session',es:'Iniciar sesión de relax'}[locale]
   assert.equal((await relax.innerText()).trim(),label)
   const relaxBox=await relax.boundingBox(),fieldBox=await field.boundingBox()
   assert.ok(relaxBox.height>=44&&relaxBox.y+relaxBox.height<=fieldBox.y+8,JSON.stringify({relaxBox,fieldBox}))
   assert.ok(relaxBox.x+relaxBox.width>=fieldBox.x+fieldBox.width-15,'compact Relax suggestion is right-aligned')
   const geometrySnapshot=await header.boundingBox()
   assert.ok(geometrySnapshot.height<100,'one compact written-chat header')
   const geometry=await footer.evaluate(el=>{const box=node=>{const r=node.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height}};return {footer:box(el),assist:box(el.querySelector('[data-coach-chat-assist]')),field:box(el.querySelector('textarea')),overflow:document.documentElement.scrollWidth-innerWidth,height:innerHeight}})
   assert.ok(geometry.overflow<=3,JSON.stringify(geometry))
   assert.ok(geometry.footer.bottom<=geometry.height+3&&geometry.field.bottom<=geometry.height+3,JSON.stringify(geometry))
   assert.ok(geometry.assist.bottom<=geometry.field.top+10,JSON.stringify(geometry))
   assert.equal(await root.getByRole('button',{name:/^(Open saved session|Открыть сохранённую сессию|Abrir sesión guardada)$/}).count(),0)
   const telegram=root.locator('[data-coach-telegram-compact="true"]')
   assert.equal(await telegram.isVisible(),false,'Telegram is an optional menu, not a dialogue item')
   const menu=header.locator('details').first()
   await menu.locator('summary').first().click()
   assert.equal(await telegram.isVisible(),true)
   assert.equal(await telegram.getAttribute('open'),null)
   await menu.locator('summary').first().click()
   assert.equal(await telegram.isVisible(),false)
   await assist.locator('button').first().click()
   const suggestion=assist.locator('[data-coach-chat-suggestion]').first()
   await suggestion.waitFor({state:'visible'})
   await suggestion.click()
   assert.ok((await field.inputValue()).length>3)
   assert.deepEqual(actions,[])
   const typed='Synthetic unsent message '+locale
   await field.fill(typed)
   assert.equal(await suggestion.isDisabled(),true)
   let discarded=false
   page.once('dialog',async dialog=>{discarded=true;await dialog.dismiss()})
   await relax.click()
   assert.equal(discarded,true,'navigation must offer a discard confirmation')
   assert.equal(await page.url(),url,'cancel must remain in the same chat')
   assert.equal(await field.inputValue(),typed)
   assert.deepEqual(actions,[])
   await footer.locator('button[type="submit"]').click()
   assert.equal(await field.inputValue(),typed)
   if(restored){
    const s00=root.locator('[data-coach-draft-s00]')
    await s00.waitFor({state:'visible'})
    assert.equal(actions.length,1)
    await s00.getByRole('button',{name:{ru:'Продолжить',en:'Continue',es:'Continuar'}[locale],exact:true}).click()
    const active=root.locator('[data-coach-chat-active-composer] textarea')
    await active.waitFor({state:'visible'})
    assert.equal(await active.inputValue(),typed,'Exact owner/revision resume preserves the unsent message')
    assert.equal(actions.length,2)
    assert.equal(await root.locator('[data-coach-chat-footer="entry"]').count(),0)
    assert.equal(await root.locator('[data-coach-chat-active-composer]').count(),1)
    assert.equal(await root.locator('[data-coach-inline-voice]').count(),0,'no voice dock in written chat')
    assert.equal(await root.locator('[data-coach-motion-video]').count(),0,'no session portrait video in written chat')
    assert.equal(await root.locator('[data-written-chat-header]').count(),1)
   }else{
    assert.equal(await root.locator('[data-coach-new-chat-engine="gemini_free"]').isVisible(),true)
    assert.deepEqual(actions,[],'Typing and submit reveal provider choices without starting one')
   }
   assert.deepEqual(provider,[],'No provider/customer message or external transport')
   assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
   assert.deepEqual(errors,[])
   await page.screenshot({path:dir+'/'+prefix+'-written-'+(restored?'restored':'new')+'.png'})
   reports.push({browser:browser.browserType().name(),locale,width,restored,status:'pass',geometry,privateActions:actions.map(x=>x.action)})
   console.log('Written chat passed',locale,restored?'restored':'new')
  }catch(error){await page.screenshot({path:dir+'/'+prefix+'-written-failure.png'}).catch(()=>{});console.error('Written chat diagnostic',locale,restored,JSON.stringify({url:page.url(),actions:actions.map(x=>x.action),provider,errors}),await page.locator('body').innerText().catch(()=>''));throw error}
  finally{await page.close()}
 }
 return reports
}
