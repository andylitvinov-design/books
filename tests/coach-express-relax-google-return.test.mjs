import test from 'node:test'
import assert from 'node:assert/strict'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {expressRelaxSessionHref} from '../lib/coaching/express-relax-completion.mjs'
import {safePageAuthReturnPath,pageAuthReturnPath,pageAuthSuccessPath,rememberPageAuthAction,takePageAuthAction,coachOnboardingPath,coachOnboardingReturn} from '../lib/app/page-auth-continuation.mjs'
const origin='https://holistichouse.vercel.app',continuation='my-coach-action',now=1234567890000
function browser(path){
 const data=new Map()
 const b={location:new URL(path,origin),sessionStorage:{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)||null,removeItem:k=>data.delete(k)},history:{replaceState(_state,_title,path){b.location=new URL(path,origin)}}}
 return b
}
for(const locale of ['ru','en','es'])for(const coach of PUBLIC_COACH_PERSONA_IDS){
 const href=expressRelaxSessionHref(locale,coach)
 if(!href)continue
 test(locale+' '+coach+' retains direct Express Relax through Google and Cabinet setup',()=>{
  assert.equal(safePageAuthReturnPath(href,continuation,locale),true)
  assert.equal(pageAuthReturnPath(href,continuation,locale),href)
  const b=browser(href),topic={continuation,locale,kind:'coach-topic',action:{id:'anti_stress_mini',locale}}
  assert.equal(rememberPageAuthAction(topic,b,now),href)
  const success=pageAuthSuccessPath(href,continuation,locale)
  assert.equal(coachOnboardingReturn(new URL(coachOnboardingPath(href,locale,true),origin).searchParams),success)
  b.location=new URL(success,origin)
  assert.deepEqual(takePageAuthAction(topic,b,now+1),topic.action)
  assert.equal(takePageAuthAction(topic,b,now+2),null)
  // Cross-tab callback keeps the public selection but never replays audio consent.
  const fresh=browser(success)
  assert.equal(pageAuthReturnPath(fresh.location.href,continuation,locale),href)
  assert.equal(takePageAuthAction(topic,fresh,now+1),null)
  const link={continuation,locale,kind:'coach-link',action:{href}}
  const fromCatalogue=browser('/'+locale+'/my-coach')
  assert.equal(rememberPageAuthAction(link,fromCatalogue,now),href)
  fromCatalogue.location=new URL(success,origin)
  assert.deepEqual(takePageAuthAction(link,fromCatalogue,now+1),link.action)
  assert.equal(takePageAuthAction(link,fromCatalogue,now+2),null)
  for(const [suffix,time] of [['&auth=cancelled',now+1],['&hh_resume=my-coach-action',now+900001]]){
   const reject=browser(href);rememberPageAuthAction(topic,reject,now)
   reject.location=new URL(href+suffix,origin);assert.equal(takePageAuthAction(topic,reject,time),null)
  }
 })
}
test('Express selection cannot be switched, mixed with a different format, or used outside the public route',()=>{
 const base='/en/coaching/sessions?coach=harry&expressRelax=harry'
 for(const path of [
  base+'&expressRelax=mira',base.replace('expressRelax=harry','expressRelax=mira'),
  base.replaceAll('harry','diana'),base+'&goalCourse=module_tarot_session_v1',
  base+'&entry=written-chat',base+'&greetingProgram=clarity',base+'&coachFormat=smart-start',
  base.replace('/coaching/sessions','/my-coach'),base+'&coach=mira',base+'&chatDraft=private',
  'https://evil.test'+base,'/ru/coaching/sessions?coach=harry&expressRelax=harry'
 ]){
  assert.equal(safePageAuthReturnPath(path,continuation,'en'),false,path)
  assert.equal(pageAuthReturnPath(path,continuation,'en'),null,path)
 }
})
