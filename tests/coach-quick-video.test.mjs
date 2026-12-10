import test from 'node:test'
import assert from 'node:assert/strict'
import {buildQuickVideo,submitQuickVideo,readQuickVideo,approvedDownloadUrl,quickVideoReadiness} from '../lib/coaching/coach-quick-video.mjs'
const imageUrl='https://holistichouse.vercel.app/images/coach.jpg',referenceUrl='https://holistichouse.vercel.app/videos/ref.mp4'
const move={model:'wan-motion',imageUrl,referenceUrl,duration:5}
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
