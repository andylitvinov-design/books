import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {protectedCoachPresence} from '../lib/coaching/coach-reaction-v4-registry.mjs'
import {REACTION_V4_RELEASED} from '../lib/coaching/coach-reaction-v4-release.mjs'
import {qualityScreenedPublicPresence} from '../lib/coaching/coach-reaction-quality.mjs'
import {stagedV8Presentation} from '../lib/coaching/coach-reaction-v8.mjs'
import {DISCOVERY_COACH_IDS,v13DiscoveryCoach,discoveryAudioParts,discoveryCoachAudioHref} from '../lib/app/discovery-coach-profile.mjs'
import {discoveryCoachCue,discoveryCoachCueIds} from '../lib/app/discovery-coach-audio-cues.mjs'
import {SELF_DISCOVERY_V4} from '../lib/app/self-discovery-v4.mjs'
import {PERSONALITY_ASSESSMENT_V8} from '../lib/app/personality-assessment-v8.mjs'
import {PERSONALITY_ASSESSMENT_V13_MODULES} from '../lib/app/personality-assessment-v13.mjs'
import {coachGreetingObjectKey} from '../lib/coaching/coach-greeting-mp3-store.mjs'
import {approvedGeminiVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
test('preserve existing V6/V8 coaches and cover V13 by exact stable lesson id',()=>{
 for(const row of [...SELF_DISCOVERY_V4,...PERSONALITY_ASSESSMENT_V8])for(const locale of ['ru','en','es'])assert.equal(discoveryCoachCue(row.id+':welcome',locale)?.coachId,row.coach)
 const lessons=PERSONALITY_ASSESSMENT_V13_MODULES.flatMap(m=>m.lessons)
 assert.equal(lessons.length,16);assert.equal(new Set(lessons.map(l=>v13DiscoveryCoach(l.id))).size,7)
 for(const l of lessons)for(const locale of ['ru','en','es'])assert.equal(discoveryCoachCue(l.id+':welcome',locale)?.coachId,v13DiscoveryCoach(l.id))
 assert.equal(v13DiscoveryCoach('constructor'),null)
})
test('only static cues, bounded chunks, frozen RU/EN voice and distinct immutable namespace',()=>{
 const ids=discoveryCoachCueIds();assert.equal(new Set(ids).size,ids.length)
 for(const id of ids)for(const locale of ['ru','en','es']){
  const cue=discoveryCoachCue(id,locale);if(id==='wellbeing-v1:welcome'&&locale!=='ru'){assert.equal(cue,null);continue}
  assert.ok(cue,id+' '+locale);assert.ok(DISCOVERY_COACH_IDS.includes(cue.coachId))
  const chunks=discoveryAudioParts(cue.text);assert.ok(chunks.length>0,id);assert.equal(chunks.join(' '),cue.text.trim().replace(/\s+/gu,' '));assert.ok(chunks.every(p=>p.length<=400))
  const hash=createHash('sha256').update(cue.text).digest('hex')
  if(locale==='es'){assert.equal(approvedGeminiVoice(cue.coachId,locale),null);assert.equal(discoveryCoachAudioHref({id,locale,coachId:cue.coachId,part:0,hash}),null)}
  else {assert.ok(approvedGeminiVoice(cue.coachId,locale));assert.match(discoveryCoachAudioHref({id,locale,coachId:cue.coachId,part:0,hash}),/^\/api\/coaching\/discovery-audio\?/)}
 }
 assert.equal(discoveryCoachCue('my private answer','ru'),null)
 assert.equal(discoveryCoachCue('v13.1-l01:phq-9:question1','en'),null)
 assert.equal(coachGreetingObjectKey('mira','ru','discovery-v1-'+'a'.repeat(64)),'self-discovery/discovery-v1-'+'a'.repeat(64)+'/ru/mira.mp3')
 assert.equal(coachGreetingObjectKey('mira','es','discovery-v1-'+'a'.repeat(64)),null)
})
test('all seven verified local motion assets and free-only source wiring',()=>{
 const root=new URL('../',import.meta.url)
 const read=p=>readFileSync(new URL(p,root),'utf8')
 const welcome=read('components/app/discovery-welcome.jsx')
 assert.match(welcome,/stagedV8Presentation\(coachId,REACTION_V4_RELEASED,qualityScreenedPublicPresence\(coachId,REACTION_V4_RELEASED,pinned\)\)/)
 assert.match(welcome,/src=\{presence\.src\} poster=\{poster\}/)
 const files=new Set()
 for(const coach of DISCOVERY_COACH_IDS){
  const pinned=protectedCoachPresence(coach,REACTION_V4_RELEASED)
  const clip=stagedV8Presentation(coach,REACTION_V4_RELEASED,qualityScreenedPublicPresence(coach,REACTION_V4_RELEASED,pinned))
  assert.ok(clip&&Math.min(clip.width,clip.height)>=1080,coach)
  assert.match(clip.src,/^\/images\/holistic-house\/my-coach-motion\/reaction-v[48]\/[a-z0-9-]+\.mp4$/i)
  assert.match(clip.poster,/^\/images\/holistic-house\/my-coach-motion\/reaction-v4\/[a-z0-9-]+\.(png|webp)$/i)
  for(const path of [clip.src,clip.poster]){
   const file='public'+path
   files.add(file)
   // Sparse worktrees can omit binaries. Only an exact skip-worktree
   // index entry counts in that case. A normal missing file still fails.
   if(!existsSync(new URL(file,root)))assert.equal(execFileSync('git',['ls-files','-t','--',file],{cwd:root,encoding:'utf8'}).trim(),'S '+file,file)
  }
 }
 assert.equal(files.size,14)
 assert.match(welcome,/muted autoPlay loop playsInline/)
 const route=read('app/api/coaching/discovery-audio/route.js')
 assert.match(route,/cue\.coachId!==coach/);assert.match(route,/sha\(cue\.text\)!==hash/);assert.match(route,/geminiCoachTtsConfig\(process\.env,'gemini_tts_free'\)/);assert.match(route,/my-coach-gemini_tts_free-global-day/);assert.doesNotMatch(route,/request\.json\(|geminiCoachTtsConfig\(process\.env,'gemini_tts_paid'\)/)
})

test('lesson mode uses non-sensitive per-tab state across the canonical runner',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 for(const file of ['self-discovery-v4-practice.jsx','self-discovery-golden-practice.jsx','personality-v13-lesson-player.jsx','app-workspace.jsx'])assert.match(read('components/app/'+file),/useDiscoveryVoiceMode\(/)
 const hook=read('components/app/use-discovery-voice-mode.js')
 assert.match(hook,/sessionStorage\.getItem\(key\)/)
 assert.match(hook,/selection\?\.key===key\?selection\.mode:'text'/)
 assert.match(hook,/sessionStorage\.setItem\(key,next\)/)
 assert.doesNotMatch(hook,/localStorage|fetch\(/)
})
