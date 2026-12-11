import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const identityBytes=new Uint8Array([255,216,255,217]);const identitySha256=createHash('sha256').update(identityBytes).digest('hex')
const identityResponse=()=>new Response(identityBytes,{headers:{'content-type':'image/jpeg','content-length':'4'}})
import {buildQuickVideo,submitQuickVideo,readQuickVideo,approvedDownloadUrl,quickVideoReadiness} from '../lib/coaching/coach-quick-video.mjs'
const imageUrl='https://holistichouse.vercel.app/images/coach.jpg',referenceUrl='https://holistichouse.vercel.app/videos/ref.mp4'
const move={model:'wan-motion',imageUrl,referenceUrl,duration:5,shotIntent:'MOTION_TRANSFER',identitySha256}
const env={DASHSCOPE_API_KEY:'mock-only',HH_COACH_QUICK_VIDEO_SPEND_APPROVED:'true'}
test('exact official move and mix routes, standard mode, estimates',()=>{
 assert.equal(buildQuickVideo(move,{}).body.model,'wan2.2-animate-move')
 assert.equal(buildQuickVideo(move,{}).estimatedUsd,.6)
 const mix=buildQuickVideo({...move,model:'wan-animate'},{})
 assert.equal(mix.body.model,'wan2.2-animate-mix')
 assert.equal(mix.body.parameters.mode,'wan-std')
 assert.equal(mix.estimatedUsd,.9)
 assert.equal(mix.body.input.watermark,true)
})
test('Kling delegates to existing validated 5s standard scene contract',()=>{
 const p=buildQuickVideo({model:'kling-turbo',imageUrl,prompt:'A natural warm smile, fixed camera.',duration:5,externalTaskId:'hh_kling_abcdefghijkl'},{})
 assert.equal(p.body.resolution,'720p');assert.equal(p.estimatedUsd,null)
})
test('reject private and arbitrary sources, unsafe durations',()=>{
 for(const input of [{...move,duration:6},{...move,duration:1},{...move,imageUrl:'https://private.example/coach.jpg'},{...move,referenceUrl:'https://holistichouse.vercel.app/videos/ref.mp4?token=secret'},{...move,referenceUrl:'http://holistichouse.vercel.app/videos/ref.mp4'}])assert.throws(()=>buildQuickVideo(input,{}))
})
test('no paid request without gate',async()=>{
 let calls=0;await assert.rejects(submitQuickVideo(move,{env:{},fetchImpl:async()=>{calls++}}),/QUICK_SPEND_DISABLED/);assert.equal(calls,0)
 assert.equal(quickVideoReadiness({}).spendEnabled,false)
})
test('mock official async POST and independent GET, no duplicate POST',async()=>{
 let calls=0;const fetchImpl=async(url,opts)=>{
  if(url===imageUrl){assert.equal(opts.method,'GET');return identityResponse()}
  calls++;assert.equal(opts.redirect,'error')
  if(calls===1){assert.match(url,/dashscope-intl\.aliyuncs\.com\/api\/v1\/services\/aigc\/image2video\/video-synthesis$/);assert.equal(opts.method,'POST');assert.equal(opts.headers['X-DashScope-Async'],'enable');return {ok:true,json:async()=>({output:{task_id:'task-12345678',task_status:'PENDING'}})}}
  assert.match(url,/\/api\/v1\/tasks\/task-12345678$/);assert.equal(opts.method,'GET');return {ok:true,json:async()=>({output:{task_id:'task-12345678',task_status:'SUCCEEDED',results:{video_url:'https://dashscope-result-sg.oss-ap-southeast-1.aliyuncs.com/test.mp4'}},usage:{video_duration:5}})}
 }
 const job=await submitQuickVideo(move,{env,fetchImpl});assert.equal(job.state,'PENDING')
 const ready=await readQuickVideo(move.model,job.id,{env,fetchImpl});assert.equal(ready.state,'SUCCEEDED');assert.equal(ready.duration,5);assert.equal(calls,2)
})
test('allowlisted archive and HTTPS upgrade, rejects SSRF and unapproved output',()=>{
 assert.match(approvedDownloadUrl('http://dashscope-result-sg.oss-ap-southeast-1.aliyuncs.com/test.mp4','wan-motion',{}),/^https:/)
 assert.throws(()=>approvedDownloadUrl('https://127.0.0.1/test.mp4','wan-motion',{}))
 assert.throws(()=>approvedDownloadUrl('https://example.com/test.mp4','kling-turbo',{}))
})

