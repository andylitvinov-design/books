import test from 'node:test'
import assert from 'node:assert/strict'
import {safePageAuthReturnPath,pageAuthReturnPath,pageAuthSuccessPath,rememberPageAuthAction,takePageAuthAction,PAGE_AUTH_KEY} from '../lib/app/page-auth-continuation.mjs'
import {coachSessionHref, PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/persona-registry.mjs'
import {introductoryCoachHref, goalCoachHref} from '../lib/coaching/coach-program-topics.mjs'
import {clarityCoachHref} from '../lib/coaching/clarity-course.mjs'
import {coachGreetingIntent} from '../lib/coach-course-session-progress.mjs'
const now=1234567890000
function browser(path){
 const store=new Map()
 const b={location:new URL('https://holistichouse.vercel.app'+path),sessionStorage:{setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)||null,removeItem:k=>store.delete(k)},history:{state:{},replaceState:(_,__,path)=>{b.location=new URL(path,b.location.origin)}}}
 return b
}
test('only known first-party locale routes and public scalar selection are accepted',()=>{
 for(const lang of ['en','ru','es']){
  const p='/'+lang+'/coaching/sessions?coach=genie&method=grow&warmth=3'
  assert.equal(safePageAuthReturnPath(p,'my-coach-action',lang),true)
  assert.equal(pageAuthSuccessPath(p,'my-coach-action',lang),p+'&hh_resume=my-coach-action')
 }
 assert.equal(safePageAuthReturnPath('/es/academy/principles-of-energywork','energywork-daybook','en'),true)
 for(const p of ['https://evil.test/','//evil.test','/\\evil.test','/en/../my-coach','/en/my-coach?coach=mira&coach=max','/en/my-coach?next=https://evil.test','/en/api/app/auth/callback','/en/my-coach?token=abc','/en/my-coach%2f..','/en/my-coach#x'])
  assert.equal(safePageAuthReturnPath(p,'my-coach-action','en'),false,p)
 assert.equal(safePageAuthReturnPath('/ru/my-coach','my-coach-action','en'),false)
 assert.equal(safePageAuthReturnPath('/en/my-coach','enquiry','en'),false)
})
test('coach selection is resumed once on exactly the original source, after callback marker',()=>{
 const b=browser('/ru/my-coach#all-coaches')
 const input={continuation:'my-coach-action',locale:'ru',kind:'coach-link',action:{href:'/ru/coaching/sessions?coach=genie&warmth=4'}}
 const path=rememberPageAuthAction(input,b,now)
 assert.equal(path,'/ru/my-coach')
 assert.equal(takePageAuthAction(input,b,now+100),null)
 b.location=new URL('https://holistichouse.vercel.app'+pageAuthSuccessPath(path,input.continuation,input.locale))
 assert.deepEqual(takePageAuthAction(input,b,now+200),input.action)
 assert.equal(b.location.hash,'#all-coaches')
 assert.equal(b.location.search,'')
 assert.equal(takePageAuthAction(input,b,now+300),null)
 assert.equal(b.sessionStorage.getItem(PAGE_AUTH_KEY),null)
})
test('Reiki Spanish preserves originating language; cancellation and expiry never resume',()=>{
 const input={continuation:'energywork-daybook',locale:'en',kind:'reiki',action:{}}
 for(const [suffix,at,expected] of [['?hh_resume=energywork-daybook',now+1,{}],['?auth=cancelled',now+1,null],['?hh_resume=energywork-daybook',now+900001,null]]){
  const b=browser('/es/academy/principles-of-energywork')
  const path=rememberPageAuthAction(input,b,now)
  b.location=new URL('https://holistichouse.vercel.app'+path+suffix)
  assert.deepEqual(takePageAuthAction(input,b,at),expected)
 }
})
test('unrelated component cannot consume pending action and arbitrary navigation cannot be staged',()=>{
 const b=browser('/en/coaching/sessions?coach=mira')
 const input={continuation:'my-coach-action',locale:'en',kind:'coach-topic',action:{id:'clarity-1'}}
 const p=rememberPageAuthAction(input,b,now)
 b.location=new URL('https://holistichouse.vercel.app'+pageAuthSuccessPath(p,input.continuation,input.locale))
 assert.equal(takePageAuthAction({...input,kind:'coach-link'},b,now+1),null)
 assert.deepEqual(takePageAuthAction(input,b,now+2),input.action)
 assert.throws(()=>rememberPageAuthAction({...input,kind:'coach-link',action:{href:'//evil.test'}},b,now))
})

test('Clarity day survives Google continuation without allowing private run identifiers or out-of-range days',()=>{
 const input={continuation:'my-coach-action',locale:'ru',kind:'coach-link',action:{href:'/ru/coaching/sessions?coach=genie&clarityDay=2'}}
 const b=browser('/ru/my-coach?clarityDay=2')
 const path=rememberPageAuthAction(input,b,now)
 assert.equal(path,'/ru/my-coach?clarityDay=2')
 b.location=new URL('https://holistichouse.vercel.app'+pageAuthSuccessPath(path,input.continuation,input.locale))
 assert.deepEqual(takePageAuthAction(input,b,now+1),input.action)
 for(const day of ['0','4','02','-1'])assert.equal(safePageAuthReturnPath('/ru/my-coach?clarityDay='+day,input.continuation,input.locale),false)
 assert.equal(safePageAuthReturnPath('/ru/my-coach?clarityDay=1&clarityDay=2',input.continuation,input.locale),false)
 assert.equal(safePageAuthReturnPath('/ru/my-coach?courseRunId=private',input.continuation,input.locale),false)
})


