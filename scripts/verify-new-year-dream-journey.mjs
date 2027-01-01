// Called by the existing mobile coaching browser gate. Loopback fixtures only:
// no customer account, provider, microphone, real OAuth or external write.
import assert from 'node:assert/strict'
import {getCoachPersona,localCoachText} from '../lib/coaching/persona-registry-public.mjs'
import {dreamLocalSteps,dreamYes,dreamStatusChoices} from '../lib/coaching/new-year-dream-local.mjs'
import {normalizeMyCoachProtocol} from '../lib/personal-coaching/session-protocol.mjs'
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_RELEASE} from '../lib/coaching/new-year-dream-session.mjs'

const account='12345678-1234-4234-8234-123456789012'
const anotherAccount='22345678-1234-4234-8234-123456789012'
const labels={
 en:{start:'Continue on your own, without a microphone',next:'Continue',resume:'Continue practice',restart:'Start again',skip:'Skip this question',skipGuide:'Skip this stage',stop:'Stop practice',saved:'Your progress is saved on this device.'},
 ru:{start:'Пройти самостоятельно, без микрофона',next:'Продолжить',resume:'Продолжить практику',restart:'Начать заново',skip:'Пропустить вопрос',skipGuide:'Пропустить этот этап',stop:'Остановить практику',saved:'Ход практики сохранён на этом устройстве.'},
 es:{start:'Iniciar práctica',next:'Continuar',resume:'Continuar la práctica',restart:'Comenzar de nuevo',skip:'Omitir la pregunta',skipGuide:'Omitir esta etapa',stop:'Detener práctica',saved:'El progreso está guardado en este dispositivo.'},
}

