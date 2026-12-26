import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coachModuleMotionSource} from '../lib/coaching/coach-module-media-contract.mjs'
const media={opening:'/opening.mp4',listening:'/listening.mp4'}
test('admitted coach calls open with a one-shot clip, then use the quiet loop',()=>{
 assert.equal(coachModuleMotionSource(media,{sessionContext:true}),media.opening)
 assert.equal(coachModuleMotionSource(media,{sessionContext:true,openingDone:true}),media.listening)
 assert.equal(coachModuleMotionSource(media,{presentationActive:true}),media.opening)
 assert.equal(coachModuleMotionSource(media),media.listening)
})
test('missing or failed clips cannot enable a player and never select a different persona',()=>{
 assert.equal(coachModuleMotionSource(null,{sessionContext:true}),null)
 assert.equal(coachModuleMotionSource(media,{sessionContext:true,failed:[media.opening]}),media.listening)
 assert.equal(coachModuleMotionSource(media,{sessionContext:true,failed:[media.opening,media.listening]}),null)
 assert.equal(coachModuleMotionSource(media,{sessionContext:true,openingDone:true,failed:[media.listening]}),null)
})
test('runtime uses this selection on exactly the admitted module, stays muted and honors reduced motion',()=>{
 const file=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
 assert.match(file,/const moduleMotion=coachModuleMotionMedia\(personaId\)/)
 assert.match(file,/coachModuleMotionSource\(moduleMotion,\{sessionContext,presentationActive,/)
 assert.match(file,/shouldPlay=requestPoster&&supported&&hasVideo&&motionAllowed/)
 assert.match(file,/isModuleMotion\?shouldPlay&&<video[^>]*muted loop=\{src===moduleMotion.listening\} playsInline/s)
})