test('opaque Clarity run continuation keeps its exact day and rejects unrelated or malformed scope',()=>{
 const id='12345678-1234-4234-8234-123456789abc'
 assert.equal(safePageAuthReturnPath('/en/coaching/sessions?coach=mira&clarityDay=2&courseRunId='+id,'my-coach-action','en'),true)
 assert.equal(safePageAuthReturnPath('/en/coaching/sessions?coach=mira&courseRunId='+id,'my-coach-action','en'),false)
 assert.equal(safePageAuthReturnPath('/en/app/daybook?clarityDay=2&courseRunId='+id,'my-coach-action','en'),false)
 assert.equal(safePageAuthReturnPath('/en/coaching/sessions?coach=mira&clarityDay=2&courseRunId=unknown','my-coach-action','en'),false)
})


test('selected greeting program survives Google return without accepting arbitrary program values',()=>{
 assert.equal(safePageAuthReturnPath('/en/coaching/sessions?coach=mira&greetingProgram=business','my-coach-action','en'),true)
 assert.equal(safePageAuthReturnPath('/en/coaching/sessions?coach=mira&greetingProgram=unknown','my-coach-action','en'),false)
})

test('a paid Business lesson keeps its exact order and lesson across Google sign-in', () => {
 const run = '1bc542d2-c817-44c7-8894-3c6516002376'
 for (const locale of ['en','ru','es']) {
  const base = '/' + locale + '/coaching/sessions?coach=mira'
  const path = base + '&businessCourse=business_daybook_8&businessRunId=' + run
  assert.equal(pageAuthSuccessPath(path,'my-coach-action',locale),path+'&hh_resume=my-coach-action')
  const client=browser(path)
  const request={continuation:'my-coach-action',locale,kind:'coach-topic'}
  const action={id:'business_daybook_8',locale}
  assert.equal(rememberPageAuthAction({...request,action},client,now),path)
  for(const wrong of [path.replace('daybook_8','daybook_7'),path.replace(run,'2bc542d2-c817-44c7-8894-3c6516002376')]){
   client.location=new URL(pageAuthSuccessPath(wrong,request.continuation,locale),client.location)
   assert.equal(takePageAuthAction(request,client,now+1),null)
  }
  client.location=new URL(pageAuthSuccessPath(path,request.continuation,locale),client.location)
  assert.deepEqual(takePageAuthAction(request,client,now+2),action)
  assert.equal(takePageAuthAction(request,client,now+3),null)
  for (const invalid of [base+'&businessRunId='+run,path+'&businessRunId='+run,path+'&clarityDay=1',path+'&goalCourse=other',path+'&greetingProgram=clarity',path+'&greetingProgram=clarity&greetingTopic=introductory',path.replace('daybook_8','daybook_9'),path.replace(run,'invalid')]) {
   assert.equal(safePageAuthReturnPath(invalid,'my-coach-action',locale),false,invalid)
  }
 }
})

test('coach switch and sign-in carry a public topic only within its matching unbound program',()=>{
 const path='/ru/coaching/sessions?coach=mira&greetingProgram=clarity&greetingTopic=introductory'
 const b=browser(path),action={id:'introductory'}
 const request={locale:'ru',continuation:'my-coach-action',kind:'coach-topic'}
 assert.equal(rememberPageAuthAction({...request,action},b,now),path)
 b.location=new URL(pageAuthSuccessPath(path,request.continuation,'ru'),b.location)
 assert.deepEqual(takePageAuthAction(request,b,now+1),action)
 for(const invalid of [path.replace('=clarity&','=goal&'),path+'&clarityDay=2',path.replace('=introductory','=goal_result'),path.replace('/coaching/sessions','/app/daybook')])
  assert.equal(safePageAuthReturnPath(invalid,request.continuation,'ru'),false)
})

test('English sign-in restores an explicitly chosen Russian conversation locale',()=>{
 const request={continuation:'my-coach-action',locale:'en',kind:'coach-topic'}
 const path='/en/coaching/sessions?coach=mira',b=browser(path),action={id:'clarity',locale:'ru'}
 assert.equal(rememberPageAuthAction({...request,action},b,now),path)
 b.location=new URL(pageAuthSuccessPath(path,request.continuation,'en'),b.location)
 assert.deepEqual(takePageAuthAction(request,b,now+1),action)
 for(const bad of [{id:'clarity',locale:'auto'},{id:'clarity',locale:'en',owner:'x'}])
  assert.throws(()=>rememberPageAuthAction({...request,action:bad},browser(path),now))
})


