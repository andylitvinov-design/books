import assert from 'node:assert/strict'
import test from 'node:test'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {DION_CALL_VIDEO_RELEASES,dionCallVideoOptions,dionCallVideoChoice,dionStandingVideoMetadataMatches} from '../lib/coaching/dion-call-video-variants.mjs'
const root='/images/holistic-house/my-coach-motion/'
function synthetic(style,stem,width,height,sha){
 return {style,id:stem,width,height,duration:style==='standing'?383/24:240/24,approved:true,sha256:sha.repeat(64),posterSha256:'c'.repeat(64),src:root+stem+'-'+sha.repeat(8)+'-v1.mp4',poster:root+stem+'-'+sha.repeat(8)+'-v1.webp'}
}
const pair=[synthetic('seated','dion-listening',630,840,'a'),synthetic('standing','dion-standing',600,900,'b')]
test('switch availability fails closed unless the exact verified pair exists',()=>{
 assert.deepEqual(dionCallVideoOptions('dion',[]),[])
 assert.deepEqual(dionCallVideoOptions('dion',[pair[0]]),[])
 assert.deepEqual(dionCallVideoOptions('dion',[pair[0],{...pair[1],approved:false}]),[])
 assert.deepEqual(dionCallVideoOptions('dion',[pair[0],{...pair[1],poster:'https://example.test/wrong.webp'}]),[])
 assert.deepEqual(dionCallVideoOptions('dion',[pair[0],{...pair[1],src:pair[0].src}]),[])
 assert.deepEqual(dionCallVideoOptions('dion',[pair[0],{...pair[1],sha256:'x'}]),[])
 assert.deepEqual(dionCallVideoOptions('dion',[pair[0],{...pair[1],height:840}]),[])
 assert.deepEqual(dionCallVideoOptions('dion',[pair[0],{...pair[1],duration:5}]),[])
 assert.deepEqual(dionCallVideoOptions('dion',[pair[0],{...pair[1],duration:10}]),[])
 assert.deepEqual(dionCallVideoOptions('dion',[pair[0],{...pair[1],duration:30}]),[])
 assert.deepEqual(dionCallVideoOptions('carmen',pair),[])
 assert.deepEqual(dionCallVideoOptions('dion',pair),pair)
})
test('two explicit styles and seated default; invalid choices never substitute another coach',()=>{
 const options=dionCallVideoOptions('dion',pair)
 assert.equal(dionCallVideoChoice(options,'standing'),pair[1])
 assert.equal(dionCallVideoChoice(options,'seated'),pair[0])
 assert.equal(dionCallVideoChoice(options,'invalid'),pair[0])
 assert.equal(dionCallVideoChoice([],null),null)
})
test('release must ship exact approved media bytes with source (no enabled missing thumbnails)',()=>{
 const releases=DION_CALL_VIDEO_RELEASES
 assert.equal(dionCallVideoOptions('dion').length,releases.every(r=>r.approved)?releases.length:0)
 for(const release of releases.filter(item=>item.approved)){
  for(const [path,expected] of [[release.src,release.sha256],[release.poster,release.posterSha256]]){
   assert.equal(createHash('sha256').update(readFileSync(new URL('../public'+path,import.meta.url))).digest('hex'),expected)
  }
 }
})
test('shared native & Smart Start call frame owns only visual selector state',()=>{
 const portrait=readFileSync(new URL('../components/coach-call-portrait.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/my-coach-greeting-gate.module.css',import.meta.url),'utf8')
 assert.match(portrait,/useState\('seated'\)/)
 assert.match(portrait,/aria-pressed=\{selected.style===option.style\}/)
 assert.match(portrait,/onClick=\{\(\)=>onSelect\(option.style\)\}/)
 assert.match(portrait,/portraitVisible&&!showLiveVideo&&selectedDion/)
 assert.match(css,/nativeDionVisualOptions\{position:absolute;top:50px;right:0/)
 assert.match(css,/nativeDionVisualOptions button\{[^}]*min-width:44px;min-height:44px/)
 for(const file of ['anti-stress-native-rehearsal.jsx','my-coach-smart-start.jsx','my-coach-live-dialogue.jsx']){
  const code=readFileSync(new URL('../components/'+file,import.meta.url),'utf8')
  assert.match(code,/<CoachCallPortrait locale=\{(?:locale|lang|conversationLang)\} personaId=\{personaId\}/)
  assert.match(code,/media=\{dionVideoStyle=>/)
  assert.match(code,/<MyCoachMotionMedia personaId=\{personaId\}[^\n]*?dionVideoStyle=\{dionVideoStyle\}/)
  assert.doesNotMatch(code,/<CoachCallPortrait[^>]+key=\{dionVideoStyle/)
 }
 const motion=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
 assert.match(motion,/selectedDion=Boolean\(dionVideoStyle\)&&context==='session'&&coachSessionPortrait/)
 assert.match(motion,/dionPair\?<CarmenSessionPresence[^>]+idle=\{sessionPortrait\} listening=\{selectedDion\} desired=\{phaseState==='listening'\?'listening':'idle'\}/)
 assert.match(motion,/sessionPortrait=selectedDion\?\.style==='standing'\?selectedDion:/)
 assert.match(motion,/reserveActive\?<CoachPresentationLayers[^>]+presence=\{sessionReserve\}/)
 assert.match(motion,/const reserveActive=sessionContext&&!protectedHold&&/)
 assert.doesNotMatch(motion,/!protectedHold\|\|Boolean\(selectedDion\)/)
})

test('legacy selector never changes written chat or training/recovery surfaces and keeps collapse toggle',()=>{
 const legacy=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 assert.match(legacy,/legacyDionOptions=!callModule&&!writtenChatEntry&&liveVoiceSelected&&liveVoiceReady&&!entryRecoveryVisible&&!trainingEntry/)
 assert.match(legacy,/<MyCoachMotionMedia personaId=\{personaId\}[^\n]*?dionVideoStyle=\{legacyDionChoice\?\.style\}/)
 assert.match(legacy,/data-coach-view-toggle[\s\S]*?legacyDionChoice&&<DionCallVideoSelector[^>]+onSelect=\{setLegacyDionVideoStyle\}/)
 const css=readFileSync(new URL('../components/my-coach-live-dialogue.module.css',import.meta.url),'utf8')
 assert.match(css,/heroDionVideoOptions\{top:65px;right:14px;z-index:12\}/)
})
test('extended duration matcher is confined to the exact approved standing clip; generic player keeps normal metadata gate',()=>{
 assert.equal(dionStandingVideoMetadataMatches(pair[1],{videoWidth:600,videoHeight:900,duration:12}),false)
 const release=dionCallVideoOptions('dion').find(item=>item.style==='standing')
 if(release){
  const match={videoWidth:release.width,videoHeight:release.height,duration:release.duration}
  assert.equal(release.duration,383/24)
  assert.equal(dionStandingVideoMetadataMatches(release,match),true)
  assert.equal(dionStandingVideoMetadataMatches(release,{...match,duration:15.958333}),true)
  assert.equal(dionStandingVideoMetadataMatches({...release},match),false)
  assert.equal(dionStandingVideoMetadataMatches(release,{...match,duration:release.duration+.4}),false)
 }
 const layers=readFileSync(new URL('../components/coach-presentation-layers.jsx',import.meta.url),'utf8')
 assert.match(layers,/metadataMatches=coachPresentationMetadataMatches/)
 const motion=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
 assert.match(motion,/metadataMatches=\{selectedDion\?\.style==='standing'\?dionStandingVideoMetadataMatches:undefined\}/)
})
