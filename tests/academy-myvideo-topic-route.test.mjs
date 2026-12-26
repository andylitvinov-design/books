import test from 'node:test';import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {academyGroups,academyHref,academySelection,academyVideoTopics,academyVideoSelection,academyVideoHref,academyVideoLocaleHref,academyVideoInitialAudioLanguage} from '../lib/academy-navigation.mjs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('existing Academy navigation unchanged; 24 topic/feed/locale permutations stable',()=>{
 assert.deepEqual(academyGroups.map(x=>[x.id,x.children.length]),[['diagnostics',3],['study',4],['mysteries',8],['myvideo',0]])
 assert.deepEqual(academyVideoTopics.map(x=>x.label),['Energy','Money','Egypt','Greek'])
 for(const l of ['ru','en','es'])for(const {id:topic} of academyVideoTopics)for(const feed of ['practices','courses']){
  const s=academyVideoSelection(topic,feed);assert.deepEqual(s,{topic,feed,legacy:false})
  const url=new URL(academyVideoHref(l,s),'https://example.invalid')
  assert.equal(url.pathname,'/'+l+'/academy/principles-of-energywork');assert.equal(url.searchParams.get('section'),'myvideo')
  assert.equal(url.searchParams.get('topic'),topic);assert.equal(url.searchParams.get('feed'),feed)
  assert.equal(academyVideoLocaleHref(l,s),academyVideoHref(l,s))
 }
})
test('legacy selected-video language switch retains it, explicit topic+feed stable, malformed inputs fail closed',()=>{
 const id='0123456789a'
 for(const l of ['ru','en','es']){
  const old=academyVideoSelection();assert.equal(old.legacy,true);assert.equal(academyVideoLocaleHref(l,old,id),academyHref(l,'myvideo',id))
  const practice=academyVideoSelection('greek','practices'),courses=academyVideoSelection('greek','courses')
  assert.equal(new URL(academyVideoLocaleHref(l,practice,id),'https://example.invalid').searchParams.get('video'),id)
  assert.equal(new URL(academyVideoLocaleHref(l,courses,id),'https://example.invalid').searchParams.has('video'),false)
  assert.equal(new URL(academyVideoHref(l,practice,'x&bad=1'),'https://example.invalid').searchParams.has('video'),false)
 }
 assert.deepEqual(academyVideoSelection(['egypt'],'bad'),{topic:'energy',feed:'practices',legacy:false})
 assert.deepEqual(academySelection('free','mysteries-egyptian'),{group:'mysteries',child:'mysteries-egyptian'})
})
test('actual route, header and dark navigation use selection without changing Mystery children',()=>{
 const nav=read('components/shamanic-main-navigation.tsx'),header=read('components/my-reiki-header.tsx'),page=read('app/[locale]/academy/[[...slug]]/page.tsx'),section=read('components/academy-section-page.tsx')
 assert.match(nav,/academyVideoHref\(locale,\{topic:topic.id,feed:videoSelection.feed\}\)/)
 assert.match(nav,/Math.min\(active.children.length,4\)/)
 assert.match(header,/academyVideoLocaleHref\(language,videoSelection,academyVideo\)/)
 assert.match(page,/academyVideoSelection\(query.topic,query.feed\)/)
 assert.match(section,/VideoContent locale=\{locale\} video=\{video\} selection=\{videoSelection\}/)
})
test('course cards delegate to canonical course entrances, preserve access and avoid lesson duplicates',()=>{
 const cards=read('components/academy-video-course-feed.tsx')
 assert.match(cards,/coachCourseDetailsHref\(locale,"goal"\)/)
 assert.match(cards,/discoveryCourseHref\(locale,"business-efficiency"\)/)
 assert.match(cards,/discoveryCourseReleased\(catalog,process.env\)\?undefined:t.preview/)
 assert.match(cards,/greekVideoSeries\("ru"\).flatMap\(series=>/)
 assert.match(cards,/const first=series.lessons\[0\]/)
 assert.doesNotMatch(cards,/series.lessons.map/)
 assert.match(cards,/data-academy-video-course=\{card.id\}/)
 assert.match(cards,/<Image src=\{card.image\}/)
 assert.match(cards,/<Link href=\{card.href\} prefetch=\{false\} className=\{styles.videoCourseOpen\}/)
 assert.doesNotMatch(cards,/autoplay|<iframe|fetch\(/i)
})

test('standalone default is unchanged and selected Academy clip uses original audio',()=>{
 for(const locale of ['ru','en','es']){
  assert.equal(academyVideoInitialAudioLanguage(false,true,locale),undefined)
  assert.equal(academyVideoInitialAudioLanguage(true,false,locale),undefined)
  assert.equal(academyVideoInitialAudioLanguage(true,true,locale),locale)
 }
 assert.equal(academyVideoInitialAudioLanguage(true,true,undefined),'all')
 assert.equal(academyVideoInitialAudioLanguage(true,true,'de'),'all')
})
