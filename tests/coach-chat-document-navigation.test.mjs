import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const chats=read('components/app/personal-chats.jsx'),picker=read('components/app/chat-new-picker.jsx'),middleware=read('middleware.ts')
test('private Chats list uses document links for both call and written-chat entry',()=>{
 assert.match(chats,/<a className=\{styles\.chatLink\} href=\{chat\}[^>]*data-personal-chat-write>/)
 assert.match(chats,/<a className=\{styles\.chatCall\} href=\{call\}[^>]*data-personal-chat-call>/)
 assert.doesNotMatch(chats,/<Link[^>]*data-personal-chat-(?:call|write)/)
 assert.match(chats,/const chat=coachChannelHref\(base,'written-chat'\),call=introductoryCoachHref\(base\)/)
})
test('picker preserves session intent with full navigation only for exact session document',()=>{
 const line=picker.split('\n').find(l=>l.startsWith('const isCoachSessionDocument='))
 assert.ok(line)
 const isSession=Function(line+'\nreturn isCoachSessionDocument')()
 for(const lang of ['ru','en','es']){
  for(const href of ['/'+lang+'/coaching/sessions?coach=dion','/'+lang+'/coaching/sessions/?coach=carmen&entry=written-chat','/'+lang+'/coaching/sessions#intro'])assert.equal(isSession(href),true)
  for(const href of ['/'+lang+'/app/messages','/'+lang+'/coaching/sessions-other','/'+lang+'/my-coach','https://untrusted.test/'+lang+'/coaching/sessions'])assert.equal(isSession(href),false)
 }
 assert.match(picker,/const Destination=isCoachSessionDocument\(option.href\)\?'a':Link/)
 assert.match(picker,/<Destination[^>]*href=\{option.href\}[^>]*prefetch:false/)
 assert.match(picker,/if\(isCoachSessionDocument\(href\)\)window.location.assign\(href\)\s+else router.push\(href\)/)
 assert.match(picker,/if\(!isCourse\|\|!option.resolveNext\|\|!accountId\)return/)
})
test('network policy remains narrowly document-scoped, not broadened to cabinet',()=>{
 const rule=middleware.slice(middleware.indexOf('const geminiCoachLiveSocket'),middleware.indexOf('const liveAudioPage'))
 assert.match(rule,/admin\/my-coach\/coaches\/audition/)
 assert.match(rule,/coaching\\\/sessions/)
 assert.match(rule,/HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED === 'true'/)
 assert.match(rule,/wss:\/\/generativelanguage\.googleapis\.com/)
 assert.doesNotMatch(rule,/app\/messages|app\/daybook/)
})
