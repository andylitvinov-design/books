import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coachTranscriptSwipe} from '../lib/coaching/coach-transcript-gesture.mjs'
const at=(x,y,id=1)=>({x,y,id})
test('only a deliberate portrait swipe up opens native dialogue',()=>{
 assert.equal(coachTranscriptSwipe(at(80,280),at(96,185)),true)
 for(const end of [at(90,249),at(130,342),at(201,183),at(96,185,2)])assert.equal(coachTranscriptSwipe(at(80,280),end),false)
 assert.equal(coachTranscriptSwipe(null,at(96,185)),false)
})
test('the live transcript has an overlay outside the cropped portrait and a direct accessible button',()=>{
 const read=f=>readFileSync(new URL('../components/'+f,import.meta.url),'utf8')
 const p=read('coach-call-portrait.jsx'),a=read('anti-stress-native-rehearsal.jsx'),css=read('my-coach-greeting-gate.module.css')
 assert.match(p,/onClick=\{openNativeChat\} aria-expanded/)
 assert.match(p,/onTouchStart=\{swipeEnabled\?startSwipe/)
 assert.match(a,/chatOpen&&createPortal\(<dialog/)
 assert.match(a,/<\/dialog>,document.body\)\}/)
 assert.match(a,/onCancel=\{event=>\{event\.preventDefault\(\);event\.stopPropagation\(\);returnToPortrait\(\)\}\}/)
 assert.match(css,/\.nativePracticePortrait\[data-coach-swipe-transcript=true\]\{touch-action:pan-x pinch-zoom\}/)
 assert.match(css,/\.nativeChatBody\{[^}]*overflow:auto/)
})

test('native call guidance only uses the green upper portrait slot, never the transcript',()=>{
 const src=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const start=src.indexOf('<CoachCallPortrait'),end=src.indexOf('</CoachCallPortrait>')
 assert.ok(start>0&&end>start)
 const first=src.slice(start,end),chat=src.slice(src.indexOf('data-native-chat-screen',end))
 for(const tag of ['data-native-voice-window','data-native-session-switch','data-native-session-type-switch-pending','data-native-resume-choice','data-native-review-before-leave']){
  assert.ok(first.includes(tag),tag)
  assert.ok(!chat.includes(tag),tag)
 }
 assert.match(first,/styles.phaseZeroHints.*data-coach-first-screen-suggestions/)
 assert.match(first,/status=\{firstScreenHint&&phase!=='ended'\?null:/)
 assert.doesNotMatch(chat,/renderLiveRating\(/)
})
