import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {coachFeedScripts,narratedFeedAsset,COACH_FEED_LOCALES,COACH_FEED_NARRATED_RELEASES} from '../lib/coaching/coach-feed-editorial.mjs'
import {coachFeedLibrary,interleaveCoachFeed,filterCoachFeed} from '../lib/coaching/coach-feed-library.mjs'
import {publicCoachContactPoster} from '../lib/public-coach-directory-media.mjs'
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
  assert.ok(entries.filter(e=>e.texts).every(e=>!e.src||e.spoken===true))
 }
 assert.deepEqual(coachFeedLibrary('invalid'),[])
 assert.equal(coachFeedLibrary('not-admitted',{id:'not-admitted',motion:{opening:'https://example.invalid/video.mp4'}})[0].src,null)
})
test('feed uses the same approved lightweight Mira contact frame as the public hero',()=>{
 const original='/images/holistic-house/my-coach-motion/reaction-v4/mira-original-contact-anchor-v3.png';
 const small='/images/holistic-house/portrait-static/mira-contact-768-ead394491a96.webp';
 assert.equal(publicCoachContactPoster(original),small);
 const presence=coachFeedLibrary('mira').find(item=>item.kind==='presence');
 assert.ok(presence?.src);
 assert.equal(presence.poster,small);
 assert.ok(readFileSync(new URL('../public'+small,import.meta.url)).length<100*1024);
 assert.equal(publicCoachContactPoster('/images/holistic-house/my-coach-motion/another-frame.png'),'/images/holistic-house/my-coach-motion/another-frame.png');
 assert.equal(coachFeedLibrary('not-admitted',{id:'not-admitted',portrait:'https://example.invalid/private.png'})[0].poster,null);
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
 assert.match(feed,/preload="none" muted=\{!item.spoken\} playsInline controls/)
 assert.match(feed,/visibilitychange/)
 assert.match(feed,/IntersectionObserver/)
 assert.match(feed,/coachSessionHref\(locale,item.coachId\)/)
 assert.doesNotMatch(feed,/getUserMedia|Simli|generateVideo|localStorage/)
})

test('authored stories and reflections are distinct, localized and honest until narrated releases exist',()=>{
 const allIds=[...PUBLIC_COACH_PERSONA_IDS,...editorialCoachPreviews('en').map(p=>p.id)]
 for(const id of ['mira','max','sofia','alex','merlin','harry','genie','caesar','carmen','cleopatra','dion']){
  assert.ok(allIds.includes(id));const scripts=coachFeedScripts(id)
  assert.deepEqual(scripts.map(s=>s.kind),['parable','reflection'])
  for(const script of scripts)for(const locale of COACH_FEED_LOCALES){assert.ok(script.texts[locale].title.length>3);assert.ok(script.texts[locale].body.length>30)}
 }
 const script=coachFeedScripts('carmen')[0],prefix='/images/holistic-house/my-coach-motion/editorial/carmen/parable-01/ru'
 const release={id:script.id,coachId:'carmen',kind:'parable',locale:'ru',src:prefix+'.mp4',poster:prefix+'.webp',captions:prefix+'.vtt',seconds:35,bytes:123456,sha256:'a'.repeat(64),captionSha256:'b'.repeat(64),posterSha256:'c'.repeat(64),editorialApproved:true,identityVoiceApproved:true,captionsApproved:true}
 assert.equal(narratedFeedAsset(script,'ru',[release]).spoken,true)
 for(const invalid of [{src:'https://example.com/private.mp4'},{coachId:'mira'},{locale:'en'},{bytes:9000000},{seconds:61},{editorialApproved:false},{identityVoiceApproved:false},{captionsApproved:false},{captionSha256:'wrong'}])assert.equal(narratedFeedAsset(script,'ru',[{...release,...invalid}]),null)
 assert.equal(narratedFeedAsset(script,'ru',[release,release]),null)
 for(const row of COACH_FEED_NARRATED_RELEASES){
  const s=coachFeedScripts(row.coachId).find(s=>s.id===row.id);assert.ok(narratedFeedAsset(s,row.locale))
  for(const [path,digest] of [[row.src,row.sha256],[row.poster,row.posterSha256],[row.captions,row.captionSha256]]){
   const bytes=readFileSync(new URL('../public'+path,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),digest);if(path===row.src)assert.equal(bytes.length,row.bytes);if(path===row.captions)assert.match(bytes.toString('utf8'),/^WEBVTT/)
  }
 }
})
