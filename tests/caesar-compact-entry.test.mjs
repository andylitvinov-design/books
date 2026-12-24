import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const guide=read('components/my-coach-smart-guide.jsx')
const native=read('components/anti-stress-native-rehearsal.jsx')
const panel=read('components/express-analysis-voice-panel.jsx')
test('Caesar consent remains adjacent and explicit but compact on both languages',()=>{
 const begin=native.indexOf('export function nativeVoiceStartNotice')
 const end=native.indexOf('\nexport default forwardRef',begin)
 const create=env=>new Function('process',native.slice(begin,end).replace('export ','')+'\nreturn nativeVoiceStartNotice')({env})
 for(const lang of ['ru','en']){
  const open=create({NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT:'true'})
  const closed=create({NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT:'false'})
  const caesar=open(lang,'caesar')
  assert.ok(caesar.length<280)
  assert.match(caesar,/Gemini Free/)
  assert.match(caesar,/Simli/)
  assert.match(caesar,/для взрослых|for adults/i)
  assert.match(caesar,/не ваш микрофон|not your microphone/)
  assert.doesNotMatch(closed(lang,'caesar'),/Simli/)
  assert.doesNotMatch(open(lang,'mira'),/Simli/)
 }
})
test('only visible, actionable suggestions show the destination notice',()=>{
 const line=guide.split('\n').find(x=>x.includes('const destinationOffered='))
 assert.ok(line)
 const isDirect=x=>x.kind==='relax'
 const evaluate=new Function('row','visibleQuick','chat','choices','directVoice','destinationVoiceNotice',line+'\nreturn destinationOffered')
 const t={kind:'relax'},i={kind:'interview'}
 assert.equal(evaluate(i,[i],false,[t],isDirect,'notice'),false)
 assert.equal(evaluate(null,[t],false,[],isDirect,'notice'),true)
 assert.equal(evaluate(i,[],true,[t],isDirect,'notice'),true)
 assert.equal(evaluate(null,[t],false,[],isDirect,null),false)
 assert.match(guide,/showDestination=\(chat\|\|showSuggestions\)&&destinationOffered/)
 assert.match(guide,/showDestination\?<div id=\{speaking\?undefined:notice\}><p id=\{destinationNotice\}/)
 assert.doesNotMatch(guide.slice(guide.indexOf('const overlay=')),/callVoiceDisclosure/)
 assert.match(guide,/playNoticeId=\{speaking\?null:notice\}/)
})
test('unavailable protected interview offers a separate known Caesar link, not an automatic or private-to-free handoff',()=>{
 assert.match(panel,/coach==='caesar'&&\['ru','en'\]\.includes\(lang\)\?expressRelaxSessionHref\(lang,coach\):null/)
 assert.match(panel,/caesarRelaxHref&&!restored&&<p data-caesar-relax-separate><Link href=\{caesarRelaxHref\}/)
 assert.match(panel,/voice\?appFetch\('my-coach\/express-analysis-live'/)
 assert.doesNotMatch(panel,/router\.push\(caesarRelaxHref\)|window\.location\.assign\(caesarRelaxHref\)/)
})

import {smartStartCatalog,smartStartSuggestion} from '../lib/coaching/smart-start-guide.mjs'
import {smartStartTextSelection} from '../lib/coaching/scenario-modules/smart-start.mjs'
import {expressRelaxSessionHref} from '../lib/coaching/express-relax-completion.mjs'
test('Caesar Relax survives a previous interview recommendation and has the same direct URL',()=>{
 const select=new Function('options','chat','message','suggestion','smartStartSuggestion',
  guide.match(/^ const row=.*$/m)[0]+'\n'+guide.slice(guide.indexOf(' const quick='),guide.indexOf(' const match=chat'))+'\nreturn {row,quick}')
 for(const locale of ['ru','en']){
  const {choices}=smartStartCatalog(locale,'caesar',null,{nativeOwner:true})
  const first=select(choices,false,'',null,smartStartSuggestion).quick[0]
  assert.equal(first.id,'express-relax')
  assert.equal(first.href,expressRelaxSessionHref(locale,'caesar'))
  assert.match(first.href,/expressRelax=caesar/)
  const interview=choices.find(c=>c.id==='express-coaching')
  assert.match(interview.href,/intake\?express=1&coach=caesar/)
  assert.equal(select(choices,true,first.title,interview.id,smartStartSuggestion).row,null)
  assert.equal(smartStartTextSelection(first.title,locale,choices).id,first.id)
  assert.equal(smartStartTextSelection(interview.title,locale,choices).id,interview.id)
 }
})
test('permission interruption resumes the existing audio context without a second capture',async()=>{
 const code=native.slice(native.indexOf('   r.stream=await navigator.mediaDevices.getUserMedia'),native.indexOf('   let resampler=new GeminiLivePcmResampler',native.indexOf('   r.stream=await navigator.mediaDevices.getUserMedia')))
 const run=new Function('navigator','r','current','resumed','activateCoachIos27LiveDuplex','return (async()=>{let step;'+code+';return true})()')
 for(const state of ['running','interrupted','suspended']){
  let captures=0,resumes=0
  const r={context:{state,resume(){resumes++;this.state='running'}}}
  assert.equal(await run({mediaDevices:{getUserMedia(){captures++;return {}}}},r,()=>true,Promise.resolve(),()=>{}),true)
  assert.equal(captures,1)
  assert.equal(resumes,state==='running'?0:1)
 }
})
