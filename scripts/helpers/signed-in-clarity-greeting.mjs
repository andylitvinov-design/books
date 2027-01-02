import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {expect} from '@playwright/test'
import {resolveClarityDialogueRelease} from '../../lib/coaching/clarity-scenario-releases.mjs'
import {clarityReleaseScenario} from '../../lib/coaching/clarity-scenario-releases-content.mjs'
import {expressRelaxCatalogDurationSeconds,expressRelaxCatalogIds} from '../../lib/coaching/express-relax-catalog.mjs'
import {ACQUAINTANCE_TEXT_POLICY_VERSION} from '../../lib/coaching/coach-acquaintance.mjs'

// Real HTMLAudioElement playback without a network archive dependency in isolated CI.
function archivedGreetingWav(){
 const rate=8000,seconds=12,body=Buffer.alloc(44+seconds*rate*2)
 body.write('RIFF',0);body.writeUInt32LE(body.length-8,4)
 body.write('WAVEfmt ',8);body.writeUInt32LE(16,16)
 body.writeUInt16LE(1,20);body.writeUInt16LE(1,22)
 body.writeUInt32LE(rate,24);body.writeUInt32LE(rate*2,28)
 body.writeUInt16LE(2,32);body.writeUInt16LE(16,34)
 body.write('data',36);body.writeUInt32LE(body.length-44,40)
 return body
}

// Admission denial leaves only the protocol's disabled status indicators.
async function expectPendingProtocolChecks(protocol){
 const fields=protocol.locator('[data-native-protocol-field]')
 await expect(fields.first()).toBeAttached()
 await expect(protocol.locator('input[type="checkbox"]')).toHaveCount((await fields.count())*2)
 for(const field of await fields.all()){
  for(const attribute of ['data-native-capture-check','data-native-review-check']){
   const indicator=field.locator('input[type="checkbox"]['+attribute+']')
   await expect(indicator).toHaveCount(1)
   await expect(indicator).toHaveAttribute(attribute,'false')
   await expect(indicator).toBeDisabled()
   await expect(indicator).not.toBeChecked()
  }
 }
}

// The native portrait's Chat button mounts a portal at document.body.
async function verifyDeniedPortraitProtocol(page, rehearsal) {
 const chat=page.locator('[data-native-chat-screen]')
 await expect(chat).toHaveCount(0)
 await rehearsal.locator('[data-coach-dock-chat]').click()
 await expect(chat).toHaveCount(1)
 await expect(chat).toBeVisible()
 const progress=chat.locator('[data-native-session-progress]')
 const toggle=progress.locator('button[aria-controls="native-live-protocol"]')
 await expect(toggle).toHaveAttribute('aria-expanded','false')
 await toggle.click()
 const protocol=progress.locator('[data-native-rehearsal-protocol]')
 await expect(protocol).toBeVisible()
 await protocol.locator('[data-native-protocol-tab="final"]').click()
 await expect(protocol.locator('[data-native-protocol-tab-panel="final"]')).toBeVisible()
 await expectPendingProtocolChecks(protocol)
 await chat.locator('header > button').first().click()
 await expect(chat).toHaveCount(0)
 await expect(rehearsal.locator('[data-coach-microphone-icon]')).toBeDisabled()
}

