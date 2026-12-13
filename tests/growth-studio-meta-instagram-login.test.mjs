import test from 'node:test'
import assert from 'node:assert/strict'
import {buildInstagramLoginAuthorizationUrl,createInstagramLoginPublisherClient,exchangeInstagramLoginCode,instagramLoginConfigurationStatus,
  instagramLoginPublicStatus,instagramLoginRefreshPlan,refreshInstagramLoginCredentials,
  verifyInstagramLoginIdentity} from '../lib/growth-studio/meta-instagram-login.mjs'

const NOW=Date.parse('2026-12-12T15:00:00Z')
const DAY=86_400_000
const environment={META_INSTAGRAM_APP_ID:'1234567890',META_INSTAGRAM_APP_SECRET:'fixture_secret',
  META_INSTAGRAM_REDIRECT_URI:'https://holistichouse.vercel.app/api/admin/growth-studio/meta/instagram-login/callback',
  META_GRAPH_API_VERSION:'v27.0'}
const state='a'.repeat(43)
const expectedScopes=['instagram_business_basic','instagram_business_content_publish']
const profile={user_id:'17841400000000017',id:'17791400000000019',username:'wizards.secrets',account_type:'Business'}
const short={data:[{access_token:'fixture_short',user_id:profile.id,permissions:expectedScopes.join(',')}]}
const long={access_token:'fixture_long',token_type:'bearer',expires_in:5_184_000}
function fixture(...responses){
  const calls=[]
  return {calls,async fetchFn(url,options){
    calls.push({url:String(url),...options})
    assert.ok(responses.length,'unexpected provider request')
    const source=responses.shift()
    if(source instanceof Error)throw source
    return source instanceof Response?source:Response.json(source)
  }}
}
const exchange=(fetchFn,options={})=>exchangeInstagramLoginCode({code:'fixture_code',
  targetId:'wizards_secrets',expectedUsername:'@wizards.secrets',environment,fetchFn,now:NOW,...options})
const typed=(code)=>error=>error.code===code&&error.message===code&&!error.cause
async function record(){return exchange(fixture(short,long,{data:[profile]}).fetchFn)}

