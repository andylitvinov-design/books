import './acquaintance-gemini-live.test.mjs'
import './coach-session-recovery.test.mjs'
import './voice-route-integration.test.mjs'
import './my-coach-google-chirp.test.mjs'
import './coach-session-contract.test.mjs'
import './coach-acquaintance-live-wiring.test.mjs'
import './coach-acquaintance.test.mjs'
import './my-coach-acquaintance-relay.test.mjs'
import './my-coach-private-draft-resume.test.mjs'
import './coach-gemini-live-stt-benchmark.test.mjs'
// The immutable CI manifest gate allows one additive coaching release test.
// Keep all Gemini Free voice, transport and Safari regressions in the build chain.
import './my-coach-gemini-tiers-tts.test.mjs';
import './my-coach-gemini-free-live.test.mjs';
import './my-coach-gemini-live-playback.test.mjs';
import './my-coach-gemini-live-session-playback.test.mjs';
import './native-conversation-needs.test.mjs';
import './express-live-practice-selection.test.mjs';
import './my-coach-gemini-live-failures.test.mjs';
import './my-coach-gemini-approved-voices.test.mjs';
import './my-coach-webcodecs-stream.test.mjs';
import './my-coach-stt-recovery.test.mjs';
import './my-coach-fact-verification.test.mjs';
import './acquaintance-free-duplex.test.mjs';
import './acquaintance-free-pilot.test.mjs';
import './gemini-unbilled-project.test.mjs';
import './my-coach-acquaintance-free-pilot-route.test.mjs';
import './gemini-live-upstream.test.mjs';

// Programs share this mandatory build chain; each suite is registered once.
import './course-batch-review.test.mjs'
import './clarity-relay-batch-panel.test.mjs'
import './clarity-published-protocol.test.mjs'
import './my-coach-course-launch.test.mjs'
import './clarity-course-runs.test.mjs'
import './anti-stress-mini-live.test.mjs'
import './anti-stress-mini-native-relay.test.mjs'
import './anti-stress-mini-route.test.mjs'
import './my-coach-entry-recovery-shell.test.mjs'
import './my-coach-acquaintance-availability.test.mjs'
import './acquaintance-free-pilot-allowance-ui.test.mjs'
import './anti-stress-mini-free-live.test.mjs'
import './anti-stress-mini-probe.test.mjs'
import './anti-stress-mini-free-allowance.test.mjs'
import './my-coach-training-portrait.test.mjs'

import './acquaintance-free-pilot-readiness.test.mjs'
import './acquaintance-free-pilot-availability.test.mjs'

import {buildCoachBackgroundAccent,readCoachBackgroundAccent,nativeBackgroundAccent} from '../lib/coaching/coach-background-director.mjs'
test('background Director is silent on ordinary turns and sends only compact significant accents',()=>{
 for(const signal of ['green','unknown','yellow'])assert.equal(buildCoachBackgroundAccent({drift:{signal}}),null)
 assert.equal(buildCoachBackgroundAccent({directive:{},terminal:true,drift:{signal:'red'}}),null)
 const red=buildCoachBackgroundAccent({drift:{signal:'red',codes:['possible_repeated_question'],persistentRepeat:true}})
 assert.match(red,/Avoid repeating/)
 assert.equal(readCoachBackgroundAccent({guidance:'OLD DIRECTOR SCRIPT'}),null)
 assert.equal(readCoachBackgroundAccent({backgroundAccent:red}),red)
 assert.equal(readCoachBackgroundAccent({backgroundAccent:'x'.repeat(281)}),null)
 assert.match(buildCoachBackgroundAccent({directive:{noQuestions:true,noAdvice:true}}),/No questions until invited/)
 assert.match(buildCoachBackgroundAccent({fieldRepair:{fieldId:'goal',action:'leave_open',guidance:'PRIVATE_ANSWER'}}),/Leave unresolved field goal/)
 assert.equal(buildCoachBackgroundAccent({fieldRepair:{fieldId:'private text',action:'clarify'}}),null)
 const cue=text=>({realtimeInput:{text}})
 assert.equal(nativeBackgroundAccent(cue('[APPLICATION RELAX ORDER] Field: opening_preference. Repair reason: recognition.')),null)
 assert.match(nativeBackgroundAccent(cue('[APPLICATION RELAX ORDER] Field: practice_permission. Repair reason: recognition.')).text,/No inferred permission/)
 assert.match(nativeBackgroundAccent(cue('[APPLICATION NATIVE RESUME ORDER] Field: goal. Repair reason: out_of_order.')).text,/Unresolved protocol field goal/)
 assert.deepEqual(nativeBackgroundAccent(cue('[APPLICATION PROTOCOL REVIEW — NOT HUMAN SPEECH OR CONSENT] The client explicitly requests a review')), {explicitReview:true})
})
