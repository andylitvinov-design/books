import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=x=>readFileSync(new URL('../'+x,import.meta.url),'utf8')
test('first-screen portrait and chat share one scoped 0–10 interface',()=>{
 const s=read('components/anti-stress-native-rehearsal.jsx'), c=read('components/express-relax-tension.jsx')
 assert.match(s,/attunedLiveRating=Boolean\(liveRating&&assessment&&isAttunedRelaxRatingRelease/)
 assert.match(s,/renderLiveRating\('portrait',true\)[\s\S]*?<\/CoachCallPortrait>/)
 assert.match(s,/data-native-chat-screen[\s\S]*?renderLiveRating\('chat',true\)[\s\S]*?data-coach-live-transcript/)
 assert.match(c,/data-relax-first-screen-rating=\{when\}[\s\S]*?Array.from\(\{length:11\}/)
 assert.match(c,/isAssessmentCurrent\?\.\(\)/)
})
test('private rating microphone checkpoint does not enqueue Free relay PCM',()=>{
 const s=read('components/anti-stress-native-rehearsal.jsx'), f=s.slice(s.indexOf('const capture=chunk=>'),s.indexOf('const capture=chunk=>')+6500)
 const gate=f.indexOf('r.attunedRelax&&r.protocolCapture?.assessmentCheckpoint?.()')
 const emit=f.indexOf('r.socket.send(JSON.stringify(geminiLivePcmMessage(pcm)))')
 assert.ok(gate>=0&&emit>gate)
 assert.match(f.slice(gate,emit),/duplex.reset\(\);resampler=new GeminiLivePcmResampler[\s\S]*?return/)
 const i=read('lib/coaching/native-relax-attuned-capture.mjs')
 assert.match(i,/q\.privateNumeric\?'Wait for the explicit application rating checkpoint/)
 assert.match(i,/baseline_tension','post_rating'\]\.includes\(f.id\)\?\[ratingSpeechHint\]/)
})

test('switching presentation mounts one rating and keeps the chat rating above transcript scrolling',()=>{
 const s=read('components/anti-stress-native-rehearsal.jsx')
 assert.match(s,/attunedLiveRating&&!chatOpen&&<div[^>]+>\{renderLiveRating\('portrait',true\)\}/)
 assert.match(s,/<\/header>\s*\{chatOpen&&attunedLiveRating&&renderLiveRating\('chat',true\)\}\s*<div ref=\{chatBodyRef\}/)
 const rating=read('components/express-relax-tension.jsx')
 assert.match(rating,/return \(\)=>\{voiceGeneration\.current\+\+;voiceCleanup\.current\?\.\(\)\}/)
})
