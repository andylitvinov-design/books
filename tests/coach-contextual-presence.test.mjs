import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {COACH_CONTEXTUAL_PRESENCE_ASSETS} from '../lib/coaching/coach-contextual-presence-assets.mjs'
import {coachContextualPresence,ownerDianaContextualPresence,contextualPresenceRole,contextualPresenceMetadataMatches} from '../lib/coaching/coach-contextual-presence.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {dionCallVideoOptions} from '../lib/coaching/dion-call-video-variants.mjs'
import {coachReactionIntent} from '../lib/coaching/coach-reaction-director.mjs'
import {createCarmenAnchorHandoff} from '../lib/coaching/carmen-anchor-handoff.mjs'

const root=new URL('../',import.meta.url),sha=b=>createHash('sha256').update(b).digest('hex')
const asset=p=>readFileSync(new URL('public'+p,root))
const read=p=>readFileSync(new URL(p,root),'utf8')
const select=(id,style,intent,phase)=>{const p=coachContextualPresence(id,'session',style);return p?.clips[contextualPresenceRole(p,intent,phase)]?.id??null}
test('all seven immutable assets ship their own verified original posters, exact duration and silent H264',()=>{
 assert.equal(COACH_CONTEXTUAL_PRESENCE_ASSETS.length,7)
 for(const clip of COACH_CONTEXTUAL_PRESENCE_ASSETS){
  const bytes=asset(clip.src)
  assert.equal(sha(bytes),clip.sha256);assert.equal(sha(asset(clip.poster)),clip.posterSha256)
  assert.ok(clip.src.includes(clip.sha256.slice(0,8)))
  assert.match(clip.endpoint,/^[0-9a-f]{32}$/)
  const moov=bytes.indexOf('moov'),mdat=bytes.indexOf('mdat'),header=bytes.subarray(moov,mdat)
  assert.ok(moov>0&&moov<mdat&&header.includes('avc1')&&header.includes('vide')&&!header.includes('soun'))
  const movie=header.indexOf('mvhd'),track=header.indexOf('tkhd')
  assert.ok(movie>0&&header[movie+4]===0&&track>0&&header[track+4]===0)
  const video={duration:header.readUInt32BE(movie+20)/header.readUInt32BE(movie+16),videoWidth:header.readUInt32BE(track+80)/65536,videoHeight:header.readUInt32BE(track+84)/65536}
  assert.equal(video.duration,10);assert.ok(contextualPresenceMetadataMatches(clip,video))
  assert.equal(contextualPresenceMetadataMatches(clip,{...video,videoWidth:video.videoWidth+1}),false)
 }
})
test('actual director intents select new clips, preserve old loops and camera lock',()=>{
 const listening=coachReactionIntent({phase:'listening',micActive:true})
 const understanding=coachReactionIntent({phase:'speaking',coachScene:'insight',turnKey:2})
 const presence=coachReactionIntent({phase:'idle'})
 assert.equal(select('carmen',null,presence),'carmen-portrait')
 assert.equal(select('carmen',null,listening),'carmen-listening')
 assert.equal(select('carmen',null,understanding),'carmen-warm-understanding')
 assert.equal(select('cleopatra',null,listening),'cleopatra-attentive')
 assert.equal(select('cleopatra',null,understanding),'cleopatra-understanding')
 assert.equal(select('dion','standing',presence),'dion-standing')
 assert.equal(select('dion','standing',listening),'dion-standing-attentive')
 assert.equal(select('dion','standing',understanding),'dion-standing')
 assert.equal(select('dion','seated',listening),'dion-listening')
 assert.equal(select('dion','seated',understanding),'dion-seated-understanding')
 assert.equal(select('dion','seated',presence),'dion-portrait')
 assert.deepEqual(dionCallVideoOptions('dion').map(d=>d.style),['seated','standing'])
 assert.equal(select('cleopatra',null,null,'listening'),'cleopatra-attentive')
 assert.equal(select('dion','standing',null,'listening'),'dion-standing-attentive')
 for(const id of ['mira','max','harry','genie','caesar','constructor','diana'])assert.equal(coachContextualPresence(id,'session','standing'),null)
 for(const context of ['card','hero','avatar','greeting'])assert.equal(coachContextualPresence('cleopatra',context),null)
})
test('safety and distress holds cannot select smiling reaction; owner-only Diana retains public gate',()=>{
 for(const coach of ['cleopatra','carmen','dion'])for(const intent of [{kind:'hold'},{kind:'understanding',reason:'safety'},{kind:'encouragement',scene:'empathy'},{kind:'empathy'}])
  assert.equal(select(coach,'standing',intent),null)
 assert.equal(PUBLIC_COACH_PERSONA_IDS.includes('diana'),false)
 assert.equal(ownerDianaContextualPresence('diana','v14'),null)
 assert.equal(ownerDianaContextualPresence('carmen','v15'),null)
 const p=ownerDianaContextualPresence('diana','v15')
 for(const [kind,id] of [['listening','diana-attentive'],['greeting','diana-welcome'],['understanding','diana-understanding']])assert.equal(p.clips[contextualPresenceRole(p,{kind})].id,id)
 const audition=read('components/staged-coach-audition.jsx')
 assert.match(audition,/const visualPack=!studio&&access&&selected\?ownerDianaContextualPresence/)
 assert.match(audition,/phase==='speaking'\?\(opening\?'greeting':'understanding'\):'listening'/)
 assert.match(audition,/if\(!data.accountId\|\|!selectedId\)throw Error/)
})
test('three-layer stage keeps outgoing until decoded wrap; hold revokes pending epoch',()=>{
 const ops=[]
 const m=createCarmenAnchorHandoff({prepare:(...x)=>ops.push(['prepare',...x]),show:(...x)=>ops.push(['show',...x]),stop:()=>{},cancel:()=>{},onReady:()=>{}})
 m.request('idle');m.enable(true)
 assert.ok(m.decoded('idle',m.snapshot().pending.token,0))
 m.request('listening');m.frame('idle',4.9,5);m.frame('idle',.04,5)
 assert.ok(m.decoded('listening',m.snapshot().pending.token,.04))
 m.request('understanding');m.frame('listening',9.9,10);m.frame('listening',.04,10)
 const epoch=m.snapshot().pending.token
 assert.equal(m.snapshot().active,'listening')
 assert.ok(m.decoded('understanding',epoch,.04))
 assert.deepEqual(ops.at(-1),['show','understanding','listening',epoch])
 m.request('idle');m.frame('understanding',9.9,10);m.frame('understanding',.04,10)
 const late=m.snapshot().pending.token;m.enable(false)
 assert.equal(m.decoded('idle',late,.04),false)
})
test('shared host routes packs to existing decoded player only behind camera lock',()=>{
 const host=read('components/my-coach-motion-media.jsx'),stage=read('components/carmen-session-presence.jsx')
 assert.match(host,/contextualActive=reserveActive&&!cameraGroup&&!isModuleMotion&&Boolean\(contextualPack\)/)
 assert.match(host,/contextualActive\?<CarmenSessionPresence[^>]+clips=\{contextualPack.clips\}[^>]+enabled=\{shouldPlay&&inViewport&&Boolean\(contextualRole\)\}/)
 assert.match(stage,/Object.entries\(clips\).map/)
 assert.match(stage,/requestVideoFrameCallback/)
 assert.match(stage,/muted loop playsInline/)
})
