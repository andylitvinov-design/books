// Called by the existing mobile coaching browser gate. Loopback fixtures only:
// no customer account, provider, microphone, real OAuth or external write.
import assert from 'node:assert/strict'
import {getCoachPersona,localCoachText} from '../lib/coaching/persona-registry-public.mjs'
import {dreamYes,dreamStatusChoices} from '../lib/coaching/new-year-dream-local.mjs'

const account='12345678-1234-4234-8234-123456789012'
const anotherAccount='22345678-1234-4234-8234-123456789012'
const labels={
 en:{start:'Start practice',next:'Continue',resume:'Continue practice',restart:'Start again',skip:'Skip this question',skipGuide:'Skip this stage',stop:'Stop practice',saved:'Your progress is saved on this device.'},
 ru:{start:'Начать практику',next:'Продолжить',resume:'Продолжить практику',restart:'Начать заново',skip:'Пропустить вопрос',skipGuide:'Пропустить этот этап',stop:'Остановить практику',saved:'Ход практики сохранён на этом устройстве.'},
 es:{start:'Iniciar práctica',next:'Continuar',resume:'Continuar la práctica',restart:'Comenzar de nuevo',skip:'Omitir la pregunta',skipGuide:'Omitir esta etapa',stop:'Detener práctica',saved:'El progreso está guardado en este dispositivo.'},
}

