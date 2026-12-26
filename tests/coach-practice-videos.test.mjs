import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {test} from 'node:test'
import {coachPracticeVideos,coachPracticeVideoPath,COACH_PRACTICE_VIDEO_CSP} from '../lib/coaching/coach-practice-videos.mjs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('the same three reviewed RU recordings back the feed and profile',()=>{
 const ids=new Set()
 for (const id of ['mira','merlin','sofia']){
  const [entry]=coachPracticeVideos('ru',id)
  assert(entry?.spoken && entry.durationSec>20 && entry.durationSec<40)
  assert.match(entry.src,/\.pages\.dev\/practice\/ru\/[a-z]+-[a-f0-9]{8}\.mp4$/)
  assert.equal(entry.captions,null) // Caption artwork already burned into the MP4.
  assert(COACH_PRACTICE_VIDEO_CSP.split(' ').includes(entry.src))
  assert(existsSync(new URL('../public'+entry.poster,import.meta.url)))
  ids.add(entry.id)
  assert.deepEqual(coachPracticeVideos('en',id),[])
 }
 assert.equal(ids.size,3)
 assert.deepEqual(coachPracticeVideos('ru','__proto__'),[])
 for (const component of ['components/use-coach-portrait-practice.js','components/my-coach-social-profile.jsx']) assert.match(read(component),/import \{coachPracticeVideos\}/)
})
test('the practice feed does not warm up legacy audio or video and stays out of private routes',()=>{
 const hook=read('components/use-coach-portrait-practice.js')
 const portrait=read('components/my-coach-greeting-gate.jsx')
 assert.doesNotMatch(hook,/profileMeditations|audioHref|cached=1|autoPlay/)
 assert.match(hook,/function toggle\(\)[\s\S]*el\.src=src[\s\S]*el\.play\(/)
 assert.doesNotMatch(portrait,/data-coach-practice-panel|practice\.track\?\.audioHref/)
 assert.match(portrait,/ref=\{practice.video\}.*preload="none"/)
 for (const path of ['/ru/my-coach','/ru/my-coach/profile/mira','/ru/coaching/sessions']) assert(coachPracticeVideoPath(path))
 for (const path of ['/ru/app','/ru/my-coach/profile/mira/settings','/api/admin','/ru/coaching/sessions/extra']) assert(!coachPracticeVideoPath(path))
})