test('authorization URL uses only official Instagram OAuth and least requested scopes',()=>{
  const url=new URL(buildInstagramLoginAuthorizationUrl({state,environment}))
  assert.equal(url.origin,'https://www.instagram.com')
  assert.equal(url.pathname,'/oauth/authorize')
  assert.equal(url.searchParams.get('client_id'),environment.META_INSTAGRAM_APP_ID)
  assert.equal(url.searchParams.get('client_secret'),null)
  assert.equal(url.searchParams.get('enable_fb_login'),'false')
  assert.equal(url.searchParams.get('force_reauth'),'true')
  assert.equal(url.searchParams.get('state'),state)
  assert.equal(url.searchParams.get('redirect_uri'),environment.META_INSTAGRAM_REDIRECT_URI)
  assert.deepEqual(url.searchParams.get('scope').split(','),expectedScopes)
  assert.throws(()=>buildInstagramLoginAuthorizationUrl({state:'bad',environment}),typed('instagram_login_invalid_state'))
})
test('cannot silently use legacy Facebook config or report credential values',()=>{
  const fields={META_APP_ID:environment.META_INSTAGRAM_APP_ID,META_APP_SECRET:'secret',
    META_GRAPH_API_VERSION:'v27.0',META_REDIRECT_URI:'https://holistichouse.vercel.app/callback'}
  assert.deepEqual(instagramLoginConfigurationStatus(fields),{authorizationReady:false,
    missingSettings:['META_INSTAGRAM_APP_ID','META_INSTAGRAM_APP_SECRET','META_INSTAGRAM_REDIRECT_URI']})
  for(const uri of ['http://example.org/callback','https://user@social.example/callback',
    'https://social.example/callback?next=untrusted','https://social.example/#token','https://social.example//trusted']){
    assert.equal(instagramLoginConfigurationStatus({...environment,META_INSTAGRAM_REDIRECT_URI:uri}).authorizationReady,false)
  }
})
test('exchange and verify bind exact account, distinguish app-scoped ID, never expose long token in status',async()=>{
  const f=fixture(short,long,{data:[profile]})
  const saved=await exchange(f.fetchFn)
  assert.equal(saved.provider,'instagram_login')
  assert.equal(saved.targetId,'wizards_secrets')
  assert.equal(saved.instagramAccountId,profile.user_id)
  assert.equal(saved.instagramScopedId,profile.id)
  assert.equal(saved.username,profile.username)
  assert.equal(saved.accountType,'BUSINESS')
  assert.equal(saved.expiresAt,NOW+60*DAY)
  assert.equal(saved.accessToken,'fixture_long')
  const [a,b,c]=f.calls
  assert.equal(a.url,'https://api.instagram.com/oauth/access_token');assert.equal(a.method,'POST')
  assert.equal(a.body.get('code'),'fixture_code')
  assert.equal(a.body.get('client_secret'),'fixture_secret')
  assert.equal(a.body.get('redirect_uri'),environment.META_INSTAGRAM_REDIRECT_URI)
  assert.equal(new URL(b.url).searchParams.get('grant_type'),'ig_exchange_token')
  assert.equal(new URL(b.url).origin,'https://graph.instagram.com')
  assert.equal(new URL(c.url).pathname,'/v27.0/me')
  assert.equal(new URL(c.url).searchParams.get('access_token'),null)
  assert.equal(c.headers.Authorization,'Bearer fixture_long')
  assert.ok(f.calls.every(req=>req.redirect==='error'&&req.cache==='no-store'))
  const status=instagramLoginPublicStatus(saved,NOW)
  assert.equal(status.connectionState,'configured_unverified')
  assert.equal(status.refresh,'not_eligible')
  assert.doesNotMatch(JSON.stringify(status),/fixture_long|fixture_secret|fixture_short/)
})
test('preserves unquoted consecutive 17-digit IDs and accepts a direct profile body',async()=>{
  const f=fixture(new Response(
    '{"user_id":17791400000000019,"access_token":"fixture_short","permissions":"instagram_business_basic,instagram_business_content_publish"}'
  ),long,new Response('{"id":17791400000000019,"user_id":17841400000000017,"username":"wizards.secrets","account_type":"Media_Creator"}'))
  const value=await exchange(f.fetchFn)
  assert.equal(value.instagramAccountId,'17841400000000017')
  assert.equal(value.instagramScopedId,'17791400000000019')
  assert.equal(value.accountType,'MEDIA_CREATOR')
})
test('fails closed on partial grants and ambiguous or mismatched account; never extends insufficient scopes',async()=>{
  const insufficient=fixture({data:[{...short.data[0],permissions:'instagram_business_basic'}]})
  await assert.rejects(exchange(insufficient.fetchFn),typed('instagram_login_permissions_missing'))
  assert.equal(insufficient.calls.length,1)
  const oldNames=fixture({data:[{...short.data[0],permissions:'business_basic,business_content_publish'}]})
  await assert.rejects(exchange(oldNames.fetchFn),typed('instagram_login_permissions_missing'))
  const wrongOwner=fixture(short,long,{...profile,username:'andy.therapist'})
  await assert.rejects(exchange(wrongOwner.fetchFn),typed('instagram_login_identity_mismatch'))
  const wrongId=fixture(short,long,{...profile,id:'17791400000000020'})
  await assert.rejects(exchange(wrongId.fetchFn),typed('instagram_login_identity_mismatch'))
  const personal=fixture(short,long,{...profile,account_type:'PERSONAL'})
  await assert.rejects(exchange(personal.fetchFn),typed('instagram_login_professional_required'))
  const duplicate=fixture({data:[short.data[0],short.data[0]]})
  await assert.rejects(exchange(duplicate.fetchFn),typed('instagram_login_exchange_failed'))
  const before=fixture()
  await assert.rejects(exchange(before.fetchFn,{code:'fixture_code#_'}),typed('instagram_login_invalid_exchange'))
  assert.equal(before.calls.length,0)
})
test('explicitly verifies existing identity and sanitizes provider/transport errors',async()=>{
  const saved=await record()
  const different=fixture({...profile,user_id:'17841400000000018'})
  const opts={record:saved,environment,now:NOW+DAY}
  const verified=await verifyInstagramLoginIdentity({...opts,fetchFn:fixture(profile).fetchFn})
  assert.equal(verified.instagramAccountId,profile.user_id)
  assert.ok(!Object.hasOwn(verified,'accessToken'))
  await assert.rejects(verifyInstagramLoginIdentity({...opts,fetchFn:different.fetchFn}),typed('instagram_login_identity_mismatch'))
  const revoke=fixture(Response.json({error:{code:190,message:'fixture_secret'}},{status:400}))
  await assert.rejects(verifyInstagramLoginIdentity({...opts,fetchFn:revoke.fetchFn}),typed('instagram_login_reauthorization_required'))
  const rate=fixture(Response.json({error:{code:613,message:'fixture_secret'}},{status:429}))
  await assert.rejects(verifyInstagramLoginIdentity({...opts,fetchFn:rate.fetchFn}),typed('instagram_login_rate_limited'))
  await assert.rejects(exchange(fixture(new Error('https://foo.invalid/?access_token=secret')).fetchFn),typed('instagram_login_exchange_failed'))
})
test('refreshes only during due window and keeps the same verified account; expired record never calls Meta',async()=>{
  const previous=await record()
  assert.equal(instagramLoginRefreshPlan(previous,NOW+DAY-1),'not_eligible')
  assert.equal(instagramLoginRefreshPlan(previous,NOW+DAY),'current')
  assert.equal(instagramLoginRefreshPlan(previous,NOW+50*DAY),'refresh_due')
  assert.equal(instagramLoginRefreshPlan(previous,NOW+60*DAY),'reauthorization_required')
  const f=fixture()
  assert.equal(await refreshInstagramLoginCredentials({record:previous,now:NOW+DAY,
    environment,fetchFn:f.fetchFn}),previous)
  await assert.rejects(refreshInstagramLoginCredentials({record:previous,now:NOW+60*DAY,
    environment,fetchFn:f.fetchFn}),typed('instagram_login_reauthorization_required'))
  assert.equal(f.calls.length,0)
  const late=fixture({...long,access_token:'fixture_refreshed'},profile)
  const refreshed=await refreshInstagramLoginCredentials({record:previous,now:NOW+50*DAY,environment,fetchFn:late.fetchFn})
  assert.equal(refreshed.instagramAccountId,previous.instagramAccountId)
  assert.equal(refreshed.accessToken,'fixture_refreshed')
  assert.equal(refreshed.expiresAt,NOW+110*DAY)
  const url=new URL(late.calls[0].url)
  assert.equal(url.pathname,'/refresh_access_token')
  assert.equal(url.searchParams.get('grant_type'),'ig_refresh_token')
  assert.equal(url.searchParams.get('client_secret'),null)
  assert.equal(previous.accessToken,'fixture_long')
  const wrong=fixture({...long,access_token:'fixture_refreshed'},{...profile,username:'andy.therapist'})
  await assert.rejects(refreshInstagramLoginCredentials({record:previous,now:NOW+50*DAY,
    environment,fetchFn:wrong.fetchFn}),typed('instagram_login_identity_mismatch'))
})

