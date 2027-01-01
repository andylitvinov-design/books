import test from 'node:test'
import assert from 'node:assert/strict'
import {buildWanInput,wanReadiness,allowedWanOutput,submitWanClip,getWanClip,downloadWanClip} from '../lib/coaching/coach-wan-provider.mjs'
const image=Buffer.from([255,216,1,2,255,217])
const audio=Buffer.from('RIFFxxxxWAVE')
const env={HH_COACH_WAN_ENABLED:'true',HH_COACH_WAN_SPEND_APPROVED:'true',REPLICATE_API_TOKEN:'mock-token-only-1234'}
const id='prediction123'
test('fixed models and bounded, non-user-editable prompts',()=>{
 const i=buildWanInput({mode:'i2v',image})
 assert.equal(i.num_frames,81);assert.equal(i.resolution,'720p');assert.equal(i.aspect_ratio,'9:16');assert.equal(i.disable_safety_checker,undefined)
 assert.equal(i.interpolate_output,false);assert.match(i.image,/^data:image\/jpeg;/)
 const speech=buildWanInput({mode:'s2v',image,audio});assert.match(speech.audio,/^data:audio\/wav;/);assert.equal(speech.num_frames_per_chunk,81);assert.equal(speech.interpolate,false)
 assert.throws(()=>buildWanInput({mode:'other',image}),/WAN_MODE/)
 assert.throws(()=>buildWanInput({mode:'s2v',image}),/WAN_INPUT_SIZE/)
 assert.throws(()=>buildWanInput({mode:'i2v',image,audio}),/WAN_UNEXPECTED_AUDIO/)
 assert.throws(()=>buildWanInput({mode:'i2v',image:Buffer.alloc(180001)}),/WAN_INPUT_SIZE/)
})
test('disabled by default; both gates and token required before POST',async()=>{
 let calls=0
 const fetchImpl=async()=>{calls++;throw Error('unexpected')}
 assert.deepEqual(wanReadiness({}),{enabled:false,spendApproved:false,hasToken:false})
 for(const candidate of [{}, {...env,HH_COACH_WAN_ENABLED:'false'},{...env,HH_COACH_WAN_SPEND_APPROVED:'false'}]){
  await assert.rejects(submitWanClip({mode:'i2v',image},{env:candidate,fetchImpl}),/WAN_DISABLED/)
 }
 assert.equal(calls,0)
})
test('official endpoint, one POST and existing-job read with spending stopped',async()=>{
 let calls=0
 const fetchImpl=async(url,opts)=>{
  calls++
  if(calls===1){
   assert.equal(url,'https://api.replicate.com/v1/models/wan-video/wan-2.2-i2v-fast/predictions')
   assert.equal(opts.method,'POST');assert.equal(opts.headers['Cancel-After'],'10m')
   assert.equal(opts.redirect,'error');assert.equal(JSON.parse(opts.body).input.num_frames,81)
  }else{assert.equal(url,'https://api.replicate.com/v1/predictions/'+id);assert.equal(opts.method,'GET')}
  return Response.json({id,status:'processing',input:'private',logs:'private'})
 }
 assert.deepEqual(await submitWanClip({mode:'i2v',image},{env,fetchImpl}),{id,state:'processing',output:null})
 await getWanClip(id,{env:{REPLICATE_API_TOKEN:env.REPLICATE_API_TOKEN},fetchImpl})
 assert.equal(calls,2)
})
test('no retries on ambiguous POST; rejects mismatched IDs and unsafe output',async()=>{
 let calls=0
 await assert.rejects(submitWanClip({mode:'i2v',image},{env,fetchImpl:async()=>{calls++;return new Response('',{status:503})}}),/WAN_PROVIDER_HTTP_503/)
 assert.equal(calls,1)
 await assert.rejects(getWanClip(id,{env,fetchImpl:async()=>Response.json({id:'different123',status:'succeeded'})}),/WAN_JOB_MISMATCH/)
 assert.equal((await getWanClip(id,{env,fetchImpl:async()=>Response.json({id,status:'succeeded',output:'http://127.0.0.1/a'})})).output,null)
 for(const url of ['http://replicate.delivery/a','https://replicate.delivery.evil/a','https://user@replicate.delivery/a','https://127.0.0.1/a','https://replicate.delivery:8080/a'])assert.equal(allowedWanOutput(url),false)
 assert.equal(allowedWanOutput('https://abc.replicate.delivery/a.mp4'),true)
})
test('download verifies destination, no auth forwarding and MP4 header',async()=>{
 const b=Buffer.alloc(1024);b.write('ftyp',4)
 const url='https://replicate.delivery/a.mp4'
 const fetchImpl=async(u,o)=>{assert.equal(u,url);assert.equal(o.headers.Authorization,undefined);assert.equal(o.redirect,'error');return new Response(b,{headers:{'content-type':'video/mp4'}})}
 assert.deepEqual(await downloadWanClip(url,{fetchImpl}),b)
 await assert.rejects(downloadWanClip('https://evil.example/a',{fetchImpl}),/WAN_OUTPUT_URL/)
 await assert.rejects(downloadWanClip(url,{fetchImpl:async()=>new Response('bad',{headers:{'content-type':'video/mp4'}})}),/WAN_INVALID_MP4/)
})
