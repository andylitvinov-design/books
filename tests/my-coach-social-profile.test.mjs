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
   for(const video of p.videos)assert.ok(video.src.startsWith('/images/holistic-house/')&&video.src.endsWith('.mp4'))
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