import {ownerQuickVideoCatalog,ownerQuickVideoReadiness,planOwnerQuickVideo,verifyQuickVideoSources,claimOwnerQuickVideo} from '../lib/coaching/coach-quick-video-admin.mjs'
const catalog={portraits:[{id:'carmen',path:'/images/holistic-house/my-coach-motion/carmen-review-v1/carmen-anchor.jpg',identitySha256}],references:[{id:'mira',path:'/images/holistic-house/my-coach-motion/mira-natural-calm-v2.mp4',duration:5.25}]}
const ownerInput={model:'wan-motion',shotIntent:'MOTION_TRANSFER',coach:'carmen',reference:'mira',requestId:'hh_kling_'+('a'.repeat(32))}
test('owner plan binds immutable first-party media; price rounds actual conservative reference length',()=>{
 const p=planOwnerQuickVideo(ownerInput,{catalog,env:{}})
 assert.equal(p.estimateCents,63);assert.equal(p.duration,5.25)
 assert.equal(planOwnerQuickVideo({...ownerInput,model:'wan-animate',shotIntent:'CHARACTER_REPLACE'},{catalog,env:{}}).estimateCents,95)
 assert.equal(p.request.referenceUrl,'https://holistichouse.vercel.app'+catalog.references[0].path)
 assert.throws(()=>planOwnerQuickVideo({...ownerInput,reference:'https://other.example/ref.mp4'},{catalog,env:{}}))
 assert.throws(()=>planOwnerQuickVideo({...ownerInput,coach:'__proto__'},{catalog,env:{}}))
 assert.throws(()=>planOwnerQuickVideo({...ownerInput,requestId:'unsafe'},{catalog,env:{}}))
 const actual=ownerQuickVideoCatalog()
 assert.ok(actual.portraits.some(x=>x.id==='mira'));assert.ok(actual.references.some(x=>x.id==='mira'))
 assert.ok(actual.references.every(x=>x.duration<=5.3))
})
test('browser paid gate requires durable production store, explicit flags and keys',()=>{
 const e={HH_COACH_QUICK_VIDEO_SPEND_APPROVED:'true',HH_COACH_QUICK_VIDEO_BROWSER_ENABLED:'true',DASHSCOPE_API_KEY:'mock',VERCEL_ENV:'production'}
 assert.equal(ownerQuickVideoReadiness(e).wanEnabled,false)
 const ready={...e,PRESCRIPTIONS_KV_REST_API_URL:'mock',PRESCRIPTIONS_KV_REST_API_TOKEN:'mock',PRESCRIPTIONS_DATA_ENCRYPTION_KEY:'mock'}
 assert.equal(ownerQuickVideoReadiness(ready).wanEnabled,true)
 assert.equal(ownerQuickVideoReadiness({...ready,VERCEL_ENV:'preview'}).wanEnabled,false)
 assert.equal(ownerQuickVideoReadiness({...ready,KLING_API_KEY:'mock'}).klingEnabled,false)
 assert.equal(ownerQuickVideoReadiness({...ready,KLING_API_KEY:'mock',HH_KLING_PAID_GENERATION_ENABLED:'true'}).klingEnabled,true)
})
test('immutable media HEAD preflight blocks absent or oversized inputs',async()=>{
 const p=planOwnerQuickVideo(ownerInput,{catalog,env:{}})
 let calls=0
 const f=async(u,o)=>{calls++;assert.equal(o.method,'HEAD');assert.equal(o.redirect,'error');return {ok:true,headers:new Headers({'content-type':u.endsWith('.mp4')?'video/mp4':'image/jpeg','content-length':'5000'})}}
 await verifyQuickVideoSources(p.request,{fetchImpl:f});assert.equal(calls,2)
 await assert.rejects(verifyQuickVideoSources(p.request,{fetchImpl:async()=>({ok:false,headers:new Headers()})}),/QUICK_SOURCE_UNAVAILABLE/)
 await assert.rejects(verifyQuickVideoSources(p.request,{fetchImpl:async()=>({ok:true,headers:new Headers({'content-type':'image/jpeg','content-length':'5000001'})})}),/QUICK_SOURCE_UNAVAILABLE/)
})
test('atomic limiter denies duplicate and fourth distinct request; store failure fails closed',async()=>{
 const counts=new Map(),store={async consumeAccessAttempt(key,limit){const n=(counts.get(key)||0)+1;counts.set(key,n);return n<=limit}}
 assert.equal(await claimOwnerQuickVideo(store,ownerInput.requestId),true)
 assert.equal(await claimOwnerQuickVideo(store,ownerInput.requestId),false)
 for(const c of ['b','c'])assert.equal(await claimOwnerQuickVideo(store,'hh_kling_'+c.repeat(32)),true)
 assert.equal(await claimOwnerQuickVideo(store,'hh_kling_'+'d'.repeat(32)),false)
 assert.equal(await claimOwnerQuickVideo(null,ownerInput.requestId),false)
 await assert.rejects(claimOwnerQuickVideo({consumeAccessAttempt:async()=>{throw Error('unavailable')}},ownerInput.requestId))
})

