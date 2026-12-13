import {carmenInstagramAsset,resolveCarmenReel} from '../lib/growth-studio/carmen-instagram-campaign.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {UNIFIED_CALLBACK} from '../lib/growth-studio/meta-instagram-unified.mjs'
import {createUnifiedQueueProvider} from '../lib/growth-studio/instagram-unified-publisher.mjs'
import {sealEditorialApproval,startQueueRecord,advanceQueueItem} from '../lib/growth-studio/instagram-native-queue.mjs'
const t=1770000000000
const env={HH_GROWTH_INSTAGRAM_UNIFIED_ENABLED:'true',HH_GROWTH_INSTAGRAM_UNIFIED_PUBLISH_ENABLED:'true',
 META_UNIFIED_APP_ID:'111111',META_UNIFIED_APP_SECRET:'a'.repeat(32),META_UNIFIED_CONFIG_ID:'222222',
 META_UNIFIED_BUSINESS_ID:'333333',META_UNIFIED_REDIRECT_URI:UNIFIED_CALLBACK,
 META_UNIFIED_MEDIA_HOSTS:'fixture.pages.dev'}
const record={provider:'instagram_unified',businessId:'333333',configId:'222222',targetId:'andy_therapist',
 instagramAccountId:'444444',username:'andy.therapist',accessToken:'synthetic_bisu_token',expiresAt:t+86400000}
const verifier=({url})=>url===media.url
const media={sha256:'b'.repeat(64),type:'video',url:'https://fixture.pages.dev/digest.mp4'}
const approved=sealEditorialApproval({target:'andy_therapist',accountId:'444444',project:'fixture',locale:'en',
 format:'reel',assets:[media],caption:'AI-generated test fixture',ai:true,scheduleAt:t+120000,
 sourceId:'draft123',sourceRevision:1,approvalId:'approved123'})
function mock({owner='444444',usage=1,unknownPublish=false,quotaReadError=false}={}){
 const calls=[]
 return {calls,async fetchFn(u,o){
  calls.push([u,o]);assert.equal(u.origin,'https://graph.facebook.com')
  assert.equal(o.redirect,'error')
  assert.equal(o.headers.Authorization,'Bearer '+record.accessToken)
  assert.ok(!u.href.includes(record.accessToken))
  assert.match(o.method==='POST'?o.body.get('appsecret_proof'):u.searchParams.get('appsecret_proof'),/^[a-f0-9]{64}$/)
  if(u.pathname.endsWith('/media_publish')){
   if(unknownPublish)throw new Error('provider timed out after possible delivery')
   assert.equal(o.body.get('creation_id'),'555555')
   return Response.json({id:'666666'})
  }
  if(u.pathname.endsWith('/content_publishing_limit')){
   if(quotaReadError)throw new Error('quota lookup failed before POST')
   return Response.json({data:[{quota_usage:usage,config:{quota_total:100,quota_duration:86400}}]})
  }
  if(u.pathname.endsWith('/media')){
   assert.equal(o.body.get('is_ai_generated'),'true')
   assert.equal(o.body.get('video_url'),media.url)
   assert.equal(o.body.get('media_type'),'REELS')
   return Response.json({id:'555555'})
  }
  if(u.pathname.endsWith('/555555'))return Response.json({id:'555555',status_code:'FINISHED'})
  return Response.json({id:'666666',owner:{id:owner},username:'andy.therapist',media_type:'VIDEO',
    permalink:'https://www.instagram.com/reel/pilot123/',timestamp:new Date(t+120000).toISOString(),is_ai_generated:true})
 }}
}
const provider=(m,overrides={})=>createUnifiedQueueProvider({env,record,approved,allowMedia:verifier,authorizeWrite:()=>true,
 fetchFn:m.fetchFn,now:()=>t,...overrides})
