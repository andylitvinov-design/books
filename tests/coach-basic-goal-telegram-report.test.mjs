import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {issueBasicGoalReportCode,readBasicGoalReportCode,basicGoalReportNotice,basicGoalTelegramStartUrl,parseBasicGoalTelegramRequest} from '../lib/app/basic-goal-telegram-code.mjs'
import {basicGoalSavedReport} from '../lib/coaching/basic-goal-saved-report.mjs'
import {BASIC_GOAL_MEASURED_RELEASE as release,BASIC_GOAL_MEASURED_VERSION as version} from '../lib/coaching/basic-coaching-measurements.mjs'
import {authoredProtocolTemplates} from '../lib/coaching/protocol-template-seed.mjs'
const config={encryptionKey:Buffer.alloc(32,42)},other={encryptionKey:Buffer.alloc(32,43)}
const now=1796479800000,id='550e8400-e29b-41d4-a716-446655440000'
test('Telegram reference fits start limit and cannot authorize or reveal a private report',()=>{
 for(const locale of ['en','ru','es']){
  const code=issueBasicGoalReportCode({id,locale},config,'start',now)
  assert.equal(code.length,64);assert.match(code,/^bc8_[A-Za-z0-9_-]{60}$/)
  assert.ok(!code.includes(id));assert.deepEqual(readBasicGoalReportCode(code,config,'start',now),{id,locale})
  assert.equal(readBasicGoalReportCode(code,other,'start',now),null)
  assert.equal(readBasicGoalReportCode(code,config,'view',now),null)
  assert.equal(readBasicGoalReportCode(code,config,'start',now+900000),null)
  const corrupt=code.slice(0,20)+(code[20]==='A'?'B':'A')+code.slice(21)
  assert.equal(readBasicGoalReportCode(corrupt,config,'start',now),null)
  assert.equal(basicGoalTelegramStartUrl('ValidExampleBot',code),'https://t.me/ValidExampleBot?start='+code)
  assert.equal(basicGoalTelegramStartUrl('evil.com/x',code),null)
  const view=issueBasicGoalReportCode({id,locale},config,'view',now)
  const notice=basicGoalReportNotice(locale,view)
  assert.equal(notice.url,'https://holistichouse.vercel.app/'+locale+'/app/my-coach-report/'+view)
  assert.ok(!JSON.stringify(notice).includes(id));assert.equal(readBasicGoalReportCode(view,config,'view',now+7*86400000),null)
 }
})
test('only a timely private user /start is interpreted as an explicit report request',()=>{
 const code=issueBasicGoalReportCode({id,locale:'ru'},config,'start',now)
 const event={update_id:42,message:{chat:{type:'private',id:123456},from:{is_bot:false,id:123456},text:'/start '+code,date:now/1000}}
 assert.deepEqual(parseBasicGoalTelegramRequest(event,now),{code,chatId:'123456',updateId:42})
 assert.equal(parseBasicGoalTelegramRequest({...event,message:{...event.message,chat:{type:'group',id:123456}}},now),null)
 assert.equal(parseBasicGoalTelegramRequest({...event,message:{...event.message,from:{is_bot:false,id:987654}}},now),null)
 assert.equal(parseBasicGoalTelegramRequest(event,now+601000),null)
})
test('wrong release, missing exact pin, paused or unsaved protocol never qualifies for Telegram report',()=>{
 const t=authoredProtocolTemplates().find(x=>x.template.sessionId==='clarity_day_1'&&x.template.releaseId===release).template
 assert.equal(t.schemaVersion,version);assert.equal(t.fields.length,37)
 for(const patch of [{},{dialogueRelease:'clarity-20261204-goal'},{courseSessionId:'clarity_day_2'},{template:null},{templateVersion:'wrong'},{clarityTimeLimitReached:false},{savedAt:null}]){
  const protocol={id,locale:'ru',courseSessionId:'clarity_day_1',dialogueRelease:release,courseScenarioVersion:version,template:t,templateVersion:t.templateVersion,clarityTimeLimitReached:true,provenance:'client_reviewed_dialogue',savedAt:'2026-12-05T12:00:00Z',turns:[],...patch}
  // Even the correctly pinned record is rejected without confirmed evidence.
  assert.equal(basicGoalSavedReport(protocol),null)
 }
})
test('completion and bot route preserve exact saved owner authorization; link is not a bearer report',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const modal=read('components/my-coach-live-dialogue.jsx')
 assert.match(modal,/dialogueRelease===BASIC_GOAL_MEASURED_RELEASE&&courseScenarioVersion===BASIC_GOAL_MEASURED_VERSION&&clarityTimeLimit.current===true/)
 const control=read('components/basic-goal-telegram-completion.jsx')
 assert.match(control,/await onSave\(\)!==true/)
 assert.match(control,/body:JSON.stringify\(\{id,consent:true\}\)/)
 const issue=read('app/api/app/my-coach/protocol/telegram/route.js')
 assert.match(issue,/readMyCoachProtocol\(config,actor,input.id\)/)
 assert.match(issue,/requireSameOrigin\(request,config\)/)
 assert.match(issue,/requireWebhook:true/)
 const report=read('app/[locale]/app/my-coach-report/[code]/page.jsx')
 assert.match(report,/createRequestAuth[\s\S]*\.verified\(\)/)
 assert.match(report,/readMyCoachProtocol\(config,actor,ref.id\)/)
 const webhook=read('app/api/app/notification-channels/telegram/webhook/route.js')
 assert.ok(webhook.indexOf('verifyClientTelegramSecret(request.headers')<webhook.indexOf('await receiveBasicGoalTelegramReportRequest(config,update)'))
 assert.ok(webhook.indexOf('await receiveBasicGoalTelegramReportRequest(config,update)')<webhook.indexOf('await receiveOwnerTelegramVideoWebhook'))
})
