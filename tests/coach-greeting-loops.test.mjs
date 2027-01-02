import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {coachGreetingLoop,coachGreetingPoster,coachSessionPortrait} from '../lib/coaching/coach-greeting-loops.mjs'
import {coachPresentationMetadataMatches} from '../lib/coaching/coach-reaction-v4-registry.mjs'

const videos={
 carmen:'d8991be65a87aed6a4d88923354df54f4195542f3f1eab1be7a786ce18657ce4',
 cleopatra:'a4cc65294984d4c194b8a7c476335c7e71e4c4a0dbacde63581103b1f2b7c16d',
 dion:'20fcbd6371c2db3f746f2e9f74853a1e97a24c7d4a21238443ba7c7105db38f7',
}
const asset=path=>readFileSync(new URL('../public'+path,import.meta.url))

for(const [id,digest] of Object.entries(videos)){
 test(id+' has a local, silent greeting loop and matching fallback',async()=>{
  const clip=coachGreetingLoop(id,'greeting')
  assert.equal(clip.src,'/images/holistic-house/my-coach-motion/'+id+'-portrait-'+digest.slice(0,8)+'-v1.mp4')
  const mp4=asset(clip.src)
  assert.equal(createHash('sha256').update(mp4).digest('hex'),digest)
  const moov=mp4.indexOf('moov'),mdat=mp4.indexOf('mdat')
  assert.ok(moov>0&&moov<mdat)
  const header=mp4.subarray(moov,mdat)
  assert.ok(header.includes('avc1')&&header.includes('vide')&&!header.includes('soun'))
  const movie=header.indexOf('mvhd')
  assert.ok(movie>0&&header[movie+4]===0)
  const duration=header.readUInt32BE(movie+20)/header.readUInt32BE(movie+16)
  const track=header.indexOf('tkhd')
  assert.ok(track>0&&header[track+4]===0)
  const videoWidth=header.readUInt32BE(track+80)/65536
  const videoHeight=header.readUInt32BE(track+84)/65536
  assert.ok(coachPresentationMetadataMatches(clip,{duration,videoWidth,videoHeight}))
  assert.equal(coachGreetingPoster(id),clip.poster)
  const poster=await sharp(asset(clip.poster)).metadata()
  assert.deepEqual([poster.format,poster.width,poster.height],['webp',videoWidth,videoHeight])
 })
}

test('greeting cuts cannot select live reactions, directory videos or substitute coaches',()=>{
 for(const id of Object.keys(videos))for(const context of ['hero','session','avatar','card',undefined])
  assert.equal(coachGreetingLoop(id,context),null)
 for(const id of ['mira','caesar','unknown','constructor','__proto__',null])
  assert.equal(coachGreetingLoop(id,'greeting'),null)
})

test('calls use the same verified silent portrait only for its own admitted coach',()=>{
 const sources=new Set()
 for(const id of Object.keys(videos)){
  const clip=coachSessionPortrait(id,'session')
  assert.equal(clip,coachGreetingLoop(id,'greeting'))
  assert.equal(clip.id,id+'-portrait')
  sources.add(clip.src)
  for(const context of ['hero','greeting','avatar','card',undefined])assert.equal(coachSessionPortrait(id,context),null)
 }
 assert.equal(sources.size,3)
 for(const id of ['diana','unknown','mira','constructor','__proto__',null])assert.equal(coachSessionPortrait(id,'session'),null)
})

test('session portrait stays behind the camera lock and uses the muted presence player',()=>{
 const source=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
 const player=readFileSync(new URL('../components/coach-presentation-layers.jsx',import.meta.url),'utf8')
 assert.match(source,/if\(cameraGroup\)return null\s+if\(personaId==='carmen'&&sessionPortrait\)return sessionPortrait\s+return qualityScreenedPublicPresence[^\n]+\?\?sessionPortrait/)
 assert.match(source,/reserveActive=sessionContext&&!protectedHold&&Boolean\(sessionReserve\|\|contextualPack\)/)
 assert.match(source,/reserveActive\?<CoachPresentationLayers[^>]+presence=\{sessionReserve\}[^>]+enabled=\{shouldPlay\}/)
 assert.match(player,/muted loop=\{videoRole==='presence'\} playsInline/)
})
