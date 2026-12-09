import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createAntiStressGuidedVoicePacer} from '../lib/coaching/anti-stress-guided-voice.mjs'

const invite='Would you like me to guide this general practice now?'
function delivered(p,content,now,elapsed,remaining=900-elapsed){
 p.noteAudio();p.playbackStart(now)
 p.observe({...content,turnComplete:true},now,elapsed,remaining)
 p.playbackEnd(now+1000)
}
function activePacer({playing=false}={}){
 const p=createAntiStressGuidedVoicePacer('anti_stress_ground','en')
 delivered(p,{outputTranscription:{text:invite}},130000,130)
 p.noteAudio();p.playbackStart(135000)
 p.observe({inputTranscription:{text:'yes',finished:true},outputTranscription:{text:'Notice your feet.'},turnComplete:true},135000,135,765)
 if(!playing)p.playbackEnd(136000)
 assert.equal(p.isActive(),true)
 return p
}
test('quiet pause preserves the unspent interval instead of rushing after unlock',()=>{
 const p=activePacer()
 assert.equal(p.pauseAtBoundary(146000),true)
 assert.equal(p.nextCue(246000,146,754),null)
 assert.equal(p.resumeAfterPause(246000),true)
 assert.equal(p.nextCue(261999,161,739),null)
 const cue=p.nextCue(262000,162,738)
 assert.match(cue.realtimeInput.text,/one short next cue/)
 assert.equal(p.nextCue(263000,163,737),null)
})
test('a fully received but interrupted audible cue is repeated once before advancing',()=>{
 const p=activePacer({playing:true})
 assert.equal(p.pauseAtBoundary(136000),true)
 assert.equal(p.resumeAfterPause(146000),true)
 const repeat=p.nextCue(146000,136,764)
 assert.match(repeat.realtimeInput.text,/Repeat ONLY the current unfinished short instruction/)
 assert.equal(p.nextCue(147000,137,763),null)
 delivered(p,{outputTranscription:{text:'Notice your feet.'}},147000,137)
 assert.equal(p.nextCue(173999,163,737),null)
 assert.match(p.nextCue(174000,164,736).realtimeInput.text,/one short next cue/)
})
test('no practice on unconfirmed consent, unfinished provider reply, or stale pause',()=>{
 const p=createAntiStressGuidedVoicePacer('anti_stress_ground','en')
 delivered(p,{outputTranscription:{text:invite}},130000,130)
 assert.equal(p.pauseAtBoundary(131000),false)
 const q=activePacer()
 q.noteAudio()
 assert.equal(q.pauseAtBoundary(146000),false)
 const stale=activePacer()
 assert.equal(stale.pauseAtBoundary(146000),true)
 assert.equal(stale.resumeAfterPause(746001),false)
 assert.equal(stale.isActive(),false)
})
test('reset/reconnect/revocation retires the retained consent and timestamps',()=>{
 const p=activePacer()
 assert.equal(p.pauseAtBoundary(146000),true)
 p.reset()
 assert.equal(p.resumeAfterPause(246000),false)
 assert.equal(p.nextCue(246000,146,754),null)
})
test('native integration retains only the same transport and displays an honest dim mode',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(source,/r\.practiceHoldSocket===r\.socket&&r\.ready/)
 assert.match(source,/!r\.inputGate\.userSpeech&&!r\.inputGate\.voicedMs&&!r\.inputGate\.coachPending/)
 assert.match(source,/else if\(!r\.parked\|\|!r\.practiceHoldSocket\)r\.practicePacer\?\.reset\(\)/)
 assert.match(source,/function reconnect\(r\)\{\s*clearPracticeHold\(r\)/)
 assert.match(source,/releaseCapture\(r\);if\(!hold\)/)
 assert.match(source,/data-native-meditation-dark/)
 assert.match(source,/dialog\.showModal\(\)/)
 assert.match(source,/dialog\?\.open\)dialog\.close\(\)/)
})
