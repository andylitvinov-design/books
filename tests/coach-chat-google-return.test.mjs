import test from 'node:test'
import assert from 'node:assert/strict'
import {rememberPageAuthAction,pageAuthSuccessPath,coachOnboardingPath,coachOnboardingReturn,takePageAuthAction} from '../lib/app/page-auth-continuation.mjs'

const origin='https://holistichouse.vercel.app'
for(const locale of ['ru','en','es'])test('Google returns directly to the chosen written chat in '+locale,()=>{
 const continuation='my-coach-action',kind='coach-link'
 const href='/'+locale+'/coaching/sessions?coach=harry&entry=written-chat'
 const data=new Map()
 const browser={location:{href:origin+'/'+locale+'/my-coach'},sessionStorage:{
  setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k),removeItem:k=>data.delete(k)
 },history:{replaceState(){}}}
 const save=target=>rememberPageAuthAction({locale,kind,continuation,action:{href:target}},browser)
 const path=save(href)
 assert.equal(path,href)
 const success=pageAuthSuccessPath(path,continuation,locale)
 assert.equal(success,href+'&hh_resume=my-coach-action')
 const setup=new URL(coachOnboardingPath(path,locale,true),origin)
 data.clear()
 assert.equal(coachOnboardingReturn(setup.searchParams),success)
 browser.location.href=origin+success
 assert.equal(takePageAuthAction({locale,kind,continuation},browser),null)
 const draft=href+'&chatDraft=11111111-1111-4111-8111-111111111111'
 assert.equal(save(draft),href)
 assert.deepEqual(takePageAuthAction({locale,kind,continuation},browser),{href:draft})
 assert.equal(takePageAuthAction({locale,kind,continuation},browser),null)
 assert.throws(()=>save(href+'&coach=mira'))
 assert.throws(()=>save('https://example.org/'+locale+'/my-coach'))
})
