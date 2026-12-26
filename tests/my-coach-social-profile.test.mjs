import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {getPublicCoachProfile} from '../lib/coaching/coach-profile-data.mjs'
import {coachProfileHref} from '../lib/coaching/coach-profile-navigation.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {editorialCoachPreviews} from '../lib/coaching/editorial-coach-previews.mjs'
test('every public and staged coach has localized editorial profile, actual media counts and guarded session links',()=>{
 for(const locale of ['en','ru','es']){
  for(const id of [...PUBLIC_COACH_PERSONA_IDS,...editorialCoachPreviews(locale).map(p=>p.id)]){
   const p=getPublicCoachProfile(locale,id)
   assert.ok(p?.name&&p.role&&p.legend?.body)
   assert.equal(p.legend.aphorisms.length,2)
   assert.equal(p.admitted,PUBLIC_COACH_PERSONA_IDS.includes(id))
   assert.equal(coachProfileHref(locale,id),'/'+locale+'/my-coach/profile/'+id)
   assert.equal(new Set(p.photos.map(x=>x.src)).size,p.photos.length)
   for(const photo of p.photos){assert.ok(photo.src.startsWith('/images/holistic-house/'));assert.ok(!photo.src.endsWith('.svg'))}
   for(const video of p.videos.filter(item=>item.id!=='carmen:diaries-ep01'))assert.ok(video.src.startsWith('/images/holistic-house/')&&video.src.endsWith('.mp4'))
   if(p.admitted){assert.ok(p.talkHref.includes('coach='+id));assert.ok(p.chatHref.includes('entry=written-chat'))}
   else{assert.equal(p.talkHref,null);assert.equal(p.chatHref,null)}
   assert.equal('memory' in p,false)
  }
 }
})
test('unknown and historical hidden personas and invalid locales do not open profiles',()=>{
 for(const id of ['missing','../mira','lea','noah','iris','ray'])assert.equal(getPublicCoachProfile('ru',id),null)
 assert.equal(getPublicCoachProfile('fr','mira'),null)
 assert.equal(coachProfileHref('ru','../mira'),null)
 assert.equal(coachProfileHref('fr','mira'),null)
})
test('gallery starts only one explicit video, and uses existing local favorite storage',()=>{
 const ui=readFileSync(new URL('../components/my-coach-social-profile.jsx',import.meta.url),'utf8')
 assert.match(ui,/playing===item.id/)
 assert.match(ui,/preload="none"/)
 assert.match(ui,/hh-my-coach-favorites-v1/)
 assert.match(ui,/setPlaying\(null\);setTab\(id\)/)
 assert.match(ui,/p.admitted\?/)
})