test('a directory conversation survives Google sign-in and opens the ordinary session for the selected coach', () => {
  for (const locale of ['en', 'ru', 'es']) {
    for (const coach of PUBLIC_COACH_PERSONA_IDS) {
      const base = coachSessionHref(locale, coach, {pace: 'slow', warmth: 3})
      const href = introductoryCoachHref(base)
      const input = {locale, continuation: 'my-coach-action', kind: 'coach-link', action: {href}}
      const tab = browser('/' + locale + '/my-coach')
      const page = rememberPageAuthAction(input, tab, now)
      tab.location = new URL(pageAuthSuccessPath(page, input.continuation, locale), tab.location)
      const restored = takePageAuthAction(input, tab, now + 1)
      assert.equal(restored.href, href)
      const {searchParams} = new URL(restored.href, tab.location)
      for (const [key, value] of new URL(base, tab.location).searchParams) assert.equal(searchParams.get(key), value)
      const intent = coachGreetingIntent({program: searchParams.get('greetingProgram'),
        restoredTopic: searchParams.get('greetingTopic'), accountSaving: true, lookup: {status: 'loading'}})
      assert.deepEqual(intent, {kind: 'session', topic: 'introductory', entryKind: 'free-method'})
    }
  }
})

test('an explicit course, day, or saved run retains its exact address', () => {
  const base = coachSessionHref('ru', 'harry')
  const addresses = [
    clarityCoachHref(base, 1),
    clarityCoachHref(base, 2, '12345678-1234-4234-8234-123456789abc'),
    goalCoachHref(base, 'goal_result'),
    ...['clarity', 'acquaintance', 'anti-stress'].map(id => base + '&greetingProgram=' + id),
    base + '&greetingProgram=clarity&greetingTopic=clarity_day_3',
  ]
  for (const href of addresses) assert.equal(introductoryCoachHref(href), href)
})

test('V13 sign-in preserves exact public lesson, phase and audio; rejects private, duplicate, malformed and cross-locale paths',()=>{
 const continuation='self-discovery-v13-daybook'
 for(const locale of ['en','ru','es']){
  const root='/'+locale+'/app/daybook/self-discovery'
  for(const query of ['?version=13','?version=13&lesson=1','?version=13&lesson=16&phase=practice&audio=1']){
   const path=root+query,b=browser(path),action={coachId:null},input={continuation,locale,kind:'program'}
   assert.equal(rememberPageAuthAction({...input,action},b,now),path)
   assert.equal(safePageAuthReturnPath(path,continuation,locale),true)
   b.location=new URL(pageAuthSuccessPath(path,continuation,locale),b.location)
   assert.deepEqual(takePageAuthAction(input,b,now+1),action)
   assert.equal(b.location.pathname+b.location.search,path)
   assert.equal(takePageAuthAction(input,b,now+2),null)
  }
  for(const suffix of ['', '?version=8','?version=13&version=13','?version=13&lesson=0','?version=13&lesson=17','?version=13&lesson=01','?version=13&lesson=1&lesson=2','?version=13&phase=practice','?version=13&audio=1','?version=13&lesson=1&audio=0','?version=13&lesson=1&phase=unknown','?version=13&token=private','?version=13&next=evil'])assert.equal(safePageAuthReturnPath(root+suffix,continuation,locale),false,suffix)
  assert.equal(pageAuthReturnPath(root+'?version=13&lesson=1&lesson=2',continuation,locale),null)
  assert.equal(safePageAuthReturnPath('/'+locale+'/my-coach?version=13',continuation,locale),false)
  assert.equal(safePageAuthReturnPath(root+'?version=13',continuation,locale==='ru'?'en':'ru'),false)
  assert.equal(safePageAuthReturnPath(root+'?version=13','self-discovery-daybook',locale),false)
 }
})


test('Express Analysis continuation is bound to the exact locale, seven supported coaches and optional opaque attempt',()=>{
 const continuation='my-coach-action',id='12345678-1234-4234-8234-123456789abc'
 for(const locale of ['en','ru','es']){
  const root='/'+locale+'/coaching/intake'
  for(const coach of ['mira','max','sofia','alex','merlin','harry','genie'])for(const attempt of ['', '&attempt='+id]){
   const path=root+'?express=1&coach='+coach+attempt
   assert.equal(safePageAuthReturnPath(path,continuation,locale),true)
   assert.equal(pageAuthReturnPath(path,continuation,locale),path)
   assert.equal(pageAuthSuccessPath(path,continuation,locale),path+'&hh_resume='+continuation)
  }
  for(const query of ['', '?express=0&coach=mira','?express=1&coach=caesar','?express=1&coach=mira&attempt=invalid','?express=1&coach=mira&coach=max','?express=1&coach=mira&attempt='+id+'&attempt='+id,'?express=1&express=1&coach=mira','?express=1&coach=mira&token=private'])assert.equal(safePageAuthReturnPath(root+query,continuation,locale),false,query)
  assert.equal(pageAuthReturnPath(root+'?express=1&coach=mira&coach=max',continuation,locale),null)
  assert.equal(safePageAuthReturnPath(root+'?express=1&coach=mira',continuation,locale==='ru'?'en':'ru'),false)
 }
})
