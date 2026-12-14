import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EXPRESS_ANALYSIS_FIELDS,EXPRESS_ANALYSIS_COPY,EXPRESS_ANALYSIS_SECONDS,expressAnalysisHref} from '../lib/coaching/express-analysis-intake.mjs';
import {COACHING_FIELDS} from '../lib/coaching/intake-model.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Express analysis uses the existing intake, with mandatory fields and three locales',()=>{assert.equal(EXPRESS_ANALYSIS_SECONDS,340);assert.deepEqual([...EXPRESS_ANALYSIS_FIELDS],['request','occupation','biggestDifficulty','concernDuration','attempts','attemptsResult','idealOutcome','importance','alreadyDone','resources','sessionOutcome','priorityQuestion','extraContext']);for(const field of COACHING_FIELDS.filter(f=>f.required))assert.ok(EXPRESS_ANALYSIS_FIELDS.includes(field.id));for(const id of EXPRESS_ANALYSIS_FIELDS)assert.ok(COACHING_FIELDS.some(f=>f.id===id));for(const lang of ['ru','en','es']){assert.equal(EXPRESS_ANALYSIS_COPY[lang].questions.length,EXPRESS_ANALYSIS_FIELDS.length);assert.equal(expressAnalysisHref(lang),'/'+lang+'/coaching/intake?express=1');}assert.equal(expressAnalysisHref('invalid'),'/en/coaching/intake?express=1');});
test('Express analysis enters the existing form, preserves required answers and explicit private voice entry',()=>{const sheet=read('components/my-coach-course-sheet.jsx'),catalog=read('components/my-coach-catalog.jsx'),form=read('components/coaching-intake-form.tsx'),page=read('app/[locale]/coaching/intake/page.tsx');assert.ok(sheet.includes('href={expressAnalysisHref(lang,personaId)}'));assert.ok(!catalog.includes('data-my-coach-express-analysis'),'No duplicate main portrait CTA; Express Analysis remains available in the coach course sheet');assert.ok(page.includes('initialExpressMode={query?.express === "1" && !privateCopyMode}'));assert.ok(form.includes('expressField?.required'));assert.ok(form.includes('(!expressMode || expressDone) && <section'));assert.ok(form.includes('(!freeDiagnosticLinked&&!expressMode)||option'));assert.ok(form.includes('void submitDiagnostic()'));assert.ok(!read('lib/coaching/express-analysis-intake.mjs').includes('fetch('));});

test('Express Analysis uses a scoped consented recorder, with no provider activation by draft review',()=>{const form=read('components/coaching-intake-form.tsx'),panel=read('components/express-analysis-voice-panel.jsx');assert.ok(form.includes('<ExpressAnalysisVoicePanel'));assert.ok(panel.includes('createAnalysisJournalSaver(appFetch,owner,coach,lang)'));assert.ok(panel.includes('recoverAnalysisJournalOutbox({fetcher:appFetch,accountId:id,personaId:coach,locale:lang'));assert.ok(panel.includes('voiceConsent&&storageConsent'));});

