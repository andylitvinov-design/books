import test from 'node:test'
import assert from 'node:assert/strict'
import {safePageAuthReturnPath,pageAuthReturnPath,pageAuthSuccessPath,rememberPageAuthAction,takePageAuthAction,PAGE_AUTH_KEY} from '../lib/app/page-auth-continuation.mjs'
import {coachSessionHref, PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/persona-registry.mjs'
import {introductoryCoachHref, goalCoachHref} from '../lib/coaching/coach-program-topics.mjs'
import {clarityCoachHref} from '../lib/coaching/clarity-course.mjs'
import {coachGreetingIntent} from '../lib/coach-course-session-progress.mjs'
import {coachOnboardingPath,coachOnboardingReturn,myPageAuthPath} from '../lib/app/page-auth-continuation.mjs'
import {coachChannelHref} from '../lib/coaching/goal-entry-link.mjs'
const now=1234567890000
function browser(path){
 const store=new Map()
 const b={location:new URL('https://holistichouse.vercel.app'+path),sessionStorage:{setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)||null,removeItem:k=>store.delete(k)},history:{state:{},replaceState:(_,__,path)=>{b.location=new URL(path,b.location.origin)}}}
 return b
}
test('My Page returns to fixed Cabinet sections after sign-in or incomplete registration',()=>{
 for(const locale of ['en','ru','es']){
  const home='/'+locale+'/my-page'
  for(const tab of ['','profile','my-profile','my-settings','my-journal','my-sessions','daybook','my-reports','my-page-entry','my-courses']){
   const path=myPageAuthPath(locale,tab),expected=home+(tab?'#'+tab:'')
   assert.equal(pageAuthSuccessPath(path,'my-coach-action',locale),expected)
   const setup=new URL(coachOnboardingPath(path,locale,true),'https://example.invalid')
   assert.equal(coachOnboardingReturn(setup.searchParams),expected)
   assert.equal(pageAuthSuccessPath(path,'clarity-daybook',locale),null)
  }
  for(const value of ['//evil.test','private-note','my-settings&tab=profile','my-settings&auth=ok','../profile']){
   assert.equal(myPageAuthPath(locale,value),home)
   assert.equal(pageAuthSuccessPath(home+'?tab='+value,'my-coach-action',locale),null)
  }
 }
})

test('registration preserves each selected coach and exact channel once without passing a draft to OAuth',()=>{
 const draft='12345678-1234-4234-8234-123456789abc'
 for(const locale of ['en','ru','es'])for(const coach of PUBLIC_COACH_PERSONA_IDS){
  const base=coachSessionHref(locale,coach)
  for(const href of [introductoryCoachHref(base),coachChannelHref(base),coachChannelHref(base,'written-chat',draft),coachChannelHref(base,'resume-call',draft)]){
   const input={continuation:'my-coach-action',locale,kind:'coach-link',action:{href}}
   const b=browser(href.includes('entry=')?href:'/'+locale+'/my-coach')
   const path=rememberPageAuthAction(input,b,now)
   assert.ok(!path.includes(draft))
   const setup=new URL(coachOnboardingPath(path,locale,true),b.location)
   assert.equal(setup.pathname,'/'+(locale==='es'?'en':locale)+'/app/portrait')
   assert.ok(!setup.href.includes(draft))
   b.location=new URL(coachOnboardingReturn(setup.searchParams),b.location)
   assert.deepEqual(takePageAuthAction(input,b,now+1),input.action)
   assert.equal(takePageAuthAction(input,b,now+2),null)
  }
  const path='/'+locale+'/app/daybook?tab=journal'
  const {searchParams}=new URL(coachOnboardingPath(path,locale),'https://example.invalid')
  assert.equal(coachOnboardingReturn(searchParams),path)
  for(const key of ['coachLocale','coachPage','afterSignIn']){
   const bad=new URLSearchParams(searchParams)
   bad.append(key,bad.get(key))
   assert.equal(coachOnboardingReturn(bad),null)
  }
  for(const bad of ['//example.invalid','/api/app/auth/start',base+'&entry=resume-call',base+'&entry=written-chat&chatDraft='+draft,base+'&entry=written-chat&goalCourse=goal_result',base+'&entry=written-chat&entry=written-chat',base+'&entry=written-chat&name=private']){
   searchParams.set('coachPage',bad)
   assert.equal(coachOnboardingPath(bad,locale),null)
   assert.equal(coachOnboardingReturn(searchParams),null)
  }
 }
})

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