// This fixture uses the same migrations and owner policy as the deployed route.
// Keep it local to the browser suite so the DB suite can exercise missing-schema behavior.
export async function verifySignedInClarityGreeting(context,origin,ownerId,db){
 assert.equal(process.env.HH_APP_TEST_RUNTIME,'isolated')
 assert.ok(['127.0.0.1','localhost'].includes(new URL(origin).hostname))
 const coachPage=await context.newPage()
 const unexpectedVoice=[]
 let greetingRequests=0
 try{
  for(const [table,file] of [
   ['personal_coaching_sessions','20261023183700_hh_personal_coaching_sessions.sql'],
   ['my_coach_protocol_records','20261122133522_hh_my_coach_durable_protocol_archive_v1_20261122.sql'],
   ['my_coach_protocol_drafts','20261125144854_hh_my_coach_private_protocol_drafts_20261125.sql'],
   ['clarity_course_runs','20261128124824_hh_coaching_bound_run_storage_v1_20261128.sql'],
  ]){
   const {rows}=await db.query('select to_regclass($1) as relation',['app_private.'+table])
   if(!rows[0].relation)await db.query(await readFile(new URL('../../supabase/migrations/'+file,import.meta.url),'utf8'))
  }
  await coachPage.addInitScript(()=>{
   window.__hhClarityMicStarts=0
   if(navigator.mediaDevices)Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{
    window.__hhClarityMicStarts++
    throw new Error('Synthetic course session has no microphone')
   }})
  })
  await coachPage.routeWebSocket('**/*',socket=>{
   if(new URL(socket.url()).pathname.startsWith('/_next/'))return socket.connectToServer()
   unexpectedVoice.push('WebSocket')
   socket.close()
  })
  await coachPage.route('**/*',route=>{
   const req=route.request(),url=new URL(req.url())
   if(url.origin!==origin)return route.abort()
   // Only the fixed English Merlin presentation is synthesized as a local WAV fixture.
   // All other archive requests retain the existing real route; no live provider is admitted.
   if(req.method()==='GET'&&url.pathname==='/api/coaching/intro/en/merlin'&&url.searchParams.get('v')==='4'&&url.searchParams.get('archive')==='1'){
    greetingRequests++
    return route.fulfill({contentType:'audio/wav',body:archivedGreetingWav()})
   }
   if(url.pathname.startsWith('/api/coaching/intro/')&&url.searchParams.get('archive')==='1')return route.continue()
   if(url.pathname.startsWith('/api/coaching/')||url.pathname.includes('/live-token')||
      (req.method()!=='GET'&&/^\/api\/app\/(my-coach|clarity-course)\//.test(url.pathname))){
    unexpectedVoice.push(req.method()+' '+url.pathname)
    return route.abort()
   }
   return route.continue()
  })
  const catalogResponse=coachPage.waitForResponse(response=>new URL(response.url()).pathname==='/api/app/clarity-course/runs'&&response.request().method()==='GET',{timeout:60000})
  const enginesResponse=coachPage.waitForResponse(response=>new URL(response.url()).pathname==='/api/app/my-coach/engines'&&response.request().method()==='GET',{timeout:60000})
  await coachPage.goto(origin+'/en/coaching/sessions?coach=merlin',{waitUntil:'domcontentloaded',timeout:90000})
  const engines=await enginesResponse
  assert.equal(engines.status(),200,'Real authenticated capability route must succeed')
  assert.equal((await engines.json()).native_free_owner,true,'Real isolated allowlisted owner must receive the owner capability')
  const catalog=await catalogResponse
  assert.equal(await catalog.request().headerValue('x-hh-account-id'),ownerId)
  assert.equal(catalog.status(),200,'The real signed-in owner catalog must work with transport writes disabled')
  assert.deepEqual((await catalog.json()).runs,[])
  const gate=coachPage.locator('[data-my-coach-greeting-gate="merlin"]')
  // Approved unbound portrait has four quick offers, not the legacy course
  // selector. Verify the real signed-in surface before entering the selected
  // course. The disclosed Relax action opens the existing native entry.
  // The isolated fixture leaves the shared allowance disabled; admission must
  // deny voice before microphone acquisition.
  const quick=gate.locator('[data-coach-approved-quick-actions]')
  await expect(quick).toBeAttached()
  await expect(quick).toHaveAttribute('aria-hidden','true')
  await expect(quick).toHaveAttribute('inert','')
  await expect(quick.locator('[data-coach-greeting-relax]')).toHaveCount(1)
  await expect(quick.locator('[data-coach-express-analysis-pending]')).toHaveCount(0)
  await expect(quick.locator('[data-coach-greeting-relax]')).toContainText('Express Relax')
  const relaxCoaches=expressRelaxCatalogIds('en')
  assert.ok(relaxCoaches.includes('merlin')&&relaxCoaches.includes('caesar'))
  assert.equal(new Set(relaxCoaches).size,relaxCoaches.length)
  await expect(quick.locator('[data-coach-greeting-relax]')).toContainText(relaxCoaches.length+' × '+(expressRelaxCatalogDurationSeconds('en')/60)+' min')
  await expect(quick.locator('[data-coach-quick-goal]')).toContainText('Basic Coaching')
  await expect(quick.locator('[data-coach-quick-pro-relax]')).toContainText('Pro: Relax Program')
  await expect(quick.locator('[data-coach-quick-pro-dreams]')).toContainText('Pro: Dreams Coaching')
  await expect(quick.locator('[data-coach-quick-pro-relax]')).toHaveAttribute('href',/\/my-coach\/programs\/advanced-anti-stress(?:\?|$)/)
  await expect(quick.locator('[data-coach-quick-pro-dreams]')).toHaveAttribute('href',/\/my-coach\/programs\/dreams-coaching(?:\?|$)/)
  const quickCoaching=quick.locator('button[data-coach-quick-goal]')
  await expect(quickCoaching).toHaveCount(1)
  await expect(quickCoaching).toHaveAttribute('data-coach-greeting-session-id','clarity_day_1')
  assert.equal(await quickCoaching.getAttribute('href'),null)
  await expect(gate.locator('[data-coach-greeting-play]')).toBeEnabled()
  await gate.locator('[data-coach-greeting-play]').click()
  await expect(quick).toHaveAttribute('data-greeting-actions-visible','true',{timeout:30000})
  await expect(quick).not.toHaveAttribute('inert','')
  const quickOffers=quick.locator(':scope > button, :scope > a')
  // Visibility attributes change before the 250ms reveal animation settles.
  // Trial actionability waits for stable geometry without activating a session.
  await quickOffers.first().click({trial:true,timeout:30000})
  const offerBoxes=await quickOffers.evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom}}))
  assert.equal(offerBoxes.length,4,'exactly four quick offers')
  for(let i=0;i<offerBoxes.length;i++){
    const diagnostic='quick offer '+(i+1)+'; boxes='+JSON.stringify(offerBoxes)
    assert.ok(offerBoxes[i].height>=44,'minimum 44px target: '+diagnostic)
    assert.ok(Math.abs(offerBoxes[i].x-offerBoxes[0].x)<2,'aligned offer left edges: '+diagnostic)
    assert.ok(Math.abs(offerBoxes[i].width-offerBoxes[0].width)<2,'matching offer widths: '+diagnostic)
    if(i)assert.ok(offerBoxes[i].y>=offerBoxes[i-1].bottom,'vertical nonoverlapping offers: '+diagnostic)
  }
  const quickRelax=quick.locator('[data-coach-greeting-relax]')
  const voiceNotice=quick.locator('[data-coach-quick-voice-notice]')
  await expect(voiceNotice).toBeVisible()
  await expect(voiceNotice).toHaveAttribute('id','hh-quick-native-voice')
  await expect(voiceNotice).toHaveText('For adults. You send microphone audio to Google Gemini Free (may train models). No personal data. Draft saved in your account.')
  await expect(quickRelax).toHaveAttribute('aria-describedby','hh-quick-native-voice')
  await expect(quick.locator('[data-coach-quick-voice-consent]')).toHaveCount(0)
  assert.equal(await coachPage.evaluate(()=>window.__hhClarityMicStarts),0)
  assert.deepEqual(unexpectedVoice,[])
  await quickRelax.click()
  const quickNativePanel=coachPage.locator('[data-coach-native-entry-panel]')
  const quickNative=quickNativePanel.locator('[data-coach-native-rehearsal="anti-stress"]')
  await expect(quickNative).toBeVisible({timeout:15000})
  await expect(quickNative.getByRole('status')).toHaveText('The shared Free Live allowance is unavailable.')
  await expect(quickNative.locator('[data-coach-microphone-icon]')).toBeDisabled()
  await verifyDeniedPortraitProtocol(coachPage,quickNative)
  assert.equal(await coachPage.evaluate(()=>window.__hhClarityMicStarts),0)
  assert.deepEqual(unexpectedVoice,[])
  await quickNativePanel.getByRole('button',{name:'Back to session selection',exact:true}).click()
  await expect(quickNativePanel).toHaveCount(0)
  await expect(coachPage.locator('[data-my-coach-live-dialogue] > header')).toBeVisible()
  await expect(quickCoaching).toBeEnabled()
  await expect(quickCoaching).toHaveAttribute('aria-describedby','hh-quick-native-voice')
  const quickUrl=coachPage.url(),quickDocument=await coachPage.evaluate(()=>performance.timeOrigin)
  const quickGreetingRequests=greetingRequests
  // A real Basic Coaching tap enters day 1 directly in the same document.
  // The real disabled-allowance response must still prevent microphone and writes.
  await quickCoaching.click()
  const quickClarity=quickNativePanel.locator('[data-coach-native-rehearsal="clarity"]')
  await expect(quickClarity).toBeVisible({timeout:15000})
  await expect(quickClarity).toHaveAttribute('data-native-session-topic','clarity_day_1')
  await expect(quickClarity.locator('select')).toHaveCount(0)

  // Owner-approved full-bleed native dialogue. No provider success, client
  // microphone or writes are needed to exercise the real signed-in layout.
  const nativeHero=quickClarity.locator('[data-native-hero-expanded]')
  const nativeHeader=coachPage.locator('[data-my-coach-live-dialogue] > header')
  await expect(nativeHeader).toBeHidden()
  await expect(nativeHero).toHaveAttribute('data-native-hero-expanded','true')
  // The visible session switcher is the portrait's top trigger. The legacy
  // lesson select belongs in the open transcript, not on the portrait.
  const nativePickerTrigger=nativeHero.locator('[data-native-session-type-trigger]')
  await expect(nativePickerTrigger).toBeVisible()
  await expect(nativePickerTrigger).toBeEnabled()
  await nativePickerTrigger.click()
  await expect(nativePickerTrigger).toHaveAttribute('aria-expanded','true')
  await expect(nativeHero.locator('[data-native-session-type-option]').first()).toBeVisible()
  await nativePickerTrigger.press('Escape')
  await expect(nativePickerTrigger).toHaveAttribute('aria-expanded','false')
  const originalViewport=coachPage.viewportSize()
  if(originalViewport){
   for(const width of [320,354,390,430]){
    await coachPage.setViewportSize({width,height:844})
    // Preserve every original bound. Return per-invariant evidence so a
    // failing runner distinguishes viewport, dock, picker and tap targets.
    await expect.poll(async()=>nativeHero.evaluate(hero=>{
     const dimensions=(item)=>item.getBoundingClientRect().toJSON()
     const b=dimensions(hero),dock=dimensions(hero.querySelector('[data-coach-call-dock]'))
     const shell=dimensions(hero.closest('[data-my-coach-live-dialogue]'))
     const picker=dimensions(hero.querySelector('[data-native-session-type-trigger]'))
     const lessonSelect=hero.parentElement.querySelector('select')
     const view=window.visualViewport?.height||window.innerHeight
     const failed=[]
     if(Math.abs(b.left-shell.left)>2||Math.abs(b.width-shell.width)>2)failed.push({check:'full-bleed',hero:b,shell})
     if(b.height<view-8)failed.push({check:'viewport-height',height:b.height,view})
     if(dock.bottom>b.bottom-5||dock.top<b.top||dock.left<b.left||dock.right>b.right)failed.push({check:'dock-bounds',dock,hero:b})
     if(picker.width<43||picker.height<43||picker.left<b.left||picker.right>b.right||picker.top<b.top||picker.bottom>dock.top)
      failed.push({check:'visible-picker-bounds',picker,hero:b,dock})
     if(lessonSelect)failed.push({check:'lesson-select-must-not-be-in-portrait'})
     ;[...hero.querySelectorAll('button')].forEach((button,index)=>{
      const rect=dimensions(button)
      if(rect.width<43||rect.height<43||rect.left<b.left||rect.right>b.right)failed.push({check:'tap-target',buttonIndex:index,rect})
     })
     return failed
    }),{timeout:5000,message:'native dialogue fills viewport with its visible switcher and controls at '+width}).toEqual([])
   }
   await coachPage.setViewportSize(originalViewport)
  }
  const nativeExpand=quickClarity.locator('[data-native-hero-expand]')
  await nativeExpand.click()
  await expect(nativeHero).toHaveAttribute('data-native-hero-expanded','false')
  await nativeExpand.click()
  await expect(nativeHero).toHaveAttribute('data-native-hero-expanded','true')
  await expect(quickClarity.getByRole('status')).toHaveText('The shared Free Live allowance is unavailable.')
  await expect(quickClarity.locator('[data-coach-microphone-icon]')).toBeDisabled()
  await verifyDeniedPortraitProtocol(coachPage,quickClarity)
  await expect(coachPage.locator('[data-coach-greeting-cinema], [data-coach-greeting-main-actions], [data-coach-greeting-tiles]')).toHaveCount(0)
  assert.equal(coachPage.url(),quickUrl)
  assert.equal(await coachPage.evaluate(()=>performance.timeOrigin),quickDocument)
  assert.equal(greetingRequests,quickGreetingRequests,'Direct entry must not replay a second greeting')
  assert.equal(await coachPage.evaluate(()=>window.__hhClarityMicStarts),0)
  assert.deepEqual(unexpectedVoice,[])
  assert.equal((await db.query('select 1 from app_private.clarity_course_runs where account_id=$1',[ownerId])).rowCount,0)
  // The legacy contract remains applicable to an explicitly selected course.
  await coachPage.goto(origin+'/en/coaching/sessions?coach=merlin&greetingProgram=clarity',{waitUntil:'domcontentloaded',timeout:90000})
  const slot=gate.locator('[data-coach-greeting-cta-slot]')
  const session=slot.locator('[data-coach-greeting-live-start]')
  const meet=slot.locator('[data-coach-greeting-quick-stack] [data-coach-greeting-acquaintance]')
  const relax=slot.locator('[data-coach-greeting-relax]')
  await expect(gate.locator('[data-coach-greeting-course]')).toHaveAttribute('data-coach-greeting-course','clarity')
  // Reserved portrait geometry keeps the actions mounted but inaccessible until playback.
  const mainActions=slot.locator('[data-coach-greeting-main-actions]')
  await expect(mainActions).toHaveAttribute('data-greeting-actions-visible','false')
  await expect(mainActions).toHaveAttribute('aria-hidden','true')
  await expect(mainActions).toHaveAttribute('inert','')
  await expect(session).toBeHidden()
  await expect(meet).toBeHidden()
  await expect(relax).toBeHidden()
  async function playArchivedGreeting(){
   const previousRequests=greetingRequests
   const archivedPlay=gate.locator('[data-coach-greeting-play]')
   await expect(archivedPlay).toBeEnabled({timeout:45000})
   await archivedPlay.click({timeout:15000})
   await expect.poll(()=>greetingRequests,{timeout:10000}).toBeGreaterThan(previousRequests)
   await expect(mainActions).toHaveAttribute('data-greeting-actions-visible','true',{timeout:30000})
  }
  await playArchivedGreeting()
  await expect(mainActions).toHaveAttribute('aria-hidden','false')
  await expect(mainActions).not.toHaveAttribute('inert','')
  await expect(meet).toBeVisible()
  await expect(relax).toBeVisible()
  await expect(session).toBeVisible()
  await expect(meet).toBeEnabled()
  await expect(relax).toBeEnabled()
  await expect(session).toBeEnabled()
  await expect(meet).toHaveAccessibleName(/Meet me/)
  const activeRelaxSeconds=expressRelaxCatalogDurationSeconds('en')
  await expect(relax).toHaveAccessibleName('Relax chat '+activeRelaxSeconds/60+' min')
  await expect(session).toHaveAccessibleName(/Coaching session.*20 min/)
  await expect(meet).toHaveAttribute('data-coach-greeting-action-seconds','180')
  await expect(relax).toHaveAttribute('data-coach-greeting-action-seconds',String(activeRelaxSeconds))
  await expect(session).toHaveAttribute('data-coach-greeting-session-id','clarity_day_1')
  // The actual allowlisted owner now receives the native entry for all three
  // greeting actions. Isolated CI has no eligible provider configuration.
  // Verify the real server denial, not a mocked success or a text fallback.
  const nativePanel=coachPage.locator('[data-coach-native-entry-panel]')
  const originalUrl=coachPage.url()
  const originalDocument=await coachPage.evaluate(()=>performance.timeOrigin)
  for(const [button,program] of [[session,'clarity'],[relax,'anti-stress'],[meet,'acquaintance']]){
   await button.click()
   const rehearsal=nativePanel.locator('[data-coach-native-rehearsal="'+program+'"]')
   await expect(rehearsal).toBeVisible({timeout:15000})
   await expect(rehearsal.getByRole('status')).toHaveText('The shared Free Live allowance is unavailable.')
   await expect(rehearsal.locator('a[href*="google-free-proof"]')).toHaveCount(0)
   // Provider denial keeps the restored native call UI idle and provisional.
   // No verified course, automatic text fallback, or example save on denial.
   const chatScreen=coachPage.locator('[data-native-chat-screen]')
   await expect(chatScreen).toHaveCount(0)
   await rehearsal.locator('[data-coach-dock-chat]').click()
   await expect(chatScreen).toHaveCount(1)
   await expect(chatScreen).toBeVisible()
   const progress=chatScreen.locator('[data-native-session-progress]')
   await expect(progress).toBeVisible()
   await expect(progress).toHaveAttribute('data-coach-stage-source',program==='anti-stress'?'native-relax-observed':'native-example-provisional')
   await expect(progress).toHaveAttribute('data-coach-stage-index','1')
   const minutes=progress.locator('[data-coach-minute-ruler]')
   await expect(minutes).toHaveAttribute('aria-valuenow','0')
   await expect(minutes).toHaveAttribute('aria-valuemax',program==='clarity'?'20':program==='anti-stress'?String(activeRelaxSeconds/60):'3')
   await expect(minutes.locator('[data-elapsed="true"]')).toHaveCount(0)
   const toggle=progress.locator('button[aria-controls="native-live-protocol"]')
   await expect(toggle).toBeVisible()
   await expect(toggle).toHaveAttribute('aria-expanded','false')
   const protocol=progress.locator('[data-native-rehearsal-protocol]')
   await expect(protocol).toHaveCount(1)
   await expect(protocol).toBeHidden()
   await toggle.click()
   await expect(toggle).toHaveAttribute('aria-expanded','true')
   await expect(protocol).toBeVisible()
   // The current draft opens first; reviewed fields are intentionally hidden
   // until their tab is selected. Exercise the three independent views.
   const protocolTabs=protocol.getByRole('tablist')
   await expect(protocolTabs.getByRole('tab')).toHaveCount(3)
   const draftTab=protocolTabs.locator('[data-native-protocol-tab="draft"]')
   const finalTab=protocolTabs.locator('[data-native-protocol-tab="final"]')
   const previousTab=protocolTabs.locator('[data-native-protocol-tab="previous"]')
   const draftPanel=protocol.locator('[data-native-protocol-tab-panel="draft"]')
   const finalPanel=protocol.locator('[data-native-protocol-tab-panel="final"]')
   const previousPanel=protocol.locator('[data-native-protocol-tab-panel="previous"]')
   await expect(draftTab).toHaveAttribute('aria-selected','true')
   await expect(draftPanel).toBeVisible()
   await expect(finalPanel).toBeHidden()
   await expect(previousPanel).toBeHidden()
   await expect(draftPanel.locator('[data-native-draft-answer]')).toHaveCount(0)
   await previousTab.click()
   await expect(previousTab).toHaveAttribute('aria-selected','true')
   await expect(previousPanel).toBeVisible()
   await expect(draftPanel).toBeHidden()
   await expect(finalPanel).toBeHidden()
   await finalTab.click()
   await expect(finalTab).toHaveAttribute('aria-selected','true')
   await expect(finalPanel).toBeVisible()
   await expect(draftPanel).toBeHidden()
   await expect(previousPanel).toBeHidden()
   await expectPendingProtocolChecks(protocol)
   if(program==='anti-stress'){
    // Five opening questions and five closing checkpoints. Provider denial
    // must keep the entire template empty and every write disabled.
    await expect(protocol).toHaveAttribute('data-express-protocol-session','express_relax_merlin')
    await expect(protocol).toHaveAttribute('data-express-protocol-version','hh-express-relax-preferences-v4-merlin')
    const expectedFields=['current_state','method_resonance','practice_permission','practice_focus','baseline_tension',
     'post_rating','change_observation','final_state','feedback','finish']
    await expect(protocol).toContainText('Captured: 0/'+expectedFields.length)
    await expect(protocol).toContainText('Saved: 0')
    const fields=protocol.locator('[data-native-protocol-field]')
    await expect(fields).toHaveCount(expectedFields.length)
    assert.deepEqual(await fields.evaluateAll(nodes=>nodes.map(node=>node.dataset.nativeProtocolField)),expectedFields)
    const finishField=protocol.locator('[data-native-protocol-field="finish"]')
    await expect(finishField.locator('dt')).toContainText('Finish')
    for(const attribute of ['data-native-capture-check','data-native-review-check']){
      const indicator=finishField.locator('input[type="checkbox"]['+attribute+']')
      await expect(indicator).toHaveAttribute(attribute,'false')
      await expect(indicator).not.toBeChecked()
      await expect(indicator).toBeDisabled()
    }
    assert.deepEqual(await protocol.locator('[data-native-protocol-stage]').evaluateAll(nodes=>nodes.map(node=>node.dataset.nativeProtocolStage)),
      ['contact','state','need','resource','baseline','integration'])
    await expect(protocol.locator('[data-native-protocol-field]:not([data-native-field-status="pending"])')).toHaveCount(0)
    await expect(fields.locator('dd > p')).toHaveCount(0)
    for(const field of await fields.all()){
      await expect(field).toBeVisible()
      await expect(field.locator('dt')).not.toHaveText('')
      await expect(field.locator('dd')).toHaveText('Awaiting answer')
      await expect(field.locator('button')).toHaveCount(0)
    }
    await expect(protocol.locator('[data-native-confirm-all]')).toHaveCount(0)
   }else{
    await expect(protocol.locator('[data-native-protocol-field]').first()).toBeVisible()
    await expect(protocol.locator('[data-native-protocol-field]:not([data-native-field-status="pending"])')).toHaveCount(0)
   }
   await expect(protocol.getByRole('button',{name:/^(Confirm answer|Skip answer|Retry save|Save example to Daybook|Confirm and save)(:|$|\s)/})).toHaveCount(0)
   await toggle.click()
   await expect(protocol).toBeHidden()
   await expect(minutes).toBeVisible()
   await chatScreen.locator('header > button').first().click()
   await expect(chatScreen).toBeHidden()
   await expect(rehearsal.locator('[data-coach-microphone-icon]')).toBeDisabled()
   await expect(coachPage.locator('[data-coach-progress-accordion]:not([data-native-session-progress]),[data-coach-fresh-s00],[data-coach-mini-live]')).toHaveCount(0)
   assert.equal(coachPage.url(),originalUrl)
   assert.equal(await coachPage.evaluate(()=>performance.timeOrigin),originalDocument)
   assert.equal(await coachPage.evaluate(()=>window.__hhClarityMicStarts),0)
   assert.deepEqual(unexpectedVoice,[])
   await nativePanel.getByRole('button',{name:'Back to session selection',exact:true}).click()
   await expect(nativePanel).toHaveCount(0)
  }
  assert.equal((await db.query('select 1 from app_private.clarity_course_runs where account_id=$1',[ownerId])).rowCount,0)

  // Change only the capabilities displayed in this isolated browser. Keep
  // real auth, account-scoped reads and provider denial in both cases.
  let publicPractice=true
  await coachPage.route('**/api/app/my-coach/engines',async route=>{
   const response=await route.fetch()
   assert.equal(response.status(),200)
   const data=await response.json()
   assert.equal(data.native_free_owner,true)
   assert.equal(data.native_practice_access,true)
   return route.fulfill({response,json:{...data,native_free_owner:false,native_practice_access:publicPractice}})
  })
  await coachPage.goto(originalUrl,{waitUntil:'domcontentloaded',timeout:90000})
  await playArchivedGreeting()
  await expect(session).toBeEnabled()
  await session.click()
  const memberEntry=nativePanel.locator('[data-coach-native-rehearsal="clarity"]')
  await expect(memberEntry).toBeVisible({timeout:15000})
  await expect(memberEntry.getByRole('status')).toHaveText('The shared Free Live allowance is unavailable.')
  assert.equal(await coachPage.evaluate(()=>window.__hhClarityMicStarts),0)
  assert.deepEqual(unexpectedVoice,[])

  // Exercise the existing private-client fallback with public voice disabled.
  publicPractice=false
  await coachPage.goto(origin+'/en/coaching/sessions?coach=merlin&greetingProgram=clarity',{waitUntil:'domcontentloaded',timeout:90000})
  await playArchivedGreeting()
  await expect(session).toBeVisible({timeout:30000})
  await expect(session).toBeEnabled()
  await coachPage.evaluate(()=>{window.__hhClarityGreetingDocument='owner-main-entry'})
  await session.click()
  const rail=coachPage.locator('[data-coach-progress-accordion]')
  const release=resolveClarityDialogueRelease('clarity_day_1')
  const scenario=clarityReleaseScenario('clarity_day_1',release.id,'en')
  await expect(rail).toBeVisible({timeout:15000})
  assert.equal(await coachPage.evaluate(()=>window.__hhClarityGreetingDocument),'owner-main-entry',
    'One prepared main tap must reach the session in the same document, without a second greeting or a restored gesture')
  await expect(rail).toHaveAttribute('data-coach-contract-kind','course-ready')
  await expect(rail).toHaveAttribute('data-coach-course-session-id','clarity_day_1')
  await expect(rail).toHaveAttribute('data-coach-dialogue-release',release.id)
  await expect(rail).toHaveAttribute('data-coach-scenario-version',scenario.version)
  assert.deepEqual(await rail.locator('[data-group-progress]').evaluateAll(nodes=>nodes.map(node=>node.dataset.stageId)),scenario.stages.map(stage=>stage.id))
  const checkpointIds=scenario.fields.filter(field=>field.stage!=='contact').map(field=>field.id)
  assert.deepEqual(await rail.locator('[data-course-field-status]').evaluateAll(nodes=>nodes.map(node=>node.dataset.stageId)),checkpointIds)
  await expect(rail.locator('[data-evidence-checked="true"],[data-client-evidence]')).toHaveCount(0)
  await expect(rail.locator('[data-coach-minute-ruler]')).toHaveAttribute('aria-valuenow','0')
  assert.equal(await coachPage.evaluate(()=>window.__hhClarityMicStarts),0)
  assert.deepEqual(unexpectedVoice,[])
  // Ineligible live voice must stay unavailable. An explicit text choice then
  // reaches the same owner-bound S00; no private voice fixture may relabel it Free.
  const preparations=[],trainingChecks=[]
  await coachPage.route('**/api/app/my-coach/acquaintance/free-pilot',route=>{
   const request=route.request()
   if(request.method()!=='GET')return route.fallback()
   assert.equal(request.headers()['x-hh-account-id'],ownerId)
   trainingChecks.push(request.method())
   return route.fulfill({json:{available:false,reason:'eligible_training_entry_required'}})
  })
  await coachPage.route('**/api/app/my-coach/session',route=>{
   const request=route.request(),body=request.postDataJSON()
   if(request.method()!=='POST'||body.entryKind!=='acquaintance'||body.action!=='prepare-text')return route.fallback()
   assert.equal(request.headers()['x-hh-account-id'],ownerId)
   assert.equal(body.personaId,'merlin')
   assert.equal(body.locale,'en')
   assert.equal(body.policyVersion,ACQUAINTANCE_TEXT_POLICY_VERSION)
   assert.equal(body.reuseProfile,true)
   preparations.push(body.action)
   return route.fulfill({json:{recovery:{proof:'isolated-first-visit',modes:['start'],facts:[]}}})
  })
  await coachPage.goto(origin+'/en/coaching/sessions?coach=merlin&clarityDay=1',{waitUntil:'domcontentloaded',timeout:90000})
  await playArchivedGreeting()
  await expect(meet).toBeVisible()
  await expect(meet).toBeEnabled()
  await meet.click()
  const s00=coachPage.locator('[data-coach-fresh-s00]')
  await expect(s00.getByRole('alert')).toBeVisible()
  const chooseText=s00.getByRole('button',{name:'Choose text mode',exact:true})
  await expect(chooseText).toBeVisible()
  assert.deepEqual(trainingChecks,['GET'])
  assert.deepEqual(preparations,[],'Voice intent must not initialize a text or private-voice encounter')
  assert.equal(await coachPage.evaluate(()=>window.__hhClarityMicStarts),0)
  await chooseText.click()
  const confirm=s00.getByRole('button',{name:'Start introduction',exact:true})
  await expect(confirm).toBeEnabled()
  assert.deepEqual(preparations,['prepare-text'])
  assert.equal(await coachPage.evaluate(()=>window.__hhClarityMicStarts),0)
  await confirm.click()
  await expect(coachPage.locator('[data-coach-session-kind="acquaintance"]')).toBeVisible()
  await expect(gate).toHaveCount(0)
  await expect(coachPage.getByRole('button',{name:'Start in text',exact:true})).toBeVisible()
  assert.equal(new URL(coachPage.url()).searchParams.get('greetingProgram'),'acquaintance')
  assert.equal(new URL(coachPage.url()).searchParams.has('clarityDay'),false)
  assert.equal(await coachPage.evaluate(()=>window.__hhClarityMicStarts),0)
  assert.deepEqual(unexpectedVoice,[])
  assert.equal((await db.query('select 1 from app_private.clarity_course_runs where account_id=$1',[ownerId])).rowCount,0)

 }finally{await coachPage.close()}
}