test('Four portrait actions preserve direct coaching and the course sheet retains the separate private analysis entry',()=>{
 const gate=read('components/my-coach-greeting-gate.jsx'),sheet=read('components/my-coach-course-sheet.jsx');
 const stack=gate.slice(gate.indexOf('{quickLanding&&<div className={styles.approvedQuickActions}'),gate.indexOf('{!expressIntent&&!quickLanding&&'));
 for(const marker of ['data-coach-greeting-relax','data-coach-quick-goal','data-coach-quick-pro-relax','data-coach-quick-pro-dreams'])assert.ok(stack.includes(marker),marker);
 assert.match(stack,/<button type="button"[^>]*data-coach-quick-goal[^>]*onClick=\{event=>choosePrimarySession\(event.nativeEvent.isTrusted\)\}/);
 assert.ok(!stack.includes('expressAnalysisHref'));
 assert.ok(!stack.includes("coachCourseEntryHref(lang,'clarity',personaId)"));
 assert.ok(sheet.includes('<a className={styles.topics} data-coach-course-express-analysis data-coach-greeting-action-seconds={EXPRESS_ANALYSIS_SECONDS} href={expressAnalysisHref(lang,personaId)}'));
 assert.match(sheet,/entry\.href\?\(entry\.id==='express-coaching'\?\s*<a[^>]*data-coach-course-express-analysis/);
 assert.match(sheet,/sessions\?<div className=\{styles\.coach\}.*:<CourseCatalog /);
 for(const lang of ['ru','en','es'])for(const coach of ['mira','max','sofia','alex','merlin','harry','genie'])assert.equal(expressAnalysisHref(lang,coach),'/'+lang+'/coaching/intake?express=1&coach='+coach);
});

test('Compact native Free relax entry uses inline disclosure and explicit launch without redundant confirmation',()=>{const gate=read('components/my-coach-greeting-gate.jsx');assert.ok(!gate.includes('window.confirm'));assert.ok(gate.includes('data-coach-quick-voice-notice'));assert.ok(gate.includes('hh-quick-native-voice'));assert.ok(gate.includes('onClick={event=>void openRelax(event.nativeEvent.isTrusted)}'));assert.ok(!gate.includes('setQuickVoiceConsent'));assert.ok(!gate.includes('data-coach-quick-voice-consent'));});

test('Express Analysis timing never finishes the attempt and drawings are sent only via messenger',async()=>{
 const {analysisDrawingMessengerLinks}=await import('../lib/coaching/express-analysis-intake.mjs')
 for(const locale of ['ru','en','es']){
  const links=analysisDrawingMessengerLinks(locale,'HH-A1B2C3D4E5F6')
  assert.equal(new URL(links.telegram).origin,'https://t.me')
  assert.equal(new URL(links.whatsapp).origin,'https://wa.me')
  assert.match(EXPRESS_ANALYSIS_COPY[locale].drawing,/Telegram.*WhatsApp/)
  assert.ok(decodeURIComponent(links.whatsapp).includes('HH-A1B2C3D4E5F6'))
 }
 assert.throws(()=>analysisDrawingMessengerLinks('ru','private-answer'),/ANALYSIS_DRAWING_REFERENCE_INVALID/)
 for(const locale of ['ru','en','es']){
  const linked=analysisDrawingMessengerLinks(locale,'HH-A1B2C3D4E5F6','telegram')
  assert.equal(new URL(linked.telegram).pathname,'/holistichouse_bot')
  assert.equal(new URL(analysisDrawingMessengerLinks(locale).telegram).pathname,'/holistichouse')
  assert.equal(new URL(analysisDrawingMessengerLinks(locale,'HH-A1B2C3D4E5F6','whatsapp').whatsapp).pathname,'/14376066502')
 }
 assert.throws(()=>analysisDrawingMessengerLinks('ru',null,'telegram'),/ANALYSIS_DRAWING_CHANNEL_INVALID/)
 assert.throws(()=>analysisDrawingMessengerLinks('ru','HH-A1B2C3D4E5F6','email'),/ANALYSIS_DRAWING_CHANNEL_INVALID/)
 const voice=read('components/express-analysis-voice-panel.jsx'),submission=read('components/express-analysis-submission-panel.jsx')
 assert.ok(voice.includes('onExpressDeadline={onConnectionBoundary}'))
 assert.ok(!voice.includes('onExpressDeadline={openReview}'))
 assert.ok(!voice.includes('remainingMs'))
 assert.ok(submission.includes('data-analysis-drawing-channel="telegram"'))
 assert.ok(submission.includes('data-analysis-drawing-channel="whatsapp"'))
 assert.ok(!submission.includes('type="file"'))
 assert.ok(!submission.includes("ROOT+'/media'"))
})

test('Verified messenger submission uses one scoped receipt; manual WhatsApp is not verification',()=>{
 const panel=read('components/express-analysis-submission-panel.jsx'),repo=read('lib/app/express-analysis-submission.js'),sql=read('sql/express-analysis-whatsapp-crm-proposed.sql'),owner=read('components/app/messages-simple-inbox.jsx')
 assert.ok(panel.includes("appFetch('whatsapp-link'"))
 assert.ok(panel.includes("waVerified?submit('whatsapp'):connectWhatsApp()"))
 assert.ok(panel.includes("waAvailable?<button"))
 assert.ok(repo.includes("HH_MY_COACH_EXPRESS_ANALYSIS_WHATSAPP_ENABLED==='true'"))
 assert.ok(repo.includes("HH_CRM_WA_ACCOUNT_LINK_PILOT_ENABLED!=='true'"))
 assert.ok(repo.includes("verifiedWhatsAppThread(db,config,env,true)"))
 assert.ok(repo.includes("channel==='whatsapp'?'whatsapp_thread_id':'telegram_thread_id'"))
 assert.ok(repo.includes('scopeId(config,actor,input.attemptId)'))
 assert.ok(sql.includes('app_private.session_active()'))
 assert.ok(sql.includes('app_private.crm_google_whatsapp_links'))
 assert.ok(sql.includes("s.stage='stopped'"))
 assert.ok(sql.includes('as restrictive for insert to hh_app_backend'))
 assert.ok(sql.includes('from public,anon,authenticated'))
 assert.ok(owner.includes('selected.item.whatsappThreadId||selected.item.telegramThreadId'))
})

test('private voice admission uses server-owned registry pin and the shared compiler before provider socket',()=>{
 const route=read('app/api/app/my-coach/express-analysis-live/route.js'),journal=read('lib/app/daybook-journal.js'),compiler=read('lib/coaching/express-analysis-voice.mjs'),studio=read('app/admin/learning/protocols/protocol-studio.jsx')
 assert.ok(route.includes("readSavedCoachSkillInstruction(config,actor,entry.personaId,'balanced',entry.locale)"))
 assert.ok(route.includes('readPublishedCoachLiveVoice(config,actor,entry.personaId,entry.locale)'))
 assert.ok(route.includes("analysisVoiceInstruction(entry.personaId,entry.locale,claim.analysisProtocol,claim.analysisTemplate,skillInstruction,voiceDeliveryProfile)"))
 assert.ok(route.indexOf('analysisVoiceInstruction(entry.personaId')<route.indexOf('upstream=new WebSocket'))
 assert.ok(journal.includes('resolveExpressAnalysisPrompt(db,payload.analysisPromptPin)'))
 assert.ok(journal.includes('analysisPromptPin:analysisPrompt.pin'))
 assert.ok(journal.includes('analysisPromptPin:existing.analysisPromptPin'))
 assert.ok(compiler.includes('compileCoachLivePrompt({'))
 assert.ok(compiler.includes('scenario:[template.sessionPrompt.body[locale]]'))
 assert.ok(studio.includes('data-session-prompt-studio'))
 assert.ok(studio.includes("input('sessionPrompt'"))
})

import {SPECIALIST_COPY,specialistAudioPath,specialistMessengerUrl,specialistRequestReference,specialistRequestEnvelope,specialistReply} from '../lib/coaching/express-analysis-specialist.mjs'
test('specialist completion uses neutral receipt, fixed voice and verified direct sender',()=>{
 const ref='HH-A1B2C3D4E5F6',now=Date.now(),msg='HH_SPECIALIST '+ref
 for(const locale of ['ru','en','es']){assert.ok(SPECIALIST_COPY[locale].intro.length<500);assert.ok(specialistReply(locale,ref).includes(ref+' PORTRAIT'));for(const coach of ['mira','max','sofia','alex','merlin','harry','genie'])assert.equal(specialistAudioPath(coach,locale),locale==='es'?null:'/api/coaching/intro/'+locale+'/'+coach+'?v=17')}
 for(const channel of ['telegram','whatsapp'])assert.equal(new URL(specialistMessengerUrl(channel,ref)).searchParams.get('text'),msg)
 assert.equal(specialistMessengerUrl('email',ref),null);assert.equal(specialistMessengerUrl('telegram','private protocol'),null);assert.equal(specialistRequestReference(msg+' other'),null)
 const tg={type:'incoming',rawText:msg,userId:'123456789',eventId:'tg:123',messageId:'tg:123456789:23',sentAt:now,analysisDirectPeer:true},wa={type:'incoming',rawText:msg,userId:'14371234567',accountId:'12345678',eventId:'wa:wamid.abcdefgh',messageId:'wa:wamid.abcdefgh',sentAt:now,waProviderSentAt:now,analysisDirectPeer:true}
 for(const [channel,event] of [['telegram',tg],['whatsapp',wa]]){assert.equal(specialistRequestEnvelope(channel,event,now).reference,ref);for(const patch of [{analysisDirectPeer:false},{stop:true},{callbackId:'abc'},{photoFileId:'abc'},{sentAt:now-601000},{rawText:msg+' other'}])assert.equal(specialistRequestEnvelope(channel,{...event,...patch},now),null)}
 const panel=read('components/express-analysis-submission-panel.jsx'),hook=read('app/api/app/crm/messenger/webhook/[provider]/route.js'),store=read('lib/crm/messenger-webhook.js'),audio=read('app/api/coaching/intro/[locale]/[coach]/route.js');assert.ok(panel.includes('data-express-analysis-specialist-dialog')&&panel.includes('MyCoachMotionMedia')&&panel.includes('includeTranscript:false')&&panel.includes('window.location.assign(destination)'));assert.ok(hook.includes("processExpressAnalysisSpecialistPrompt('telegram'")&&hook.includes("processExpressAnalysisSpecialistPrompt('whatsapp'"));assert.ok(store.includes('hh_express_analysis_drawing_target_v1')&&store.includes('express-analysis-specialist-event'));assert.ok(audio.includes('specialistRecording?SPECIALIST_COPY[locale].intro')&&audio.includes('specialistRecording||moduleRecording||openingRecording||voiceName'))
})


// Public names must never conflate the personal-analysis intake with goal coaching.
import {test as publicProductNameTest} from 'node:test'
import publicProductNameAssert from 'node:assert/strict'
publicProductNameTest('Basic Interview and Basic Coaching use distinct stable names in RU/EN/ES without changing routes',async()=>{
 const {coachCourseTitle,coachCourseEntryHref}=await import('../lib/coaching/course-catalog.mjs')
 const {EXPRESS_ANALYSIS_COPY,EXPRESS_ANALYSIS_FIELDS,expressAnalysisHref}=await import('../lib/coaching/express-analysis-intake.mjs')
 const {publicCoachOffers}=await import('../lib/coaching/public-coach-offers.mjs')
 const {coachCourseMenuEntries}=await import('../lib/coaching/my-coach-course-menu.mjs')
 const {coachCourseLaunchHref}=await import('../lib/coach-course-launch.mjs')
 for(const locale of ['ru','en','es']){
  const offers=publicCoachOffers(locale,{})
  const basic=offers.find(o=>o.id==='basic-coaching')
  const menu=coachCourseMenuEntries(locale,'mira',offers)
  const interview=menu.find(o=>o.id==='express-coaching')
  const coaching=menu.find(o=>o.id==='life-coaching')
  publicProductNameAssert.equal(EXPRESS_ANALYSIS_COPY[locale].title,'Basic Interview')
  publicProductNameAssert.equal(interview.title,'Basic Interview')
  publicProductNameAssert.equal(interview.href,expressAnalysisHref(locale,'mira'))
  publicProductNameAssert.equal(interview.href,'/'+locale+'/coaching/intake?express=1&coach=mira')
  publicProductNameAssert.equal(EXPRESS_ANALYSIS_COPY[locale].questions.length,EXPRESS_ANALYSIS_FIELDS.length)
  publicProductNameAssert.equal(coachCourseTitle('clarity',locale),'Basic Coaching')
  publicProductNameAssert.equal(basic.title,'Basic Coaching')
  publicProductNameAssert.equal(basic.count,1)
  publicProductNameAssert.equal(basic.durationMinutes,20)
  publicProductNameAssert.equal(basic.amount,0)
  publicProductNameAssert.equal(coaching.title,'Basic Coaching')
  publicProductNameAssert.equal(coaching.href,coachCourseLaunchHref(locale,'basic-coaching','mira'))
  publicProductNameAssert.equal(coachCourseEntryHref(locale,'clarity','mira'),'/'+locale+'/coaching/sessions?coach=mira&clarityDay=1')
  publicProductNameAssert.notEqual(coaching.href,interview.href)
 }
})
