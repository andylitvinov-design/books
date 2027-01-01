import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {COACH_PERSONAS} from '../lib/coaching/persona-registry.mjs'

import {coachModuleMotionMedia,coachModuleStaticMedia} from '../lib/coaching/coach-module-media.mjs'

const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const root='../public/images/holistic-house/my-coach-motion/'

test('all fictional personas preserve unique static identity, even future personas',()=>{
 const hashes=new Set()
 for(const persona of COACH_PERSONAS){
  // As in my-coach-natural-video, prepare the approved Genie frame before this suite.
  const id=persona.id
  const path=coachModuleMotionMedia(id)?.poster||coachModuleStaticMedia(id)?.poster
  const legacy={harry:'harry-soft-still.webp',genie:'genie-natural-opening-v2.webp',caesar:'caesar-emblem.svg'}
  const bytes=readFileSync(new URL(path?'../public'+path:root+(legacy[id]||id+'-still.webp'),import.meta.url))
  hashes.add(createHash('sha256').update(bytes).digest('hex'))
  if(id==='caesar'){
   assert.match(bytes.toString(),/^<svg /)
   assert.doesNotMatch(bytes.toString(),/<(?:image|script|animate|foreignObject)\b/i)
   continue
  }
  assert.equal(bytes.subarray(0,4).toString('ascii'),'RIFF')
  assert.equal(bytes.subarray(8,12).toString('ascii'),'WEBP')
  assert.ok(!bytes.includes(Buffer.from('ANIM')),persona.id)
 }
 assert.equal(hashes.size,COACH_PERSONAS.length)
})
test('catalog, hero and live dialogue never paint the old animated WebP',()=>{
 for(const file of ['components/my-coach-catalog.module.css',
  'components/my-coach-mira-landing.module.css','components/my-coach-live-dialogue.module.css']){
  const css=source(file)
  assert.doesNotMatch(css,/-living\.webp/)
  for(const id of ['mira','max','sofia','alex','lea','noah','iris','ray'])
   assert.ok(css.includes(id+'-still.webp'),id+' static fallback missing in '+file)
 }
})
test('browser no longer deforms eyes, lips or portrait via sound waveform',()=>{
 const avatar=source('components/app/coaching-avatar.jsx')
 const css=source('components/app/coaching-avatar.module.css')
 const live=source('components/my-coach-live-dialogue.jsx')
 const session=source('components/my-coach-live-dialogue.module.css')
 assert.match(avatar,/COACH_PERSONAS\.some\(p=>p\.id===personaId\)/)
 assert.match(avatar,/<picture className=\{styles\.livingPortraitBase\}>/)
 assert.match(avatar,/const posterPath=moduleMotion\?\.poster\|\|\(moduleStatic\?moduleStatic\.poster:/)
 assert.match(avatar,/photoId\+'-still\.webp'/)
 assert.match(avatar,/srcSet=\{posterPath\}/)
 assert.match(avatar,/src=\{posterPath\}/)
 assert.doesNotMatch(avatar,/livingPortraitMouth|requestAnimationFrame|portraitMouthAperture/)
 assert.doesNotMatch(live,/data-photo-waveform|--hh-portrait-mouth-scale|setPortraitLevel/)
 assert.doesNotMatch(session,/hh-hero-mouth-speaking|--hh-hero-mouth-image|mask-image:radial-gradient/)
 assert.match(css,/\.frame \.head,\.frame \.eyes,\.frame \.mouthTalk,\.frame \.halo\{animation:none!important/)
 assert.match(session,/sessionPortrait\[data-persona\]::after\{display:none!important;content:none!important/)
})

test('course chooser and directory use real module images and the small approved Genie frame',()=>{
 const directory=source('components/my-coach-course-directory.jsx')
 assert.match(directory,/coachModuleMotionMedia\(id\)/)
 assert.match(directory,/coachModuleStaticMedia\(id\)/)
 assert.match(directory,/if\(media\)return media\.directoryPortrait/)
 assert.match(directory,/if\(id==='genie'\)return MY_COACH_STATIC_ARTWORK\.genie256/)
 assert.doesNotMatch(directory,/genie-natural-opening-v2\.webp/)
 assert.match(directory,/src=\{courseCoachPortrait\(p\.id\)\}/)
 assert.match(source('components/my-coach-course-launch.jsx'),/src=\{courseCoachPortrait\(id\)\}/)
 const hashes=new Set()
 for(const id of ['carmen','cleopatra','dion']){
  const path=coachModuleStaticMedia(id).directoryPortrait
  assert.ok(path.startsWith('/images/holistic-house/my-coach-motion/'+id))
  const bytes=readFileSync(new URL('../public'+path,import.meta.url))
  assert.equal(bytes.subarray(8,12).toString('ascii'),'WEBP')
  assert.ok(!bytes.includes(Buffer.from('ANIM')))
  hashes.add(createHash('sha256').update(bytes).digest('hex'))
 }
 assert.equal(hashes.size,3)
})
