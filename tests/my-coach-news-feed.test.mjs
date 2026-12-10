import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coachFeedLibrary,interleaveCoachFeed,filterCoachFeed} from '../lib/coaching/coach-feed-library.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {editorialCoachPreviews} from '../lib/coaching/editorial-coach-previews.mjs'
test('all public and editorial coaches have an independent truthful introduction',()=>{
 for(const id of PUBLIC_COACH_PERSONA_IDS){
  const entries=coachFeedLibrary(id)
  assert.equal(entries[0].id,id+':presentation')
  for(const entry of entries)if(entry.src)assert.match(entry.src,/^\/images\/holistic-house\/my-coach-motion\/.*\.mp4$/)
  assert.equal(new Set(entries.map(e=>e.id)).size,entries.length)
 }
 for(const lang of ['en','ru','es'])for(const p of editorialCoachPreviews(lang)){
  const entries=coachFeedLibrary(p.id,p)
  assert.equal(entries[0].coachId,p.id)
  assert.ok(!entries.some(e=>e.kind==='parable'))
 }
 assert.deepEqual(coachFeedLibrary('invalid'),[])
 assert.equal(coachFeedLibrary('not-admitted',{id:'not-admitted',motion:{opening:'https://example.invalid/video.mp4'}})[0].src,null)
})
test('interleave all coaches before later takes; no repeats; filter stable IDs',()=>{
 const roster=PUBLIC_COACH_PERSONA_IDS.map(id=>coachFeedLibrary(id))
 const entries=interleaveCoachFeed(roster)
 assert.deepEqual(entries.slice(0,roster.length).map(e=>e.coachId),PUBLIC_COACH_PERSONA_IDS)
 assert.equal(new Set(entries.map(e=>e.id)).size,entries.length)
 assert.ok(filterCoachFeed(entries,{coachId:'mira',kind:'presentation'}).every(e=>e.id==='mira:presentation'))
 assert.deepEqual(filterCoachFeed(entries,{coachId:'unknown'}),[])
})
test('feed is lazy, explicit playback, existing presentation and directory retained',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const catalog=read('components/my-coach-catalog.jsx')
 const feed=read('components/my-coach-news-feed.jsx')
 assert.match(catalog,/data-my-coach-open-feed/)
 assert.match(catalog,/data-my-coach-view="list"/)
 assert.match(catalog,/data-my-coach-view="feed"/)
 assert.match(catalog,/dynamic\(\(\) => import\('\.\/my-coach-news-feed'\)/)
 assert.match(feed,/playing&&item.src&&!failed\?<video/)
 assert.match(feed,/preload="none" muted playsInline controls/)
 assert.match(feed,/visibilitychange/)
 assert.match(feed,/IntersectionObserver/)
 assert.match(feed,/coachSessionHref\(locale,item.coachId\)/)
 assert.doesNotMatch(feed,/getUserMedia|Simli|generateVideo|localStorage/)
})