test('Kling image approval survives normalization; exactly one POST then independent read',async()=>{
 const image={model:'kling-turbo',imageUrl,shotIntent:'CINEMATIC_REACTION',identitySha256,prompt:'A natural warm smile, fixed camera.',duration:5,externalTaskId:'hh_kling_abcdefghijkl'}
 let calls=0
 const fetchImpl=async(url,opts)=>{
  if(url===imageUrl)return identityResponse()
  calls++
  if(calls===1){
   assert.equal(url,'https://api-singapore.klingai.com/image-to-video/kling-2.5-turbo')
   assert.equal(opts.method,'POST')
   const body=JSON.parse(opts.body)
   assert.equal(body.contents[1].url,imageUrl);assert.equal(body.settings.duration,5)
   return {ok:true,json:async()=>({code:0,data:{id:'kling-12345678',status:'submitted'}})}
  }
  assert.equal(opts.method,'GET')
  assert.match(url,/\/tasks\?task_ids=kling-12345678$/)
  return {ok:true,json:async()=>({code:0,data:[{id:'kling-12345678',status:'succeeded',outputs:[{type:'video',url:'https://cdn.example/result.mp4',duration:5}]}]})}
 }
 const e={HH_COACH_QUICK_VIDEO_SPEND_APPROVED:'true',KLING_API_KEY:'mock-only-123456789'}
 const job=await submitQuickVideo(image,{env:e,fetchImpl})
 assert.equal(job.id,'kling-12345678')
 const output=await readQuickVideo(image.model,job.id,{env:e,fetchImpl})
 assert.equal(output.state,'succeeded');assert.equal(output.duration,5);assert.equal(calls,2)
})

test('VID-001 paid quick adapter blocks wrong engine and unverified or changed identity before POST',async()=>{
 let posts=0;const fetchImpl=async(url,opts)=>{if(opts.method==='POST')posts++;return identityResponse()}
 await assert.rejects(submitQuickVideo({...move,shotIntent:'CINEMATIC_ACTION'},{env,fetchImpl}),/VID_001_WRONG_ENGINE/)
 await assert.rejects(submitQuickVideo({...move,identitySha256:undefined},{env,fetchImpl}),/QUICK_IDENTITY_UNVERIFIED/)
 await assert.rejects(submitQuickVideo({...move,identitySha256:'b'.repeat(64)},{env,fetchImpl}),/QUICK_IDENTITY_MISMATCH/)
 assert.equal(posts,0)
 assert.throws(()=>planOwnerQuickVideo(ownerInput,{catalog:{...catalog,portraits:[{...catalog.portraits[0],identitySha256:null}]},env:{}}),/QUICK_IDENTITY_UNVERIFIED/)
})

// Include VID-001 regressions in the existing protected coaching release suite.
import './influencer-production.test.mjs'
