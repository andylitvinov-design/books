import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('professional V13 shows introduction before launch and one compact manual-next test screen',()=>{
 const player=read('components/app/personality-v13-lesson-player.jsx'),runner=read('components/app/app-workspace.jsx'),css=read('components/app/discovery-golden-frame.module.css')
 assert.match(player,/continueWelcome=\(\)=>setWelcomed\(true\)/)
 assert.match(player,/stage===2&&pin\?/)
 assert.match(player,/onLaunch\(next.slot,pin,false\)/)
 assert.doesNotMatch(player,/AssessmentVoice|PersonalityV13Reflection|\/self-discovery\/wellbeing/)
 assert.match(runner,/!compactV13&&voiceAllowed&&question/)
 assert.match(runner,/mode==='guided'&&!compactV13/)
 assert.match(runner,/data-discovery-v13-question/)
 assert.match(runner,/key=\{compactV13\?question\?\.id/)
 assert.match(css,/data-discovery-v13-question=true[^\n]*min-height:44px/)
})

test('V13 cover uses automatic narration and inline portrait playback, without duplicated header/footer rows',()=>{
 const player=read('components/app/personality-v13-lesson-player.jsx'),frame=read('components/app/discovery-golden-frame.jsx'),welcome=read('components/app/discovery-welcome.jsx'),voice=read('components/app/assessment-voice.jsx'),css=read('components/app/discovery-golden-frame.module.css')
 assert.match(player,/useState\('audio'\)/)
 assert.match(player,/portraitOverlay\/>/)
 assert.match(player,/compactCourse onExit=/)
 assert.doesNotMatch(player,/styles\.footerRow/)
 assert.match(frame,/!compactCourse&&<div className=\{styles\.mobileBrand\}/)
 assert.match(frame,/className=\{styles\.courseExit\}/)
 assert.match(welcome,/muted autoPlay loop playsInline/)
 assert.match(welcome,/variant="portraitOverlay"/)
 assert.match(welcome,/enabled&&!portraitOverlay/)
 assert.match(voice,/if\(mode==='audio'&&enabled&&id\)/)
 assert.match(voice,/NotAllowedError/)
 assert.match(css,/data-portrait-overlay=true\] \.coachPortrait\{height:clamp/)
})

test('all seven discovery coaches select the screened native HD presence and never enlarge an SD fallback',async()=>{
 const {DISCOVERY_COACH_IDS,V13_DISCOVERY_COACHES}=await import('../lib/app/discovery-coach-profile.mjs')
 const {protectedCoachPresence}=await import('../lib/coaching/coach-reaction-v4-registry.mjs')
 const {REACTION_V4_RELEASED}=await import('../lib/coaching/coach-reaction-v4-release.mjs')
 const {qualityScreenedPublicPresence}=await import('../lib/coaching/coach-reaction-quality.mjs')
 const {stagedV8Presentation}=await import('../lib/coaching/coach-reaction-v8.mjs')
 const welcome=read('components/app/discovery-welcome.jsx'),css=read('components/app/discovery-golden-frame.module.css')
 for(const coach of DISCOVERY_COACH_IDS){
  const pinned=protectedCoachPresence(coach,REACTION_V4_RELEASED)
  const clip=stagedV8Presentation(coach,REACTION_V4_RELEASED,qualityScreenedPublicPresence(coach,REACTION_V4_RELEASED,pinned))
  assert.ok(clip?.src&&clip.poster,coach)
  assert.ok(Math.min(clip.width,clip.height)>=1080,coach)
  assert.ok(clip.src.includes('/reaction-v4/')||clip.src.includes('/reaction-v8/'),coach)
  if(coach==='harry')assert.equal(clip.id,'HAR-01')
 }
 assert.equal(Object.keys(V13_DISCOVERY_COACHES).length,16)
 assert.match(welcome,/qualityScreenedPublicPresence\(coachId,REACTION_V4_RELEASED,pinned\)/)
 assert.match(welcome,/video\.videoWidth!==presence\.width\|\|video\.videoHeight!==presence\.height/)
 assert.doesNotMatch(welcome,/harry-soft-|natural-calm-v2\.mp4/)
 assert.match(css,/\.coachVisual\{[^}]*object-fit:contain/)
})
