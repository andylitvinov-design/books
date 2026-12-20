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
import './native-draft-projection.test.mjs';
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

// Express Analysis: private consent, journal replay, advisory timing and messenger handoff.
import './express-analysis-intake.test.mjs'
import './express-analysis-voice.test.mjs'
import './express-analysis-messenger.test.mjs'

// Standard voice entry, retry and the closed audition share the release build.
import './coach-standard-module-live.test.mjs'
import './coach-standard-module-session-entry.test.mjs'
import './coach-relay-playback-drain.test.mjs'
import './coach-module-diana.test.mjs'