test('Carmen profile has only the approved language version, audible after tapping',()=>{
 const cases={en:['The Longest Kiss','en-3c2d07a8'],ru:['Самый длинный поцелуй','ru-018e6a56']}
 for(const [locale,[title,asset]] of Object.entries(cases)){
  const p=getPublicCoachProfile(locale,'carmen')
  const clips=p.videos.filter(v=>v.id==='carmen:diaries-ep01')
  assert.equal(clips.length,1)
  assert.deepEqual([clips[0].title,clips[0].spoken,clips[0].src],[title,true,'https://carmen-diaries-media.pages.dev/carmen/ep01/'+asset+'.mp4'])
 }
 assert.equal(getPublicCoachProfile('es','carmen').videos.some(v=>v.kind==='episode'),false)
 assert.equal(getPublicCoachProfile('en','mira').videos.some(v=>v.kind==='episode'),false)
 const ui=readFileSync(new URL('../components/my-coach-social-profile.jsx',import.meta.url),'utf8')
 assert.match(ui,/muted=\{!item.spoken\}/)
 assert.match(ui,/const title=item.title\|\|/)
 assert.match(ui,/aria-label=\{title\}/)
 assert.match(ui,/item.spoken&&\(item.kind==='episode'\|\|/)
})

import {profileMeditation,profileMeditations,profileMeditationVoiceDirection,PROFILE_MEDITATION_EDITION} from '../lib/coaching/coach-profile-meditations.mjs'
import {approvedGeminiVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {coachGreetingObjectKey} from '../lib/coaching/coach-greeting-mp3-store.mjs'
test('authored localized profile meditations use approved voices only and separate immutable MP3 namespace',()=>{
 for(const locale of ['ru','en','es'])for(const id of [...PUBLIC_COACH_PERSONA_IDS,...editorialCoachPreviews(locale).map(p=>p.id)]){
  const tracks=profileMeditations(locale,id)
  assert.equal(tracks.length,id==='cleopatra'?7:1,id)
  const track=tracks[0]
  assert.ok(track.title&&track.body.length>500)
  assert.equal(track.segments.length,3)
  assert.deepEqual(track.durationRangeSeconds,[120,180])
  assert.equal(track.body,track.segments.join('\n\n'))
  for(const part of track.segments){assert.ok(part.length<=500&&Buffer.byteLength(part)<=1600);const n=part.trim().split(/\s+/u).length;assert.ok(n>=30&&n<=60,id)}
  const allowed=PUBLIC_COACH_PERSONA_IDS.includes(id)&&locale!=='es'&&!!approvedGeminiVoice(id,locale)
  assert.equal(Boolean(track.audioHref),allowed,id)
  if(allowed){assert.match(track.audioHref,/\/api\/coaching\/profile-meditation\//);assert.ok(track.audioHref.endsWith('edition='+PROFILE_MEDITATION_EDITION));assert.match(profileMeditationVoiceDirection(id,locale,approvedGeminiVoice(id,locale)),/RECORDED MEDITATION/)}
  else assert.equal(profileMeditationVoiceDirection(id,locale,approvedGeminiVoice(id,locale)),null)
 }
 assert.equal(profileMeditation('ru','missing'),null)
 assert.equal(profileMeditation('fr','mira'),null)
 assert.equal(profileMeditation('ru','mira','arbitrary'),null)
 const version='profile-meditation-v2-'+'a'.repeat(64)
 assert.ok(coachGreetingObjectKey('mira','ru','profile-meditation-v1-'+'a'.repeat(64)))
 assert.equal(coachGreetingObjectKey('mira','ru',version),'profile-meditations/'+version+'/ru/mira.mp3')
 assert.equal(coachGreetingObjectKey('mira','es',version),null)
 assert.equal(coachGreetingObjectKey('missing','ru',version),null)
})

import {coachIntroAudioPath} from '../lib/personal-coaching/direct-coach-intro-audio.mjs'
test('coach profile exposes only a fixed recording or the versioned archive for each locale',()=>{
 for(const locale of ['ru','en','es'])for(const id of [...PUBLIC_COACH_PERSONA_IDS,...editorialCoachPreviews(locale).map(p=>p.id)]){
  const p=getPublicCoachProfile(locale,id)
  const path=coachIntroAudioPath(id,locale)
  const fixedDianaRecording=id==='diana'&&locale==='ru'?'/audio/coaches/diana/ru-intro-v1.mp3':null
  assert.equal(p.presentationAudioHref,fixedDianaRecording??(path?path+'&archive=1':null))
 }
})
test('profile home exposes presentation and meditations before the gallery, with one active player',()=>{
 const ui=readFileSync(new URL('../components/my-coach-social-profile.jsx',import.meta.url),'utf8')
 const presentation=ui.indexOf('data-coach-profile-home-presentation')
 const meditations=ui.indexOf('data-coach-profile-home-meditations')
 const tabs=ui.indexOf('<nav className={styles.tabs}')
 assert.ok(presentation>0&&meditations>presentation&&tabs>meditations)
 assert.ok(ui.includes("tab!=='meditations'&&tab!=='videos'&&<section"),"home preview must not duplicate either explicit media tab")
 assert.ok(ui.includes('id="coach-profile-meditations"'))
 assert.ok(ui.includes("id={tab==='meditations'?'coach-profile-meditations':undefined}"))
 assert.ok(ui.includes("tab==='meditations'&&meditationLibrary()"))
 assert.ok(ui.includes('item!==presentationVideo'))
 assert.ok(ui.includes('audioHref:p.presentationAudioHref'))
 assert.ok(ui.includes("id:'profile-intro'"))
 assert.match(ui,/el\.src=item\.audioHref\s*\/\/[^\n]*\n\s*void el\.play\(\)/)
 assert.ok(ui.includes('audioFailed&&<p role="alert">'))
 assert.ok(ui.includes('preload="none"'))
})
test('only localized public coach profiles are added to the ribbon suppression scope',()=>{
 const source=readFileSync(new URL('../components/sitewide-review-ribbon.tsx',import.meta.url),'utf8')
 const line=source.split('\n').find(line=>line.includes('my-coach\\/profile'))
 assert.ok(line)
 const pattern=new RegExp(line.trim().split('.test(pathname)')[0].slice(1,-1))
 for(const locale of ['ru','en','es'])for(const id of ['mira','carmen','new-coach']){
  assert.ok(pattern.test('/'+locale+'/my-coach/profile/'+id))
  assert.ok(pattern.test('/'+locale+'/my-coach/profile/'+id+'/'))
 }
 for(const path of ['/en/services/free-situation-review','/ru/my-coach/programs/clarity','/es/my-coach/profile','/fr/my-coach/profile/mira','/en/my-coach/profile/mira/other'])assert.equal(pattern.test(path),false)
})

test('Egyptian Practices: six distinct fixed hymns, provenance, localized stages and exact voice admission',()=>{
 const ids=['temple-ra','temple-isis','temple-hathor','temple-osiris','temple-thoth','temple-amun-ra']
 for(const locale of ['ru','en','es']){
  assert.deepEqual(profileMeditations(locale,'cleopatra').slice(1).map(item=>item.id),ids)
  const allowed=PUBLIC_COACH_PERSONA_IDS.includes('cleopatra')&&locale!=='es'&&!!approvedGeminiVoice('cleopatra',locale)
  for(const id of ids){
   const item=profileMeditation(locale,'cleopatra',id)
   assert.equal(item.temple.edition,'egyptian-practices-v1')
   assert.ok(item.temple.notice&&item.temple.prelude&&item.temple.closing&&item.temple.sourceUrl.startsWith('https://'))
   assert.equal(item.segments.length,3)
   assert.equal(Boolean(item.audioHref),allowed)
   for(const part of item.segments){assert.ok(part.length<=500&&Buffer.byteLength(part)<=1600);const n=part.trim().split(/\s+/u).length;assert.ok(n>=30&&n<=60,id)}
   assert.equal(profileMeditation(locale,'mira',id),null)
  }
 }
 assert.equal(profileMeditation('fr','cleopatra','temple-ra'),null)
 assert.equal(profileMeditation('en','cleopatra','temple-unknown'),null)
 const ui=readFileSync(new URL('../components/my-coach-social-profile.jsx',import.meta.url),'utf8')
 assert.ok(ui.includes('data-egyptian-practices')&&ui.includes('item.temple.prelude')&&ui.includes('item.temple.closing'))
})
