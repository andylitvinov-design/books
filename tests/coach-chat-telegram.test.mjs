import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coachTelegramNotice,coachTelegramShare,coachTelegramState,validCoachTelegramRequest} from '../lib/app/coach-chat-telegram.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {coachChannelEntry} from '../lib/coaching/goal-entry-link.mjs'
import {interpretTelegramClientUpdate} from '../lib/app/client-telegram-policy.js'
const id='7ed3f68f-09b9-4b20-9f45-960fb817593a'
const input={locale:'ru',coachId:'mira',protocolId:null,consent:true,verifiedAt:'2026-10-30T19:08:01.321456Z'}
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')

test('each public coach and language opens only the written channel; manual sharing excludes private IDs',()=>{
 for(const locale of ['ru','en','es']){
  for(const coachId of PUBLIC_COACH_PERSONA_IDS){
   const share=new URL(coachTelegramShare(locale,coachId))
   const target=new URL(share.searchParams.get('url'))
   assert.equal(share.origin+share.pathname,'https://t.me/share/url')
   assert.equal(target.origin+target.pathname,'https://holistichouse.vercel.app/'+locale+'/coaching/sessions')
   assert.deepEqual([...target.searchParams.keys()],['coach','entry'])
   assert.equal(target.searchParams.get('coach'),coachId)
   assert.deepEqual(coachChannelEntry(Object.fromEntries(target.searchParams)),{kind:'written-chat',draftId:null})
   assert.equal(share.searchParams.get('text'),coachTelegramNotice({locale,coachId}).text)
   assert.ok(!share.href.includes(id))
  }
  assert.equal(coachTelegramNotice({locale}).url,'https://holistichouse.vercel.app/'+locale+'/app/messages?section=chats')
  assert.equal(coachTelegramNotice({locale,protocolId:id}).url,'https://holistichouse.vercel.app/'+locale+'/app/protocols/'+id)
 }
 assert.equal(coachTelegramShare('en','mira&chatDraft='+id),null)
 assert.equal(coachTelegramShare('fr'),null)
})
test('no caller-provided recipient, content, unsafe protocol, unconsented send or ambiguous target',()=>{
 assert.ok(validCoachTelegramRequest(input))
 assert.ok(validCoachTelegramRequest({...input,coachId:null,protocolId:id}))
 for(const patch of [{coachId:null,protocolId:'bad'},{coachId:[]},{locale:['ru']},{consent:1},{verifiedAt:'now'},
  {protocolId:id},{chatId:12},{text:'client words'},{url:'https://example.org'},{locale:'../api'}])
  assert.equal(validCoachTelegramRequest({...input,...patch}),false)
})
test('connected, pending, disabled and opted-out have different actions',()=>{
 const channel={status:'connected',verifiedAt:input.verifiedAt,topics:{messages:true,reports:false}}
 const view={verificationAvailable:true,sendingEnabled:true,channels:{telegram:channel}}
 assert.equal(coachTelegramState(view),'ready')
 assert.equal(coachTelegramState(view,true),'reportsOff')
 assert.equal(coachTelegramState({...view,sendingEnabled:false}),'paused')
 assert.equal(coachTelegramState({...view,verificationAvailable:false}),'unavailable')
 for(const [patch,state] of [[{reconnectPending:true},'pending'],[{status:'pending'},'pending'],
  [{status:'not_connected'},'disconnected'],[{topics:{messages:false}},'messagesOff'],[{verifiedAt:null},'error']])
  assert.equal(coachTelegramState({...view,channels:{telegram:{...channel,...patch}}}),state)
})
test('a forwarded start or another bot command cannot link a private recipient',()=>{
 const env={HH_CLIENT_TG_BOT_USERNAME:'ExampleTestBot',HH_CLIENT_TG_BOT_TOKEN:'12345678:'+'x'.repeat(36)}
 const command=' '+('z'.repeat(32))
 const parse=(patch={})=>interpretTelegramClientUpdate({update_id:7,message:{
  text:'/start'+command,chat:{type:'private',id:123456},from:{id:123456},...patch}},env)
 assert.equal(parse().type,'link')
 assert.equal(parse({text:'/start@exampletestbot'+command}).type,'link')
 assert.equal(parse({text:'/stop@ExampleTestBot'}).type,'stop')
 for(const patch of [{forward_origin:{}},{is_automatic_forward:true},{forward_from:{}},{via_bot:{}},
  {text:'/start@anotherbot'+command},{text:'/stop@anotherbot'},{chat:{id:123456,type:'channel'}}])
  assert.equal(parse(patch),null)
})
test('entry overrides the cinematic hide rule, history cannot push new replies out of the log',()=>{
 const css=read('components/my-coach-live-dialogue.module.css'),ui=read('components/my-coach-live-dialogue.jsx')
 for(const id of ['data-coach-open-written-chat','data-coach-channel-entry']){
  const selector='.root[data-my-coach-immersive-session][data-coach-greeting-stage="introduction"] > ['+id+']'
  assert.ok(css.indexOf(selector)>css.indexOf('> :not(.sessionTopbar):not([data-my-coach-greeting-gate])'))
 }
 assert.ok(ui.includes("choice==='chat'?channelHref('written-chat',switchChannelId)"))
 assert.ok(ui.lastIndexOf('<CoachChatProtocolCards')>0)
 assert.ok(ui.lastIndexOf('<CoachChatProtocolCards')<ui.indexOf('ref={transcriptRef} role="log"'))
 assert.ok(ui.lastIndexOf('<CoachChatTelegram')<ui.indexOf('ref={transcriptRef} role="log"'))
 const send=read('app/api/app/my-coach/chat-telegram/route.js')
 assert.match(send,/requireSameOrigin\(request,config\)/)
 assert.match(send,/await auth\.verified\(\)/)
 assert.match(send,/request\.headers\.get\('x-hh-account-id'\)!==actor.id/)
 assert.match(send,/headers:PRIVATE_HEADERS/)
})

