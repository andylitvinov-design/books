import test from 'node:test'
// Keep the Carmen mirror regressions in the existing release test entrypoint.
import './carmen-review-media.test.mjs'
// Startup integrity must be checked by the existing dependency-installed prebuild.
import './public-webpack-bootstrap-integrity.test.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {spawnSync} from 'node:child_process'
import {coachNaturalTake,coachNaturalVideoPath,coachNaturalFilename,coachVideoPosterPath} from '../lib/coaching/coach-natural-motion.mjs'
const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')

test('all four coaches have two unique real MP4 take routes; speaking follows meaning',()=>{
 for(const id of ['mira','max','sofia','alex']){
  assert.equal(coachNaturalVideoPath(id,'idle'),'/images/holistic-house/my-coach-motion/'+id+'-natural-calm-v2.mp4')
  assert.equal(coachNaturalVideoPath(id,'listening'),'/images/holistic-house/my-coach-motion/'+id+'-natural-attentive-v2.mp4')
  assert.equal(coachNaturalVideoPath(id,'speaking','empathy'),'/images/holistic-house/my-coach-motion/'+id+'-natural-attentive-v2.mp4')
  assert.equal(coachNaturalVideoPath(id,'speaking','insight'),'/images/holistic-house/my-coach-motion/'+id+'-natural-calm-v2.mp4')
 }
 assert.equal(coachNaturalVideoPath('merlin'),null)
 assert.equal(coachNaturalVideoPath('harry'),null)
 assert.equal(coachNaturalVideoPath('unknown'),null)
 assert.equal(coachNaturalTake('idle','empathy'),'calm')
})
test('build filenames and every browser media path use the exact same asset',()=>{
 for(const personaId of ['mira','sofia','max','alex']){
  for(const take of ['calm','attentive']){
   const expected=personaId+'-natural-'+take+'-v2.mp4'
   const actual=coachNaturalFilename(personaId,take)
   assert.equal(actual,expected)
   assert.equal(coachNaturalVideoPath(personaId,take==='attentive'?'listening':'idle').split('/').at(-1),expected)
  }
 }
 assert.equal(coachNaturalFilename('harry','calm'),null)
 assert.equal(coachNaturalFilename('mira','unknown'),null)
})
test('mounted player uses only natural owner-generated MP4, never the rejected face-warp loops',()=>{
 const player=source('components/my-coach-motion-media.jsx')
 const faceCss=source('components/app/coaching-avatar.module.css')
 assert.match(player,/coachNaturalVideoPath\(personaId,state,visualScene\)/)
 assert.doesNotMatch(player,/greeting-real-v3|MEDIA_ROOT\+personaId\+'-'\+clip\+'\.mp4'/)
 assert.doesNotMatch(player,/resource2\.heygen|https?:\/\//)
 assert.match(player,/muted loop playsInline autoPlay/)
 assert.match(player,/data-coach-natural-performance=/)
 assert.match(faceCss,/\.frame\[data-photo-persona\] \.illustration\{display:none!important\}/)
})
// SHA-256 of only the original encoded video packets (ffmpeg -c:v copy -f streamhash).
// Production MP4s have a single contiguous H.264 track, so mdat has the same digest.
const originalVideoTracks = [
  ['mira-natural-calm-v2.mp4', '64323602b24d65f4121a395ac785266954b313b8a569be751afd3722b369a1e4', 480, 672],
  ['mira-natural-attentive-v2.mp4', '24203afcc3bebf0bf878f6f69eec7fb36cdf1a289e34f8445f6f5d2384d8a78d', 480, 672],
  ['sofia-natural-calm-v2.mp4', '7aef716fec5bdd3dcb80060b102bf6665979e7c21809c9f447f760d7a3b7e86b', 480, 672],
  ['sofia-natural-attentive-v2.mp4', 'a7f1a2c35c3983b8c5a18e4f9c927f794aa63ba900cf44b6973da700e71c7056', 480, 672],
  ['max-natural-calm-v2.mp4', 'cd5f6643084de04493de5be2f65efc31d6edfaf8c1fb94df129381458f02f8cc', 480, 672],
  ['max-natural-attentive-v2.mp4', 'f1d2f7d3390808e90bf00f53ebde8f7ceb35f815c5d66b0ea780f076242fbb94', 480, 672],
  ['alex-natural-calm-v2.mp4', '5998bdfefb4ffa16e51fd8c82cd54a06c51e86735e4d053485ca842a3bfa5fd6', 480, 672],
  ['alex-natural-attentive-v2.mp4', '332a33121bcacd4a72b0844907cb978276ca4424ab4ba1094d62a54cebf9d7a6', 480, 672],
  ['harry-greeting-real-v2.mp4', '693495c2b78e6c56cb6fdb6d7483aafd4688c04cb52a3203b45a08fcd4b79966', 768, 1344],
  ['merlin-greeting-real-v2.mp4', '7ea01d67b6c309e2df60be1b876701c1a2687709b21016b26f39bb6cd84793e9', 768, 1152],
  ['harry-soft-calm.mp4', 'ee576de9ec957e4820ef8fbfe2ea852dff649320e09e8e1f1b2e8bea31affd41', 360, 644],
  ['harry-soft-attentive.mp4', '6af7f323ebc4dcf8bc6e424b560c8b504fa4223fa434874415a070e2fc517f55', 360, 644]
]
test('all twelve selected MP4s preserve the source video stream and have native WebP posters', async () => {
  const directory = new URL('../public/images/holistic-house/my-coach-motion/', import.meta.url)
  for (const [name, expectedHash, width, height] of originalVideoTracks) {
    const video = readFileSync(new URL(name, directory))
    const boxes = []
    const hash = createHash('sha256')
    for (let offset = 0; offset < video.length;) {
      const size = video.readUInt32BE(offset)
      const type = video.toString('ascii', offset + 4, offset + 8)
      assert.ok(size >= 8 && offset + size <= video.length, name + ' invalid box ' + type)
      boxes.push(type)
      if (type === 'mdat') hash.update(video.subarray(offset + 8, offset + size))
      offset += size
    }
    assert.equal(boxes[0], 'ftyp', name)
    assert.ok(boxes.includes('moov') && boxes.indexOf('moov') < boxes.indexOf('mdat'), name)
    assert.equal(hash.digest('hex'), expectedHash, name + ' changed source video')
    const poster = await sharp(readFileSync(new URL(coachVideoPosterPath(name), directory))).metadata()
    assert.equal(poster.format, 'webp', name)
    assert.deepEqual([poster.width, poster.height], [width, height], name + ' poster dimensions')
  }
  assert.equal(coachVideoPosterPath(null), null)
  assert.equal(coachVideoPosterPath('unrelated.png'), null)
})
test('production prepares legacy URLs from versioned files without recompressing the native video', async () => {
 const build = source('scripts/prepare-my-coach-natural-mp4.mjs')
 const pkg = JSON.parse(source('package.json'))
 assert.match(pkg.scripts.prebuild, /node scripts\/prepare-my-coach-natural-mp4\.mjs/)
 assert.match(build, /copyFile\(current, legacy\)/)
 assert.match(build, /'-v1\.mp4'/)
 assert.doesNotMatch(build, /spawnSync|ffmpeg|fetch\(/)
 const proc = spawnSync(process.execPath, ['scripts/prepare-my-coach-natural-mp4.mjs'], {
   cwd: new URL('../',import.meta.url), encoding: 'utf8', timeout: 70000,
   env: {...process.env, VERCEL_ENV: 'preview', HH_COACH_NATURAL_BUILD: '0'}
 })
 assert.equal(proc.status, 0, proc.stderr)
 assert.match(proc.stdout, /SKIP_NON_PROD/)
 assert.match(proc.stdout, /HH_SAMIR_OPENING_POSTER genie-natural-(?:idle-v1|encourage-v2)\.mp4/)
 const poster = await sharp(readFileSync(new URL('../public/images/holistic-house/my-coach-motion/genie-natural-opening-v2.webp',import.meta.url))).metadata()
 assert.equal(poster.format, 'webp')
 assert.ok(poster.width > 0 && poster.height > 0)
 const original=readFileSync(new URL('../public/images/holistic-house/my-coach-motion/genie-natural-opening-v2.webp',import.meta.url))
 for(const width of [256,512]){
  const rail=readFileSync(new URL('../public/images/holistic-house/my-coach-motion/genie-natural-opening-v2-rail-w'+width+'.webp',import.meta.url))
  const image=await sharp(rail).metadata()
  assert.equal(image.format,'webp')
  assert.equal(image.width,width)
  assert.equal(image.height,Math.round(poster.height*width/poster.width))
  assert.ok(rail.length<original.length*(width===256?.5:1),'rail derivative must save bytes')
 }
 const {MY_COACH_STATIC_ARTWORK}=await import('../lib/coaching/my-coach-static-artwork.mjs')
 for(const [key,legacy] of Object.entries({
  genie256:'my-coach-motion/genie-natural-opening-v2-rail-w256.webp',
  genie512:'my-coach-motion/genie-natural-opening-v2-rail-w512.webp',
  reikiWeek:'reiki-week-sunrise-approved.webp',
 })){
  const url=MY_COACH_STATIC_ARTWORK[key]
  assert.match(url,/^\/images\/holistic-house\/static-card-media\/pixel-exact-[a-f0-9]{64}\.webp$/)
  const before=readFileSync(new URL('../public/images/holistic-house/'+legacy,import.meta.url))
  const after=readFileSync(new URL('../public'+url,import.meta.url))
  assert.equal(url.split('/').at(-1),'pixel-exact-'+createHash('sha256').update(after).digest('hex')+'.webp')
  assert.ok(after.length<=before.length,key+' must not grow')
  const decode=async bytes=>sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const a=await decode(before),b=await decode(after)
  assert.deepEqual([b.info.width,b.info.height,b.info.channels],[a.info.width,a.info.height,a.info.channels],key)
  assert.ok(a.data.equals(b.data),key+' must retain every decoded pixel')
 }
})

test('coach video can expand to the full hero width while typed replies restore without resetting the live session',()=>{
 const dialogue=source('components/my-coach-live-dialogue.jsx')
 const portraitCss=source('components/my-coach-live-dialogue.module.css')
 assert.match(dialogue,/const \[viewExpanded,setViewExpanded\]=useState\(true\)/)
 assert.match(dialogue,/data-coach-view-expanded=\{viewExpanded\?'true':'false'\}/)
 assert.match(dialogue,/data-coach-view-toggle/)
 assert.match(dialogue,/aria-pressed=\{viewExpanded\}/)
 assert.match(dialogue,/setViewExpanded\(value=>!value\)/)
 assert.match(dialogue,/if\(viewExpanded\)\{\s*setViewExpanded\(false\)/)
 assert.match(dialogue,/window\.requestAnimationFrame\(\(\)=>composerRef\.current\?\.focus\(\)\)/)
 assert.match(dialogue,/<MyCoachMotionMedia personaId=\{personaId\}/)
 assert.match(portraitCss,/\.root\[data-coach-view-expanded='true'\] \.sessionPortrait :global\(\[data-coach-motion-context='session'\]\)/)
 assert.match(portraitCss,/inset:0;width:100%;height:100%;max-width:none/)
 assert.match(portraitCss,/\.root\[data-coach-view-expanded='true'\] \.sessionPortrait\[data-persona\]\{\s*background-image:none!important/)
 assert.match(portraitCss,/\.root\[data-coach-view-expanded='true'\] \.textComposer\{display:none!important\}/)
 assert.match(portraitCss,/\.root\[data-coach-view-expanded='true'\] \.sessionHeroShade\{/)
})

test('Samir uses three first-party MP4 reactions without lip-sync or inference',async()=>{
 const {samirMotionTake,samirMotionPath}=await import('../lib/coaching/samir-motion.mjs')
 const motion=source('components/my-coach-motion-media.jsx')
 const layered=source('components/samir-motion-videos.jsx')
 const build=source('scripts/prepare-samir-motion-mp4.mjs')
 assert.equal(samirMotionTake('greeting','welcome'),'idle')
 assert.equal(samirMotionTake('thinking','calm'),'listening')
 assert.equal(samirMotionTake('listening','encourage'),'listening')
 assert.equal(samirMotionTake('speaking','empathy'),'idle')
 assert.equal(samirMotionTake('speaking','action'),'encourage')
 assert.equal(samirMotionPath('encourage'),
  '/images/holistic-house/my-coach-motion/genie-natural-encourage-v2.mp4')
 assert.match(motion,/samirMotionTake\(state,visualScene\)/)
 assert.match(motion,/<SamirMotionVideos take=\{samirTake\}/)
 assert.match(layered,/muted playsInline loop=\{!cycle\|\|next===name\}/)
 assert.doesNotMatch(layered,/heygen\.ai|fetch\(|speechSynthesis/)
 assert.match(build,/HH_SAMIR_MOTION/)
 const approved=readFileSync(new URL('../public/images/holistic-house/my-coach-motion/genie-natural-encourage-v2.mp4',import.meta.url))
 assert.equal(approved.toString('ascii',4,8),'ftyp')
 assert.ok(approved.includes(Buffer.from('avc1')))
 assert.equal(approved.includes(Buffer.from('soun')),false)
})

test('Carmen has recorded Despina, immutable silent video evidence and all 49 canonical scores independent of voice admission',async()=>{
 const {CARMEN_PILOT}=await import('../lib/coaching/pilots/carmen.mjs')
 const {CARMEN_RECORDED_GREETINGS,CARMEN_REVIEW_MEDIA,CARMEN_RELEASE_QA,carmenReviewSource}=await import('../lib/coaching/carmen-release-evidence.mjs')
 const {COACH_SKILL_KEYS,coachSkillMeaning}=await import('../lib/coaching/coach-skill-catalog.mjs')
 const {PUBLIC_COACH_PERSONA_IDS}=await import('../lib/coaching/public-persona-ids.mjs')
 assert.deepEqual(Object.keys(CARMEN_PILOT.skillScores),COACH_SKILL_KEYS)
 assert.equal(COACH_SKILL_KEYS.length,49)
 for(const key of COACH_SKILL_KEYS)assert.ok(coachSkillMeaning(key,CARMEN_PILOT.skillScores[key])?.instruction,key)
 assert.equal(CARMEN_PILOT.skillScores.session_flexibility,9)
 assert.equal(CARMEN_PILOT.skillScores.sexuality,8)
 for(const locale of ['ru','en']){
  const row=CARMEN_RECORDED_GREETINGS[locale]
  assert.equal(row.voice,'Despina');assert.equal(row.version,'v15');assert.equal(row.objectKey,'v15/'+locale+'/carmen.mp3')
  assert.ok(row.bytes>200000);assert.match(row.sha256,/^[a-f0-9]{64}$/)
 }
 assert.deepEqual(CARMEN_REVIEW_MEDIA.map(row=>row.id),['anchor','listening','greeting'])
 for(const row of CARMEN_REVIEW_MEDIA){
  assert.match(row.sha256,/^[a-f0-9]{64}$/);assert.ok(row.width>=1080&&row.height>=1080)
  const url=new URL(carmenReviewSource(row));assert.equal(url.search,'');assert.equal(url.protocol,'https:')
  if(row.kind==='video'){assert.equal(row.audioStreams,0);assert.equal(row.fps,24);assert.ok(row.endpointMeanAbsoluteDifference<2)}
 }
 assert.equal(carmenReviewSource({...CARMEN_REVIEW_MEDIA[0]}),null)
 assert.equal(CARMEN_RELEASE_QA.fullSpeedVisualAndDeviceAcceptance,false)
 assert.equal(CARMEN_RELEASE_QA.publicPersonaAdmission,false)
 assert.equal(CARMEN_PILOT.presentation.approvedMedia,null)
 const {COACH_MODULE_REGISTRY}=await import('../lib/coaching/coach-module-admission.mjs')
 const admission=COACH_MODULE_REGISTRY.get('carmen')
 assert.ok(admission)
 assert.equal(admission.motionAdmitted,false)
 assert.equal(PUBLIC_COACH_PERSONA_IDS.includes('carmen'),admission.admitted)
 if(admission.admitted){
  assert.equal(admission.voiceRelease?.presentationVersion,'v15')
  assert.deepEqual(admission.voices,{ru:'Despina',en:'Despina',es:null})
 }
})
test('Carmen review mirror is nonproduction-off and refuses partial or wrong bytes',async()=>{
 const {stageCarmenReviewMedia,validCarmenReviewBytes}=await import('../scripts/prepare-carmen-review-media.mjs')
 const {CARMEN_REVIEW_MEDIA}=await import('../lib/coaching/carmen-release-evidence.mjs')
 const {mkdtemp,stat,rm,readdir,mkdir,writeFile}=await import('node:fs/promises')
 const {tmpdir}=await import('node:os');const {join}=await import('node:path')
 const root=await mkdtemp(join(tmpdir(),'hh-carmen-review-'));const directory=join(root,'review')
 const log={log(){},warn(){}}
 let fetches=0
 const fake=async()=>{fetches++;return new Response(new Uint8Array([137,80,78,71,13,10,26,10]),{headers:{'content-type':'image/png'}})}
 try{
  assert.equal(await stageCarmenReviewMedia({directory,production:false,fetchImpl:fake,log}),false);assert.equal(fetches,0)
  assert.deepEqual(await readdir(root),[])
  assert.equal(await stageCarmenReviewMedia({directory,production:true,fetchImpl:fake,log}),false);assert.equal(fetches,1)
  await assert.rejects(stat(directory),error=>error.code==='ENOENT')
  assert.deepEqual(await readdir(root),[],'no partial files')
  assert.equal(validCarmenReviewBytes(Buffer.alloc(CARMEN_REVIEW_MEDIA[0].size),CARMEN_REVIEW_MEDIA[0]),false)
  const png=Buffer.from([137,80,78,71,13,10,26,10]);const fixture={kind:'image',size:png.length,sha256:createHash('sha256').update(png).digest('hex')}
  assert.equal(validCarmenReviewBytes(png,fixture),true)
  assert.equal(validCarmenReviewBytes(png,{...fixture,kind:'video'}),false)
  await mkdir(directory);await writeFile(join(directory,CARMEN_REVIEW_MEDIA[0].file),png)
  await assert.rejects(stageCarmenReviewMedia({directory,production:true,fetchImpl:fake,log}),/Existing Carmen review set is invalid/)
  assert.equal(fetches,1,'existing invalid set cannot trigger replacement')
 }finally{await rm(root,{recursive:true,force:true})}
})


test('immutable Genie rail retains coach-module poster priority and original responsive sizing',()=>{
 const catalog=source('components/my-coach-catalog.jsx')
 assert.match(catalog,/const moduleMotion=coachModuleMotionMedia\(id\)/)
 assert.match(catalog,/const stillImage = moduleMotion\?\.poster \|\|/)
 assert.match(catalog,/id==='genie'&&!moduleMotion\?\.poster\?stillImage\+' 256w, '\+MY_COACH_STATIC_ARTWORK\.genie512\+' 512w'/)
 assert.match(catalog,/const railSizes=railSrcSet\?'\(max-width: 540px\) 80px, 140px':undefined/)
 assert.match(catalog,/type=\{moduleMotion\?\.posterType\|\|/)
})

test('versioned public coach MP4s have a bounded four-day browser cache, not private or mutable media',async()=>{
 const config=source('next.config.ts')
 const list=config.match(/const coachPublicVideoSources = \[([\s\S]*?)\] as const;/)
 assert.ok(list,'explicit scoped public video cache list')
 const routes=[...list[1].matchAll(/"([^"]+)"/g)].map(m=>m[1])
 assert.equal(routes.length,2)
 const {createRequire}=await import('node:module')
 const {pathToRegexp}=createRequire(import.meta.url)('next/dist/compiled/path-to-regexp')
 const matches=path=>routes.some(route=>pathToRegexp(route).test(path))
 const {REACTION_V5_ALL_BLOCKS,REACTION_V4_ROOT,reactionV4File,COACH_ORIGINAL_OPENINGS}=await import('../lib/coaching/coach-reaction-v4-registry.mjs')
 for(const id of Object.keys(REACTION_V5_ALL_BLOCKS))assert.ok(matches(REACTION_V4_ROOT+reactionV4File(id)),id)
 for(const clip of Object.values(COACH_ORIGINAL_OPENINGS))assert.ok(matches(clip.src),clip.src)
 for(const path of ["/api/coaching/intro/ru/mira","/api/app/my-coach/video/file.mp4","/ru/app/messages","/images/holistic-house/my-coach-motion/mira-original-contact-anchor-v3.png","/images/holistic-house/my-coach-motion/mira-natural-calm.mp4","/images/holistic-house/my-coach-motion/private/clip-v2.mp4","/images/holistic-house/my-coach-motion/carmen-review-v1/carmen-greeting-silent.mp4","/videos/clients/clip-v2.mp4","/images/holistic-house/my-coach-motion/reaction-v4/mir-01-reaction-v4.mp4/extra"])assert.equal(matches(path),false,path)
 const rule=config.match(/\.\.\.coachPublicVideoSources\.map\(\(source\) => \(\{\s*source,\s*headers: \[\{ key: "Cache-Control", value: "([^"]+)" \}\],\s*\}\)\)/)
 assert.equal(rule?.[1],'public, max-age=345600, s-maxage=86400')
 assert.ok(config.indexOf('...homepagePublicImageSources.map')<config.indexOf('...coachPublicVideoSources.map'),'specific video policy must override generic image policy')
})

// Regression: the public immersive presentation is not a directory thumbnail.
test('immersive coach starts selected silent motion before staging successor layers',()=>{
 const player=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
 const layers=readFileSync(new URL('../components/coach-presentation-layers.jsx',import.meta.url),'utf8')
 const gate=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/my-coach-greeting-gate.module.css',import.meta.url),'utf8')
 assert.ok(player.includes("if(sessionContext||context==='greeting'){const rect=node.getBoundingClientRect()"))
 assert.ok(player.includes("publicHero={context==='hero'&&deferHiddenHeroMedia||context==='greeting'} publicGreeting={context==='greeting'}"))
 assert.ok(player.includes("fetchPriority={context==='hero'||context==='greeting'?'high'"))
 assert.ok(layers.includes("publicHeroLayerRequested({role,videoRole,visibleRole,hasReturn:Boolean(returnClip)})"))
 assert.ok(layers.includes("metadataMatches=coachPresentationMetadataMatches"))
 assert.ok(layers.includes("if(!metadataMatches(active,target)){fail(active,target,role);return}"))
 assert.match(player,/metadataMatches=\{selectedDion\?\.style==='standing'\?dionStandingVideoMetadataMatches:undefined\}/)
 assert.ok(layers.includes("const attempt=target.play()"))
 assert.ok(layers.includes("window.addEventListener('pointerdown',retryOnGesture,{passive:true})"))
 assert.ok(layers.includes("publicGreeting&&videoRole===role)?'auto':'metadata'"))
 assert.ok(layers.includes("publicGreeting&&failedRole==='return'&&activeRoleRef.current==='return'"))
 assert.ok(gate.includes('<MyCoachMotionMedia personaId={personaId} key={personaId} phase="greeting" context="greeting"/>'))
 assert.ok(css.includes("inset:0 0 auto;width:100%;height:var(--hh-coach-profile-height);aspect-ratio:auto;"))
 assert.ok(css.includes(".cinema[data-coach-profile-v2='true'][data-expanded='false'] .cinemaMedia{z-index:0}"))
})
