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
  assert.match(caesar,/для взрослых|for adults/)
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
 assert.match(guide,/\{destinationOffered&&<p id=\{destinationNotice\}/)
 assert.match(guide,/playNoticeId=\{speaking\?null:notice\}/)
})
test('unavailable protected interview offers a separate known Caesar link, not an automatic or private-to-free handoff',()=>{
 assert.match(panel,/coach==='caesar'&&\['ru','en'\]\.includes\(lang\)\?expressRelaxSessionHref\(lang,coach\):null/)
 assert.match(panel,/caesarRelaxHref&&!restored&&<p data-caesar-relax-separate><Link href=\{caesarRelaxHref\}/)
 assert.match(panel,/voice\?appFetch\('my-coach\/express-analysis-live'/)
 assert.doesNotMatch(panel,/router\.push\(caesarRelaxHref\)|window\.location\.assign\(caesarRelaxHref\)/)
})