test('Google sign-in from Telegram returns to the exact coach or inbox, without private navigation state',async()=>{
 const {safePageAuthReturnPath,pageAuthReturnPath,pageAuthSuccessPath,coachOnboardingPath,coachOnboardingReturn}=await import('../lib/app/page-auth-continuation.mjs')
 const {classifyHolisticHouseNativeAuth}=await import('../lib/native/deep-link-policy.js')
 const action='my-coach-action'
 for(const locale of ['ru','en','es']){
  for(const coachId of [null,...PUBLIC_COACH_PERSONA_IDS]){
   const url=new URL(coachTelegramNotice({locale,coachId}).url)
   const path=url.pathname+url.search
   assert.equal(pageAuthReturnPath(url.href,action,locale),path)
   assert.equal(safePageAuthReturnPath(path,action,locale),true)
   const success=pageAuthSuccessPath(path,action,locale)
   assert.equal(success,path+'&hh_resume='+action)
   assert.equal(pageAuthReturnPath(success,action,locale),path)
   const setup=new URL(coachOnboardingPath(path,locale,true),url)
   assert.equal(coachOnboardingReturn(setup.searchParams),success)
   assert.ok(!setup.href.includes(id))
   const callback=new URL('holistichouse://auth/callback')
   callback.search=new URLSearchParams({locale,continue:action,returnPath:path,code:'synthetic'})
   assert.equal(classifyHolisticHouseNativeAuth(callback.href).kind,'hh-auth')
   for(const extra of ['&chatDraft='+id,'&recipient=someone','&entry=written-chat','&coach=max','&next=https://example.org','&section=orders','&goalCourse=goal_result','&token=abc']){
    assert.equal(safePageAuthReturnPath(path+extra,action,locale),false)
    // The local resume picker may carry a valid draft, but it must be
    // stripped from every public callback, even before Cabinet onboarding.
    const safe=pageAuthReturnPath(path+extra,action,locale)
    assert.equal(safe,coachId&&extra==='&chatDraft='+id?path:null)
    assert.ok(!safe?.includes(id))
    assert.equal(coachOnboardingPath(path+extra,locale),null)
   }
   assert.equal(safePageAuthReturnPath(path,action,locale==='ru'?'en':'ru'),false)
   assert.equal(safePageAuthReturnPath(path,'goal-daybook',locale),false)
   assert.equal(pageAuthReturnPath('https://elsewhere.invalid'+path,action,locale),null)
  }
  for(const suffix of ['?coach=unknown&entry=written-chat','?coach=mira&entry=resume-call','?entry=written-chat']){
   assert.equal(safePageAuthReturnPath('/'+locale+'/coaching/sessions'+suffix,action,locale),false)
  }
 }
})