const create=p=>p.createContainer({format:'reel',asset:media,children:[],caption:approved.caption,ai:true})
const writeCount=m=>m.calls.filter(([u,o])=>u.pathname.endsWith('/media_publish')&&o.method==='POST').length
test('uses signed Graph requests and verifies actual owner before returning a receipt',async()=>{
 const m=mock(), p=provider(m)
 assert.equal(await create(p),'555555')
 assert.equal(await p.containerStatus('555555'),'FINISHED')
 assert.equal(await p.beforePublish('555555'),true)
 assert.equal(await p.publishContainer('555555'),'666666')
 assert.equal((await p.readMedia('666666')).accountId,'444444')
 assert.equal(writeCount(m),1)
 await assert.rejects(provider(mock({owner:'777777'})).readMedia('666666'),{code:'instagram_unified_receipt_identity_mismatch'})
})
test('kill switch, invalid account, unapproved URL, and quota refusal never write a post',async()=>{
 const m=mock({usage:10})
 await assert.rejects(create(provider(m,{env:{...env,HH_GROWTH_INSTAGRAM_UNIFIED_PUBLISH_ENABLED:'false'}})),
  {code:'instagram_unified_publish_disabled'})
 assert.throws(()=>provider(m,{record:{...record,instagramAccountId:'777777'}}),{code:'instagram_unified_identity_mismatch'})
 assert.equal(m.calls.length,0)
 await assert.rejects(provider(m,{allowMedia:async()=>true}).createContainer({format:'reel',asset:{...media,url:'https://fixture.pages.dev/different.mp4'},children:[],caption:approved.caption,ai:true}),{code:'instagram_unified_invalid_asset'})
 await assert.rejects(provider(m).beforePublish('555555'),{code:'instagram_unified_quota_unavailable'})
 assert.equal(writeCount(m),0)
})
test('after an ambiguous publish result the real queue observes, never re-sends',async()=>{
 const m=mock({unknownPublish:true}), p=provider(m)
 let row=startQueueRecord(approved,{now:t})
 const store={get:async()=>row,cas:async(_,expected,next)=>{if(row.revision!==expected)return false;row=next;return true}}
 const tick=now=>advanceQueueItem({store,id:row.id,provider:p,resolveAsset:async()=>media,checkPolicy:async()=>true,now})
 await tick(t);await tick(t+60000)
 assert.equal(writeCount(m),0)
 await tick(t+120000)
 assert.equal(row.state,'publish_intent')
 await tick(t+180000);await tick(t+240000)
 assert.equal(writeCount(m),1)
})
test('image and carousel paths preserve exact approved assets and keep AI disclosure off child containers',async()=>{
 const photo={type:'image',sha256:'c'.repeat(64),url:'https://fixture.pages.dev/photo.jpg'}
 const calls=[]
 async function fetchFn(u,o){calls.push(o.body);return Response.json({id:'555555'})}
 const allowMedia=asset=>[photo,media].some(x=>asset.sha256===x.sha256&&asset.url===x.url)
 const pic=sealEditorialApproval({...approved,format:'image',assets:[photo]})
 const album=sealEditorialApproval({...approved,format:'carousel',assets:[photo,media]})
 const make=a=>provider({fetchFn},{approved:a,allowMedia})
 await make(pic).createContainer({format:'image',asset:photo,children:[],caption:pic.caption,ai:true})
 await make(album).createChild({asset:photo,type:'image'})
 await make(album).createChild({asset:media,type:'video'})
 await assert.rejects(make(album).createContainer({format:'carousel',children:['555555','555555'],caption:album.caption,ai:true}),
  {code:'instagram_unified_invalid_media'})
 await make(album).createContainer({format:'carousel',children:['555555','666666'],caption:album.caption,ai:true})
 assert.equal(calls[0].get('image_url'),photo.url)
 assert.equal(calls[0].get('is_ai_generated'),'true')
 assert.equal(calls[1].get('is_carousel_item'),'true')
 assert.equal(calls[1].has('is_ai_generated'),false)
 assert.equal(calls[2].get('media_type'),'VIDEO')
 assert.equal(calls[3].get('children'),'555555,666666')
 assert.equal(calls[3].get('is_ai_generated'),'true')
})
test('quota full or unavailable stays before the send boundary and is not reconciled as a possible post',async()=>{
 for(const settings of [{usage:10},{quotaReadError:true}]){
  const m=mock(settings),p=provider(m)
  let row=startQueueRecord(approved,{now:t})
  const store={get:async()=>row,cas:async(_,expected,next)=>{if(row.revision!==expected)return false;row=next;return true}}
  const tick=now=>advanceQueueItem({store,id:row.id,provider:p,resolveAsset:async()=>media,checkPolicy:async()=>true,now})
  await tick(t); await tick(t+120000); await tick(t+180000)
  assert.equal(writeCount(m),0)
  assert.equal(row.state,'container_pending')
  assert.equal(row.reason,'provider_preflight_blocked')
  assert.equal(row.publishBoundary,undefined)
 }
})
test('a final local refusal after durable intent does not make a POST or claim possible delivery',async()=>{
 const m=mock();let calls=0
 const p=provider(m,{authorizeWrite:()=>++calls<3})
 let row=startQueueRecord(approved,{now:t})
 const store={get:async()=>row,cas:async(_,expected,next)=>{if(row.revision!==expected)return false;row=next;return true}}
 const tick=now=>advanceQueueItem({store,id:row.id,provider:p,resolveAsset:async()=>media,checkPolicy:async()=>true,now})
 await tick(t);await tick(t+120000)
 assert.equal(writeCount(m),0)
 assert.equal(row.state,'paused')
 assert.equal(row.publishBoundary,'proven_no_dispatch')
})

