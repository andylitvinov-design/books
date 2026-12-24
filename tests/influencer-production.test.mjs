import test from 'node:test'
import assert from 'node:assert/strict'
import {inspectInfluencerShot,inspectInfluencerClip,inspectInfluencerMaster,assertQuickVideoIntent} from '../lib/coaching/influencer-production.mjs'
const h='a'.repeat(64), approved={sha256:h,rightsApproved:true,reviewStatus:'approved'}, p={id:'fixture',anchorId:'original',expectedAge:25,lookIds:['office']}, linked={...approved,identityAnchor:'original',lookId:'office'}
const a={original:{...approved,kind:'identity',characterId:'fixture'},still:{...linked,kind:'still'},clip:{...linked,kind:'clip',durationSeconds:6},audio:{...approved,kind:'audio',durationSeconds:11.36},short:{...approved,kind:'audio',durationSeconds:2.5}}
const s={id:'shot',intent:'CINEMATIC_ACTION',engine:'happywan-i2v',characterId:'fixture',identityAnchor:'original',lookId:'office',expectedAge:25,sourceId:'still',requestedAction:'dance',cameraStart:'full',cameraEnd:'full',durationSeconds:6,voiceMode:'voiceover',fallbackPolicy:'none',quoteCents:10,costApproved:true}
const plan=(over={},assets=a,options={budgetCents:10})=>inspectInfluencerShot({...s,...over},p,assets,options)
test('valid scene and fail-closed VID-001 engine, camera, original, look and age',()=>{
 assert.equal(plan().ok,true)
 for(const over of [{engine:'talking-avatar'},{engine:'wan-motion',cameraMotionRequired:true},{identityAnchor:'derived'},{lookId:'wrong'},{expectedAge:35},{sourceId:'missing'},{fallbackPolicy:'auto'},{voiceMode:'lipsync'},{audioSegment:{id:'audio'}},{requestedAction:''}])assert.equal(plan(over).ok,false)
 assert.equal(plan({}, {...a,original:{...a.original,reviewStatus:'pending'}}).ok,false)
 assert.throws(()=>assertQuickVideoIntent('wan-motion','CINEMATIC_ACTION'),/VID_001/)
 assert.equal(assertQuickVideoIntent('kling-turbo','CAMERA_MOTION'),'CAMERA_MOTION')
})
test('short lipsync only with accepted clip and exact matching segment; rejected clip cannot be reused',()=>{
 const speech={intent:'SPEECH_CLOSEUP',engine:'lip-sync',sourceId:'clip',durationSeconds:3,voiceMode:'lipsync',audioSegment:{id:'short',exactSegment:true}}
 assert.equal(plan(speech).ok,true)
 assert.equal(plan({...speech,audioSegment:{id:'audio',exactSegment:true}}).ok,false)
 assert.equal(plan({...speech,audioSegment:{id:'short'}}).ok,false)
 const reuse={intent:'BROLL_REUSE',engine:'reuse',sourceId:'clip',quoteCents:0}
 assert.equal(plan(reuse,a,{budgetCents:0}).ok,true)
 assert.equal(plan(reuse,{...a,clip:{...a.clip,reviewStatus:'rejected'}},{budgetCents:0}).ok,false)
})
test('budget and uncertain jobs are blocking, never auto retry',()=>{
 assert.equal(plan({},a,{budgetCents:0}).ok,false)
 assert.equal(plan({},a,{budgetCents:10,reservedCents:1}).ok,false)
 assert.equal(plan({},a,{budgetCents:10,jobState:'unknown'}).ok,false)
 assert.equal(plan({costApproved:false}).ok,false)
 assert.equal(plan({},a,{reviewOnly:true,jobState:'completed'}).ok,true)
 assert.equal(plan({engine:'talking-avatar'},a,{reviewOnly:true}).ok,false)
})
const visual=Object.fromEntries(['identity','ageAppearance','lookContinuity','anatomy','naturalMotion','requestedAction','camera','audio','fullPlayback'].map(k=>[k,true]))
const receipt={shotId:'shot',identityAnchor:'original',lookId:'office',intent:'CINEMATIC_ACTION',engine:s.engine,sourceId:s.sourceId,sha256:h,providerState:'completed',reviewStatus:'approved',reviewer:'fixture-reviewer',fullDecode:true,hasVideo:true,durationSeconds:6,visualReview:visual,actualActionVerified:true}
test('completed is not accepted; output needs full visual and technical evidence',()=>{
 assert.equal(inspectInfluencerClip(s,receipt).ok,true)
 for(const change of [{reviewStatus:'pending'},{engine:'talking-avatar'},{sourceId:'other'},{actualActionVerified:false},{sha256:'missing'},{durationSeconds:11.36},{visualReview:{...visual,ageAppearance:false}}])assert.equal(inspectInfluencerClip(s,{...receipt,...change}).ok,false)
})
test('master requires exact ordered accepted clip hashes, technical profile, QA and separate publish approval',()=>{
 const master={sha256:h,clipHashes:[h],width:1080,height:1920,videoCodec:'h264',audioCodec:'aac',durationSeconds:6,fullDecode:true,reviewStatus:'approved',reviewer:'fixture-reviewer',review:Object.fromEntries(['continuity','narrative','captionsSafe','audioMix','rights','aiDisclosure','fullPlayback'].map(k=>[k,true])),publishApproved:true}
 assert.equal(inspectInfluencerMaster([s],[receipt],master).ok,true)
 assert.equal(inspectInfluencerMaster([s],[receipt],{...master,publishApproved:false}).ok,false)
 assert.equal(inspectInfluencerMaster([s],[{...receipt,reviewStatus:'rejected'}],master).ok,false)
 assert.equal(inspectInfluencerMaster([s],[receipt],{...master,clipHashes:['b'.repeat(64)]}).ok,false)
})
