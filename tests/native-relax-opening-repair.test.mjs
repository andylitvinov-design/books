import test from 'node:test'
import assert from 'node:assert/strict'
import {createNativeAttunedRelaxCapture,nativeAttunedRelaxProtocolFields,nativeAttunedRelaxScenario} from '../lib/coaching/native-relax-attuned-capture.mjs'
import {GUIDED_IMMERSION_RELEASE} from '../lib/coaching/express-relax-guided-immersion.mjs'
function setup(locale){
 const coachId='harry',releaseId=GUIDED_IMMERSION_RELEASE
 const spec={coachId,locale,releaseId,program:'anti-stress',courseSessionId:'anti_stress_mini',protocolCourseId:'express-relax',protocolSessionId:'express_relax_harry',compactExpress:true,mode:'relax-preferences'}
 spec.fields=nativeAttunedRelaxProtocolFields(spec)
 const c=createNativeAttunedRelaxCapture('synthetic-session',spec,{attunedScope:{coachId,locale,releaseId,sessionId:'synthetic-session',attemptId:'synthetic-attempt',revision:1,readinessVerified:true}})
 return {c,question:nativeAttunedRelaxScenario(spec).opening[0].question}
}
const cue=x=>x?.realtimeInput?.text??''
for(const locale of ['ru','en'])test('initial identity is issued once; rejected mic turn repairs only the same question '+locale,()=>{
 const {c,question}=setup(locale)
 assert.match(cue(c.startCue()),/Introduce yourself briefly/)
 c.noteAudio();c.playbackStart()
 c.observe({outputTranscription:{text:question},turnComplete:true},10);c.playbackEnd()
 c.observe({inputRejected:true,turnComplete:true},20,{humanSpeech:true})
 assert.equal(c.currentCheckpoint(),'current_state')
 assert.equal(c.snapshot().rows.length,0)
 const fix=cue(c.nextCorrection())
 assert.ok(fix.includes(question))
 assert.doesNotMatch(fix,/Introduce yourself briefly/)
 assert.match(fix,/without a new introduction/)
 assert.equal(c.nextCorrection(),null)
 assert.equal(c.canPractice(),false)
})
test('reissued initial application cue cannot reintroduce the coach even before playback',()=>{
 const {c}=setup('ru')
 assert.match(cue(c.startCue()),/Introduce yourself briefly/)
 const again=cue(c.startCue())
 assert.doesNotMatch(again,/Introduce yourself briefly/)
 assert.match(again,/without a new introduction/)
})