export async function verifyNewYearGuidedJourney(browser,origin,locale){
 assert.ok(['localhost','127.0.0.1','[::1]'].includes(new URL(origin).hostname),'Synthetic recovery must run on a local test server')
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 const t=labels[locale],failures=[],providerRequests=[],narrations=[],accountReads=[],archives=new Map()
 let currentAccount=account,holdScripts=false
 const pendingScripts=[]
 const releaseScripts=()=>{holdScripts=false;pendingScripts.splice(0).forEach(resume=>resume())}
 let page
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
   if(holdScripts&&url.pathname.startsWith('/_next/')&&request.resourceType()==='script')return new Promise(resolve=>pendingScripts.push(resolve)).then(()=>route.continue())
   if(!url.pathname.startsWith('/api/'))return request.method()==='GET'?route.continue():route.abort()
   if(url.pathname==='/api/app/auth/status'){accountReads.push('auth');return route.fulfill({json:{authenticated:true,onboardingState:'active'}})}
   if(url.pathname==='/api/app/bootstrap'){accountReads.push('bootstrap');return route.fulfill({json:{account:{id:currentAccount,onboardingState:'active'},results:[],runs:[],requests:[],consents:[],services:[]}})}
   if(url.pathname==='/api/app/my-coach/protocol'){
    assert.equal(request.headers()['x-hh-account-id'],currentAccount)
    if(request.method()==='POST'){
     const body=request.postDataJSON();assert.equal(body.action,'save');assert.equal(body.consent,true)
     const protocol=normalizeMyCoachProtocol(body.protocol)
     assert.equal(protocol.courseSessionId,NEW_YEAR_DREAM_ID);assert.equal(protocol.locale,locale)
     archives.set(protocol.id,{...protocol,savedAt:new Date().toISOString()})
     return route.fulfill({json:{saved:true,id:protocol.id}})
    }
    assert.equal(url.searchParams.get('view'),'page')
    const protocol=archives.get(url.searchParams.get('id'))
    return protocol?route.fulfill({json:{kind:'saved',protocol}}):route.fulfill({status:404,json:{error:'MY_COACH_PROTOCOL_NOT_FOUND'}})
   }
   if(url.pathname.startsWith('/api/coaching/practice-audio/'))narrations.push(url.pathname)
   if(request.method()!=='GET'||/live-token|live-context|generative|chat/.test(url.pathname))providerRequests.push(url.pathname)
   return route.fulfill({status:503,json:{error:'SYNTHETIC_OFFLINE'}})
  })
  page=await context.newPage()
  page.on('pageerror',error=>failures.push(error.message))
  page.on('dialog',dialog=>void dialog.accept())
  const shell=page.locator('[data-new-year-dream-practice]')
  const stage=id=>shell.locator('[data-dream-step="'+id+'"]')
  const button=(within,name)=>within.getByRole('button',{name,exact:true})
  const saved=async(expected)=>{
   // Let the application create its own database before the fixture reads it.
   await page.waitForFunction(text=>document.querySelector('[data-guided-progress] [role="status"]')?.textContent===text,t.saved)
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
  // The archive is recovery-only. Seed two consented legacy welcome
  // snapshots, without reintroducing a way to start a new silent session.
  const fixtureUrl=origin+'/local-archive-fixture'
  await page.route(fixtureUrl,route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Local archive fixture</title>'}))
  await page.goto(fixtureUrl)
  await page.evaluate(async({account,locale,scenarioId,release})=>{
   const name='hh-coach-encrypted-pending-v1',encode=value=>new TextEncoder().encode(JSON.stringify(value))
   const db=await new Promise((resolve,reject)=>{
    const r=indexedDB.open(name,1)
    r.onupgradeneeded=()=>r.result.createObjectStore('operations',{keyPath:'recordKey'}).createIndex('ownerScope','ownerScope')
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)
   })
   try{
    for(const personaId of ['mira','dion']){
     const id=crypto.randomUUID(),now=new Date().toISOString(),ownerScope=JSON.stringify(['interactive-guided-progress-v1',account])
     const identity=JSON.stringify([id,scenarioId,release,personaId,locale]),revision=1
     const value={version:'hh-interactive-guided-progress-v1',scenarioId,release,personaId,locale,id,startedAt:now,updatedAt:now,elapsedSeconds:0,stepId:'welcome',turns:[],input:'',candidate:null,stopped:false,completedAt:null}
     const recordKey=JSON.stringify([ownerScope,identity,revision]),operationId=crypto.randomUUID()
     const cryptoKey=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']),iv=crypto.getRandomValues(new Uint8Array(12))
     const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encode([name,ownerScope,recordKey,operationId])},cryptoKey,encode(value))
     await new Promise((resolve,reject)=>{
      const tx=db.transaction('operations','readwrite')
      tx.objectStore('operations').put({recordKey,ownerScope,identity,revision,operationId,cryptoKey,iv,ciphertext})
      tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error)
     })
    }
   }finally{db.close()}
  },{account,locale,scenarioId:NEW_YEAR_DREAM_ID,release:NEW_YEAR_DREAM_RELEASE})
  const recovery=shell.locator('[data-guided-recovery]')
  const resume=async()=>{await button(recovery,t.resume).click()}
  const reload=async()=>{await page.reload({waitUntil:'domcontentloaded'});await recovery.waitFor()}
  holdScripts=true
  await page.goto(origin+'/'+locale+'/my-coach/programs/new-year-dream-session?view=archive',{waitUntil:'commit',timeout:90000})
  assert.equal(new URL(page.url()).searchParams.get('coach'),'mira')
  assert.equal(new URL(page.url()).searchParams.get('view'),'archive')
  assert.equal(await button(shell,t.start).count(),0,'No new practice without a microphone')
  releaseScripts()
  await recovery.waitFor()
  await resume()
  assert.ok((await shell.locator('[data-guided-welcome]').textContent()).includes(localCoachText(getCoachPersona('mira').approach,locale)))
  const localConsent=shell.locator('[data-guided-progress] input[type="checkbox"]')
  assert.equal(await localConsent.isChecked(),true,'Recovered consented draft')
  await localConsent.uncheck()
  await shell.locator('[data-guided-progress] input[type="checkbox"]:not(:checked)').waitFor()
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
   await page.locator('p[role=alert]').first().waitFor()
   assert.equal(await shell.locator('[data-guided-recovery], [data-guided-welcome], textarea').count(),0)
  }
  // Finish the stopped practice and reopen its canonical archive. The browser
  // boundary is isolated; the same real payload contract has separate PG/RLS QA.
  const saveWords={en:{save:'Save protocol to My House',open:'Open protocol'},ru:{save:'Сохранить протокол в My House',open:'Открыть протокол'},es:{save:'Guardar protocolo en My House',open:'Abrir protocolo'}}[locale]
  const finishAndRead=async(personaId,outcome)=>{
   await stage('finish').getByRole('button').first().click()
   const completion=shell.locator('[data-dream-completion]')
   await completion.waitFor()
   assert.equal(await button(completion,saveWords.save).isEnabled(),false,'Archive save needs its own consent')
   await completion.locator('input[type="checkbox"]').check()
   await button(completion,saveWords.save).click()
   const open=completion.getByRole('link',{name:saveWords.open,exact:true});await open.waitFor()
   const href=await open.getAttribute('href'),id=href.split('/').at(-1),record=archives.get(id)
   assert.equal(record.personaId,personaId)
   assert.equal(record.courseFieldReview.events.findLast(row=>row.fieldId==='practice_status').quote,outcome)
   await open.click()
   const archive=page.locator('[data-protocol-page="'+id+'"]')
   await archive.getByRole('heading',{name:{en:'Approved protocol',ru:'Утверждённый протокол',es:'Protocolo aprobado'}[locale],exact:true}).waitFor()
   assert.ok((await archive.innerText()).includes(localCoachText(getCoachPersona(personaId).name,locale)))
   const wish=record.courseFieldReview.events.findLast(row=>row.fieldId==='wish'&&row.status==='confirmed')?.quote
   if(wish)assert.ok((await archive.innerText()).includes(wish),'The actual reviewed wish must appear in the saved protocol')
   await page.reload({waitUntil:'domcontentloaded'})
   await archive.getByRole('heading',{name:{en:'Approved protocol',ru:'Утверждённый протокол',es:'Protocolo aprobado'}[locale],exact:true}).waitFor()
   if(wish)assert.ok((await archive.innerText()).includes(wish),'A reload must retain the exact reviewed wish')
  }
  currentAccount=account;await reload();await resume();await stage('practice_status').waitFor()
  await button(stage('practice_status'),dreamStatusChoices(locale)[3]).click()
  await button(stage('practice_status'),dreamYes(locale)).click()
  await finishAndRead('mira',dreamStatusChoices(locale)[3])

  // A different coach must survive the complete guided client path into the
  // archive. The client deliberately adapts by skipping optional guidance.
  await page.goto(origin+'/'+locale+'/my-coach/programs/new-year-dream-session?coach=dion&view=archive',{waitUntil:'domcontentloaded',timeout:90000})
  await resume();await button(shell.locator('[data-guided-welcome]'),t.next).click()
  for(const step of dreamLocalSteps(locale)){
   if(step.kind==='finish')break
   const current=stage(step.id);await current.waitFor()
   if(step.kind==='guide'){await button(current,t.skipGuide).click();continue}
   if(step.kind==='return'){await button(current,t.next).click();continue}
   if(step.field.kind==='consent'){
    const voice=current.locator('input[type="checkbox"]');if(await voice.count())await voice.uncheck()
    await current.locator('[data-dream-consent-without-music]').click();continue
   }
   if(step.field.kind==='rating'){await button(current,step.id==='readiness_before'?'4':'7').click();await button(current,dreamYes(locale)).click();continue}
   if(step.id==='practice_status'){await button(current,dreamStatusChoices(locale)[1]).click();await button(current,dreamYes(locale)).click();continue}
   if(step.id==='wish'){
    await current.locator('textarea').fill({en:'Make time for a creative project',ru:'Выделить время для творческого проекта',es:'Reservar tiempo para un proyecto creativo'}[locale])
    await current.locator('button[type="submit"]').click();await button(current,dreamYes(locale)).click();continue
   }
   await button(current,t.skip).click()
  }
  await finishAndRead('dion',dreamStatusChoices(locale)[1])
  assert.equal(archives.size,2)
  assert.equal(await page.evaluate(()=>window.__hhDreamCaptureAttempts),0)
  assert.deepEqual(providerRequests,[])
  assert.deepEqual(failures,[])
 }catch(error){
  console.error('NEW_YEAR_BROWSER_DIAGNOSTIC',JSON.stringify({locale,url:page?.url(),accountReads,pageErrors:failures,alerts:page?await page.locator('[role="alert"]').allTextContents().catch(()=>[]):[],stage:page?await page.locator('[data-dream-step]').getAttribute('data-dream-step').catch(()=>null):null}))
  throw error
 }finally{releaseScripts();await context.close()}
}