test('Carmen language, pinned native account, disclosure and immutable media fail closed before Graph',async()=>{
 const cfg={...env,META_UNIFIED_CARMEN_RU_ACCOUNT_ID:'123456',META_UNIFIED_MEDIA_HOSTS:'carmen-diaries-media.pages.dev'}
 const ru=carmenInstagramAsset('diaries-ep01-ru'),en=carmenInstagramAsset('diaries-ep01-en')
 const credential={...record,targetId:'carmen_freelife',username:'carmen.freelife',instagramAccountId:'123456'}
 const a={...approved,project:'carmen',target:'carmen_freelife',accountId:'123456',locale:'ru',assets:[ru]}
 const build=(variant=a,rec=credential,options=cfg)=>createUnifiedQueueProvider({record:rec,approved:variant,
   allowMedia:()=>true,authorizeWrite:()=>true,fetchFn:()=>assert.fail('No Graph traffic on denied media'),env:options,now:()=>t})
 assert.equal(resolveCarmenReel(a,credential,cfg),ru)
 assert.equal(carmenInstagramAsset('__proto__'),null)
 assert.throws(()=>build({...a,locale:'en',assets:[en]}),{code:'instagram_unified_identity_mismatch'})
 assert.throws(()=>build({...a,assets:[en]}),{code:'instagram_unified_identity_mismatch'})
 assert.throws(()=>build({...a,ai:false}),{code:'instagram_unified_identity_mismatch'})
 assert.throws(()=>build({...a,project:'fixture'}),{code:'instagram_unified_identity_mismatch'})
 assert.throws(()=>build({...a,accountId:'999999'},{...credential,instagramAccountId:'999999'}),{code:'instagram_unified_identity_mismatch'})
 assert.throws(()=>build(a,credential,{...cfg,META_UNIFIED_CARMEN_RU_ACCOUNT_ID:''}),{code:'instagram_unified_identity_mismatch'})
 assert.throws(()=>build({...a,target:'andy_therapist',accountId:'444444'},record),{code:'instagram_unified_identity_mismatch'})
 await assert.rejects(build().createContainer({format:'reel',asset:{...ru,url:en.url},caption:a.caption,ai:true,cover:null}),
   {code:'instagram_unified_invalid_asset'})
})

test('Carmen EN uses only her exact approved English asset; MyLife cannot receive Carmen media',()=>{
 const english=carmenInstagramAsset('diaries-ep01-en')
 const englishAccount={...record,targetId:'carmen_aicoach',instagramAccountId:'555555',username:'carmen.aicoach'}
 const pins={...env,META_UNIFIED_CARMEN_EN_ACCOUNT_ID:'555555',META_UNIFIED_MYLIFE_EN_ACCOUNT_ID:'777777'}
 const enApproval={...approved,target:'carmen_aicoach',accountId:'555555',project:'carmen',assets:[english]}
 assert.deepEqual(resolveCarmenReel(enApproval,englishAccount,pins),english)
 assert.equal(resolveCarmenReel(enApproval,englishAccount,env),null)
 for(const override of [{locale:'ru'},{assets:[carmenInstagramAsset('diaries-ep01-ru')]},{ai:false}]){
  assert.equal(resolveCarmenReel({...enApproval,...override},englishAccount,pins),null)
 }
 const mylife={...record,targetId:'mylife_aicoach',username:'mylife.aicoach',instagramAccountId:'777777'}
 const mockMeta=mock()
 const wrong={...enApproval,target:mylife.targetId,accountId:mylife.instagramAccountId}
 assert.throws(()=>provider(mockMeta,{record:mylife,approved:wrong,env:pins}),{code:'instagram_unified_identity_mismatch'})
 assert.throws(()=>provider(mockMeta,{approved:{...approved,project:'mylife'},env:pins}),{code:'instagram_unified_identity_mismatch'})
 assert.throws(()=>provider(mockMeta,{record:mylife,approved:{...wrong,project:'mylife',locale:'ru'},env:pins}),{code:'instagram_unified_identity_mismatch'})
 assert.throws(()=>provider(mockMeta,{record:mylife,approved:{...wrong,project:'mylife'},env:pins}),{code:'instagram_unified_identity_mismatch'})
 assert.equal(mockMeta.calls.length,0)
})