test('bound direct Express entry preserves exact locale, coach, run and day through one-shot Google continuation',()=>{
 const run='12345678-1234-4234-8234-123456789abc',otherRun='22345678-1234-4234-8234-123456789abc'
 for(const locale of ['ru','en','es'])for(const coach of PUBLIC_COACH_PERSONA_IDS)for(const day of [1,2,3]){
  const path=clarityCoachHref(coachSessionHref(locale,coach),day,run)+'&entry=express-coaching'
  const input={continuation:'my-coach-action',locale,kind:'coach-topic'},action={id:'clarity_day_'+day,locale}
  const b=browser(path)
  assert.equal(safePageAuthReturnPath(path,input.continuation,locale),true)
  assert.equal(rememberPageAuthAction({...input,action},b,now),path)
  assert.equal(takePageAuthAction(input,b,now+1),null,'A URL without the callback marker cannot resume an action')
  const otherCoach=PUBLIC_COACH_PERSONA_IDS.find(id=>id!==coach)
  const otherLocale=locale==='ru'?'en':'ru'
  for(const wrong of [
   path.replace(run,otherRun),path.replace('clarityDay='+day,'clarityDay='+(day%3+1)),
   path.replace('coach='+coach,'coach='+otherCoach),path.replace('/'+locale+'/', '/'+otherLocale+'/'),
   path.replace('entry=express-coaching','entry=unknown'),path.replace('&entry=express-coaching',''),
   path+'&entry=express-coaching',path+'&courseRunId='+run,
  ]){
   b.location=new URL(wrong+'&hh_resume=my-coach-action',b.location)
   assert.equal(takePageAuthAction(input,b,now+2),null,wrong)
   assert.notEqual(b.sessionStorage.getItem(PAGE_AUTH_KEY),null,'Mismatched navigation must not consume the exact pending action')
  }
  const resumed=pageAuthSuccessPath(path,input.continuation,locale)
  assert.equal(resumed,path+'&hh_resume=my-coach-action')
  b.location=new URL(resumed,b.location)
  assert.deepEqual(takePageAuthAction(input,b,now+3),action)
  assert.equal(b.location.pathname+b.location.search,path,'Auth returns to the direct view without changing the selected course scope')
  assert.equal(takePageAuthAction(input,b,now+4),null)
  assert.equal(b.sessionStorage.getItem(PAGE_AUTH_KEY),null)
 }
})

test('direct Express continuation rejects mixed, malformed and duplicate scope before sanitization',()=>{
 const run='12345678-1234-4234-8234-123456789abc',continuation='my-coach-action'
 for(const locale of ['ru','en','es']){
  const path='/'+locale+'/coaching/sessions?coach=mira&clarityDay=2&courseRunId='+run+'&entry=express-coaching'
  const invalid=[
   path.replace('entry=express-coaching','entry=other'),path.replace('entry=express-coaching','entry='),
   path.replace('coach=mira&',''),path.replace('coach=mira','coach='),
   path.replace('clarityDay=2&',''),...['0','4','02','-1'].map(day=>path.replace('clarityDay=2','clarityDay='+day)),
   path.replace('courseRunId='+run+'&',''),path.replace(run,'invalid'),
   ...['coach=mira','clarityDay=2','courseRunId='+run,'entry=express-coaching','entry=other'].map(value=>path+'&'+value),
   ...['goalCourse=goal_result','goalVersion=2','businessCourse=business_daybook_1','businessRunId='+run,
    'greetingProgram=clarity','greetingTopic=introductory','greetingProgram=unknown','greetingTopic='].map(value=>path+'&'+value),
   ...['/my-coach','/coaching','/app/daybook','/coaching/sessions/extra','/coaching/sessions/'].map(route=>path.replace('/coaching/sessions',route)),
   path.replace('/'+locale+'/', '/'+(locale==='ru'?'en':'ru')+'/'),path+'&extra=one&extra=two',
  ]
  for(const wrong of invalid){
   assert.equal(safePageAuthReturnPath(wrong,continuation,locale),false,wrong)
   assert.equal(pageAuthReturnPath(wrong,continuation,locale),null,wrong)
   assert.equal(pageAuthSuccessPath(wrong,continuation,locale),null,wrong)
   assert.throws(()=>rememberPageAuthAction({continuation,locale,kind:'coach-topic',action:{id:'clarity_day_2',locale}},browser(wrong),now),/INVALID_PAGE_AUTH_ACTION/)
  }
  for(const wrongContinuation of ['clarity-daybook','goal-daybook','self-discovery-v13-daybook']){
   assert.equal(safePageAuthReturnPath(path,wrongContinuation,locale),false)
   assert.equal(pageAuthReturnPath(path,wrongContinuation,locale),null)
  }
 }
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
  for(const query of ['?version=13','?version=13&tab=results','?version=13&lesson=1','?version=13&lesson=16&phase=practice&audio=1']){
   const path=root+query,b=browser(path),action={coachId:null},input={continuation,locale,kind:'program'}
   assert.equal(rememberPageAuthAction({...input,action},b,now),path)
   assert.equal(safePageAuthReturnPath(path,continuation,locale),true)
   b.location=new URL(pageAuthSuccessPath(path,continuation,locale),b.location)
   assert.deepEqual(takePageAuthAction(input,b,now+1),action)
   assert.equal(b.location.pathname+b.location.search,path)
   assert.equal(takePageAuthAction(input,b,now+2),null)
  }
  for(const suffix of ['', '?version=8','?version=13&tab=bad','?version=13&tab=results&tab=results','?version=13&tab=results&lesson=1','?version=13&tab=results&phase=practice','?version=13&tab=results&audio=1','?version=13&version=13','?version=13&lesson=0','?version=13&lesson=17','?version=13&lesson=01','?version=13&lesson=1&lesson=2','?version=13&phase=practice','?version=13&audio=1','?version=13&lesson=1&audio=0','?version=13&lesson=1&phase=unknown','?version=13&token=private','?version=13&next=evil'])assert.equal(safePageAuthReturnPath(root+suffix,continuation,locale),false,suffix)
  assert.equal(pageAuthReturnPath(root+'?version=13&lesson=1&lesson=2',continuation,locale),null)
  assert.equal(safePageAuthReturnPath('/'+locale+'/my-coach?version=13',continuation,locale),false)
  assert.equal(safePageAuthReturnPath(root+'?version=13',continuation,locale==='ru'?'en':'ru'),false)
  assert.equal(safePageAuthReturnPath(root+'?version=13','self-discovery-daybook',locale),false)
 }
})


