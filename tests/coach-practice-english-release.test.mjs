import test from 'node:test'
import assert from 'node:assert/strict'
import {coachPracticeVideos,coachPracticeVideoPath,coachPracticeMediaSources,COACH_PRACTICE_VIDEO_CSP} from '../lib/coaching/coach-practice-videos.mjs'

const host='https://carmen-diaries-media.pages.dev'
const valid=Object.freeze({coachId:'mira',locale:'en',sha256:'a'.repeat(64),file:'mira-aaaaaaaaaaaa.mp4',
 contentType:'video/mp4',rangeStatus:206,visibleCaptionsVerified:true,bytes:120000,seconds:23.976})
test('current Russian releases and exact current media allowlist are unchanged',()=>{
 const paths={merlin:'merlin-c4374a0d.mp4',mira:'mira-6821d8e1.mp4',sofia:'sofia-1785039e.mp4'}
 assert.deepEqual(Object.entries(paths).map(([id,file])=>[coachPracticeVideos('ru',id)[0].src,host+'/practice/ru/'+file]).map(([a,b])=>a===b),[true,true,true])
 assert.equal(COACH_PRACTICE_VIDEO_CSP,Object.values(paths).map(file=>host+'/practice/ru/'+file).join(' '))
 assert.deepEqual(coachPracticeVideos('en','mira'),[])
 assert.deepEqual(coachPracticeVideos('es','mira',[valid]),[])
})
test('verified English row is shared by playback and exact URL allowlist, without duplicate subtitle overlay',()=>{
 const [row]=coachPracticeVideos('en','mira',[valid])
 assert.equal(row.title,'Quiet support')
 assert.equal(row.durationSec,24)
 assert.equal(row.src,host+'/practice/en/'+valid.file)
 assert.equal(row.captions,null)
 assert.ok(coachPracticeMediaSources([valid]).split(' ').includes(row.src))
 assert.deepEqual(coachPracticeVideos('en','merlin',[valid]),[])
})
test('unapproved files stay absent from both playback and the media allowlist',()=>{
 for(const patch of [{locale:'ru'},{file:'../private.mp4'},{file:'mira-ffffffffffff.mp4'},{sha256:'invalid'},
  {contentType:'text/html'},{rangeStatus:200},{visibleCaptionsVerified:false},{bytes:0},{bytes:26*1024*1024},{seconds:61}]){
  const pending=[{...valid,...patch}]
  assert.deepEqual(coachPracticeVideos('en','mira',pending),[])
  assert.equal(coachPracticeMediaSources(pending),COACH_PRACTICE_VIDEO_CSP)
 }
 assert.deepEqual(coachPracticeVideos('en','mira',[valid,valid]),[])
})
test('media admission stays scoped to the existing locale and presentation routes',()=>{
 for(const path of ['/en/my-coach','/en/my-coach/profile/mira','/en/coaching/sessions'])assert.ok(coachPracticeVideoPath(path))
 for(const path of ['/en/admin','/en/my-coach/account','/fr/my-coach','/en/services'])assert.ok(!coachPracticeVideoPath(path))
})