test('fixed-host publishing uses one valid account and top-level AI disclosures, without labeling carousel children',async()=>{
  const saved=await record()
  const ids=['18000000000000001','18000000000000002','18000000000000003']
  const base='https://example-approved.pages.dev/a.'
  const f=fixture(profile,{id:ids[0]},{id:ids[1]},{id:ids[2]},{id:ids[2],status_code:'FINISHED'},
    {id:ids[1]},{id:ids[1],media_product_type:'FEED',username:profile.username},
    {data:[{quota_usage:2,config:{quota_total:100,quota_duration:86400}}]})
  const client=await createInstagramLoginPublisherClient({record:saved,expectedTargetId:'wizards_secrets',
    expectedUsername:'wizards.secrets',environment,fetchFn:f.fetchFn,now:NOW+DAY,
    allowMediaUrl:(url,kind)=>url===base+(kind==='video'?'mp4':'jpg')})
  assert.equal(client.instagramAccountId,profile.user_id)
  assert.throws(()=>client.createStoryContainer({videoUrl:base+'mp4'}),typed('instagram_login_ai_disclosure_required'))
  assert.throws(()=>client.createReelContainer({videoUrl:base+'mp4?secret=true',isAiGenerated:true}),typed('instagram_login_invalid_media'))
  assert.throws(()=>client.createImageContainer({imageUrl:'https://unapproved.com/a.jpg',isAiGenerated:false}),typed('instagram_login_invalid_media'))
  assert.deepEqual(await client.createCarouselChild({videoUrl:base+'mp4'}),{id:ids[0]})
  assert.deepEqual(await client.createCarouselChild({imageUrl:base+'jpg'}),{id:ids[1]})
  assert.throws(()=>client.createCarouselContainer({childIds:[ids[0],ids[0]],isAiGenerated:true}),
    typed('instagram_login_invalid_media'))
  assert.deepEqual(await client.createCarouselContainer({childIds:ids.slice(0,2),isAiGenerated:true}),{id:ids[2]})
  assert.deepEqual(await client.getContainerStatus(ids[2]),{id:ids[2],status_code:'FINISHED'})
  assert.deepEqual(await client.publishContainer(ids[2]),{id:ids[1]})
  assert.equal((await client.getPublishedMedia(ids[1])).username,profile.username)
  assert.deepEqual(await client.getPublishingLimit(),{usage:2,total:100,duration:86400})
  const payloads=f.calls.filter(r=>r.method==='POST').map(r=>JSON.parse(r.body))
  assert.deepEqual(payloads[0],{is_carousel_item:true,media_type:'VIDEO',video_url:base+'mp4'})
  assert.deepEqual(payloads[1],{is_carousel_item:true,image_url:base+'jpg'})
  assert.equal(payloads[2].is_ai_generated,true)
  assert.equal(payloads[2].children,ids.slice(0,2).join(','))
  assert.deepEqual(payloads[3],{creation_id:ids[2]})
  for(const r of f.calls){
    assert.equal(new URL(r.url).origin,'https://graph.instagram.com')
    assert.equal(r.headers.Authorization,'Bearer fixture_long')
    assert.ok(!r.url.includes('fixture_long'))
  }
})
test('media client verifies the account; Creator Stories fail before any requested write',async()=>{
  const saved=await record(),f=fixture({...profile,account_type:'Media_Creator'})
  const opts={record:saved,expectedTargetId:'wizards_secrets',expectedUsername:'wizards.secrets',
    environment,fetchFn:f.fetchFn,now:NOW+DAY,allowMediaUrl:()=>true}
  await assert.rejects(createInstagramLoginPublisherClient({...opts,expectedTargetId:'andy_therapist'}),typed('instagram_login_identity_mismatch'))
  const client=await createInstagramLoginPublisherClient(opts)
  assert.throws(()=>client.createStoryContainer({imageUrl:'https://example.com/ok.jpg',isAiGenerated:false}),
    typed('instagram_login_story_business_required'))
  assert.equal(f.calls.length,1)
})