test('Express Analysis continuation is bound to the exact locale, published coach registry and optional opaque attempt',()=>{
 const continuation='my-coach-action',id='12345678-1234-4234-8234-123456789abc'
 for(const locale of ['en','ru','es']){
  const root='/'+locale+'/coaching/intake'
  for(const coach of PUBLIC_COACH_PERSONA_IDS)for(const attempt of ['', '&attempt='+id]){
   const path=root+'?express=1&coach='+coach+attempt
   assert.equal(safePageAuthReturnPath(path,continuation,locale),true)
   assert.equal(pageAuthReturnPath(path,continuation,locale),path)
   assert.equal(pageAuthSuccessPath(path,continuation,locale),path+'&hh_resume='+continuation)
  }
  for(const query of ['', '?express=0&coach=mira','?express=1&coach=unregistered','?express=1&coach=','?express=1&coach=__proto__','?express=1&coach=mira&attempt=invalid','?express=1&coach=mira&coach=max','?express=1&coach=mira&attempt='+id+'&attempt='+id,'?express=1&express=1&coach=mira','?express=1&coach=mira&token=private'])assert.equal(safePageAuthReturnPath(root+query,continuation,locale),false,query)
  assert.equal(pageAuthReturnPath(root+'?express=1&coach=mira&coach=max',continuation,locale),null)
  assert.equal(safePageAuthReturnPath(root+'?express=1&coach=mira',continuation,locale==='ru'?'en':'ru'),false)
 }
})

test('business testing opens the same course once with its own strict locale and optional public lesson',()=>{
 const continuation='business-efficiency-daybook'
 for(const locale of ['en','es','ru']){
  const root='/'+locale+'/app/daybook/courses/business-efficiency'
  for(const query of ['', '?lesson=1','?lesson=16']){
   const path=root+query,b=browser(path),action={coachId:null},input={continuation,locale,kind:'program'}
   assert.equal(rememberPageAuthAction({...input,action},b,now),path)
   assert.equal(safePageAuthReturnPath(path,'business-daybook',locale),false)
   assert.equal(safePageAuthReturnPath(path,continuation,locale==='en'?'es':'en'),false)
   b.location=new URL(pageAuthSuccessPath(path,continuation,locale),b.location)
   assert.deepEqual(takePageAuthAction(input,b,now+1),action)
   assert.equal(b.location.pathname+b.location.search,path)
   assert.equal(takePageAuthAction(input,b,now+2),null)
  }
  for(const suffix of ['/?lesson=3','?lesson=0','?lesson=01','?lesson=17','?lesson=2&lesson=3','?lesson=1&tab=results','?resultId=private','?next=other'])assert.equal(safePageAuthReturnPath(root+suffix,continuation,locale),false,suffix)
  assert.equal(pageAuthReturnPath(root+'?lesson=1&lesson=2',continuation,locale),null)
  assert.equal(safePageAuthReturnPath('/'+locale+'/app/daybook/business',continuation,locale),false)
  assert.equal(safePageAuthReturnPath('/'+locale+'/my-coach/programs/professional-discovery',continuation,locale),false)
 }
})

test('coach profile sign-in returns only to a registered profile in the original locale',async()=>{
 const {PUBLIC_COACH_PERSONA_IDS}=await import('../lib/coaching/public-persona-ids.mjs')
 for(const locale of ['en','ru','es']){
  const source='/'+locale+'/my-coach/profile/'
  for(const id of PUBLIC_COACH_PERSONA_IDS){
   const path=source+id
   assert.equal(pageAuthReturnPath(path,'my-coach-action',locale),path)
   assert.equal(pageAuthSuccessPath(path,'my-coach-action',locale),path+'?hh_resume=my-coach-action')
   assert.equal(pageAuthSuccessPath(path,'clarity-daybook',locale),null)
  }
  for(const invalid of ['unknown','mira?next=other','mira/../max','mira#script'])
   assert.equal(pageAuthSuccessPath(source+invalid,'my-coach-action',locale),null)
 }
})