export async function verifyNewYearGuidedJourney(browser,origin,locale){
 assert.ok(['localhost','127.0.0.1','[::1]'].includes(new URL(origin).hostname),'Synthetic recovery must run on a local test server')
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 const t=labels[locale],failures=[],providerRequests=[],narrations=[]
 let currentAccount=account
 try{
  await context.addInitScript(()=>{
   window.__hhDreamCaptureAttempts=0
   if(navigator.mediaDevices)Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{window.__hhDreamCaptureAttempts++;throw Error('No microphone in fixture')}})
  })
  await context.routeWebSocket('**/*',socket=>{if(!socket.url().includes('/_next/'))providerRequests.push(socket.url());socket.close()})
  await context.route('**/*',route=>{
   const request=route.request(),url=new URL(request.url())
   if(url.origin!==origin){
    if(['fetch','xhr'].includes(request.resourceType()))providerRequests.push(url.origin+url.pathname)
    return route.abort()
   }
   if(!url.pathname.startsWith('/api/'))return request.method()==='GET'?route.continue():route.abort()
   if(url.pathname==='/api/app/auth/status')return route.fulfill({json:{authenticated:true,onboardingState:'active'}})
   if(url.pathname==='/api/app/bootstrap')return route.fulfill({json:{account:{id:currentAccount,onboardingState:'active'},results:[],runs:[],requests:[],consents:[],services:[]}})
   if(url.pathname.startsWith('/api/coaching/practice-audio/'))narrations.push(url.pathname)
   if(request.method()!=='GET'||/live-token|live-context|generative|chat/.test(url.pathname))providerRequests.push(url.pathname)
   return route.fulfill({status:503,json:{error:'SYNTHETIC_OFFLINE'}})
  })
  const page=await context.newPage()
  page.on('pageerror',error=>failures.push(error.message))
  page.on('dialog',dialog=>void dialog.accept())
  const shell=page.locator('[data-new-year-dream-practice]')
  const stage=id=>shell.locator('[data-dream-step="'+id+'"]')
  const button=(within,name)=>within.getByRole('button',{name,exact:true})
  const saved=async(expected)=>{
   if(expected)await page.waitForFunction(async({expected,account})=>{
    const name='hh-coach-encrypted-pending-v1'
    const db=await new Promise((resolve,reject)=>{const r=indexedDB.open(name,1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
    try{
     const rows=await new Promise((resolve,reject)=>{const r=db.transaction('operations','readonly').objectStore('operations').index('ownerScope').getAll(JSON.stringify(['interactive-guided-progress-v1',account]));r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
     const row=rows.sort((a,b)=>b.revision-a.revision)[0]
     if(!row)return false
     const additionalData=new TextEncoder().encode(JSON.stringify([name,row.ownerScope,row.recordKey,row.operationId]))
     const plaintext=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData},row.cryptoKey,row.ciphertext)
     const value=JSON.parse(new TextDecoder().decode(plaintext))
     return Object.entries(expected).every(([key,valueExpected])=>value[key]===valueExpected)
    }finally{db.close()}
   },{expected,account})
   await page.waitForFunction(text=>document.querySelector('[data-guided-progress] [role="status"]')?.textContent===text,t.saved)
  }
  const begin=async()=>{await button(shell,t.start).click();await shell.locator('[data-guided-welcome], [data-guided-recovery]').waitFor()}
  const reload=async()=>{await page.reload({waitUntil:'domcontentloaded'});await begin();await shell.locator('[data-guided-recovery]').waitFor()}
  const resume=async()=>{await button(shell.locator('[data-guided-recovery]'),t.resume).click()}

  // A shared URL must become a bound canonical entry before the auth action.
  await page.goto(origin+'/'+locale+'/my-coach/programs/new-year-dream-session',{waitUntil:'domcontentloaded',timeout:90000})
  await shell.waitFor()
  assert.equal(new URL(page.url()).searchParams.get('coach'),'mira')
  await begin()
  assert.ok((await shell.locator('[data-guided-welcome]').textContent()).includes(localCoachText(getCoachPersona('mira').approach,locale)))
  const localConsent=shell.locator('[data-guided-progress] input[type="checkbox"]')
  assert.equal(await localConsent.isChecked(),false)
  await localConsent.check();await saved({stepId:'welcome'})
  await button(shell.locator('[data-guided-welcome]'),t.next).click()
  for(const width of [320,430,390]){
   await page.setViewportSize({width,height:844})
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'No horizontal overflow at '+width)
  }
  await button(stage('readiness_before'),'5').click()
  await button(stage('readiness_before'),dreamYes(locale)).click()
  const pending='A private wish not yet confirmed'
  await stage('wish').locator('textarea').fill(pending);await saved({stepId:'wish',input:pending})
  await reload();await resume()
  await stage('wish').waitFor()
  assert.equal(await stage('wish').locator('textarea').inputValue(),pending)
  // Pending text is restored as input; it is never silently confirmed.
  assert.equal(await button(stage('wish'),dreamYes(locale)).count(),0)
  for(const id of ['wish','outcome_sign','motivation','controllable_scope','needed_quality'])await button(stage(id),t.skip).click()
  await stage('practice_consent').locator('[data-dream-consent-without-music]').click()
  if(locale!=='es')await stage('guide:ground').getByRole('status').filter({hasText:/unavailable|недоступен/}).waitFor()
  await button(stage('guide:ground'),t.skipGuide).click()
  await button(stage('guide:archetype'),t.skipGuide).click()
  await button(stage('archetype'),t.skip).click()
  await button(stage('guide:resource'),t.skipGuide).click()
  await stage('resource_quality').locator('textarea').fill('Pending resource after an interruption');await saved({stepId:'resource_quality',input:'Pending resource after an interruption'})
  const audioCount=narrations.length
  assert.ok(audioCount<=1,'Unavailable voice must not retry automatically at every stage')
  await reload();await resume();await stage('practice_consent').waitFor();await saved({stepId:'resource_quality',input:'Pending resource after an interruption'})
  assert.equal(narrations.length,audioCount,'Resume cannot start audio')
  // Refresh a second time while renewed permission is still unanswered.
  await reload();await resume();await stage('practice_consent').waitFor()
  const voice=stage('practice_consent').locator('input[type="checkbox"]')
  if(await voice.count())await voice.uncheck()
  await stage('practice_consent').locator('[data-dream-consent-without-music]').click()
  await button(stage('guide:ground'),t.skipGuide).click()
  await stage('resource_quality').waitFor()
  assert.equal(await stage('resource_quality').locator('textarea').inputValue(),'Pending resource after an interruption')
  await button(stage('resource_quality'),t.stop).click()
  await button(stage('return'),t.stop).click()
  await stage('return').waitFor()
  await button(stage('return'),t.next).click()
  await stage('practice_status').waitFor()
  assert.equal(await button(stage('practice_status'),dreamStatusChoices(locale)[0]).count(),0)
  assert.equal(await button(stage('practice_status'),dreamStatusChoices(locale)[3]).count(),1)
  await saved({stepId:'practice_status',stopped:true})

  // Neither recovery action may hydrate/start under a stale account owner.
  for(const action of [t.resume,t.restart]){
   currentAccount=account;await reload()
   currentAccount=anotherAccount
   await button(shell.locator('[data-guided-recovery]'),action).click()
   await button(shell,t.start).waitFor()
   assert.equal(await shell.locator('[data-guided-recovery], [data-guided-welcome], textarea').count(),0)
  }
  assert.equal(await page.evaluate(()=>window.__hhDreamCaptureAttempts),0)
  assert.deepEqual(providerRequests,[])
  assert.deepEqual(failures,[])
 }finally{await context.close()}
}
