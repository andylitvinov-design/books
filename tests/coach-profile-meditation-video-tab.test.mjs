import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const s=readFileSync(new URL('../components/my-coach-social-profile.jsx',import.meta.url),'utf8')
test('meditations and video tabs reuse one exact coach and locale approved practice list',()=>{
 assert.equal((s.match(/coachPracticeVideos\(locale,p.id\)/g)||[]).length,1)
 assert.match(s,/const practiceVideos=coachPracticeVideos\(locale,p.id\)/)
 assert.match(s,/const narrated=\[\.\.\.practiceVideos,/)
 assert.match(s,/meditations:practiceVideos.length\+p.meditations.length\+Number\(Boolean\(p.archivedMeditation\)\)/)
 assert.match(s,/practiceVideos.length>0&&<>.*videoGallery\(practiceVideos\)/)
})
test('video-only, archived-only and audio-only profiles do not show false empty state',()=>{
 assert.match(s,/if\(!practiceVideos.length&&!p.meditations.length&&!p.archivedMeditation\)/)
 assert.match(s,/p.archivedMeditation&&<article/)
 assert.match(s,/audioPlayer\(item,item.temple\?\.listen\|\|c.listen\)/)
})
test('videos use existing deliberate Play tile, not a new source or autoplay on tab entry',()=>{
 assert.match(s,/item.kind==='practice'\)return <ProfilePracticeTile/)
 assert.match(s,/videoMeditations:'Видеомедитации'/)
 assert.match(s,/videoMeditations:'Video meditations'/)
 assert.match(s,/videoMeditations:'Meditaciones en vídeo'/)
 assert.match(s,/function selectTab\(id,scroll=false\)\{setPlaying\(null\)/)
})
test('each practice tile mounts only once on explicit video and meditation tabs',()=>{
 const home=s.match(/\{(tab[^\n]+?)&&<section id="coach-profile-meditations"/)?.[1]
 assert.ok(home,'home meditation visibility rule exists')
 const visible=new Function('tab','return '+home)
 assert.equal(visible('photos'),true,'default profile keeps the home meditation preview')
 assert.equal(visible('stories'),true)
 assert.equal(visible('videos'),false,'the Videos tab already contains the exact same practice ID')
 assert.equal(visible('meditations'),false,'the Meditations tab already contains the same practice ID')
 assert.match(s,/\{p.videos.length\+practiceVideos.length\}/)
})
