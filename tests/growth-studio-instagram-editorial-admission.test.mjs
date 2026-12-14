import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildCarmenDraft,prepareCarmenQueuePreview} from '../lib/growth-studio/instagram-editorial-admission.mjs'
import {normalizePostFields,nextGrowthPost,isSavedGrowthPost} from '../lib/growth-studio/model.mjs'
import {carmenInstagramAsset} from '../lib/growth-studio/carmen-instagram-campaign.mjs'

const now=Date.parse('2026-12-13T20:00:00.000Z')
const info={title:'Carmen',caption:'AI-generated fixture.',scheduledAt:'2026-12-14T20:00:00.000Z'}
const id='fb4a8dc4-115a-4b3a-bd3b-bc9b0eb7c3d0'
const env={META_UNIFIED_CARMEN_EN_ACCOUNT_ID:'123456',META_UNIFIED_CARMEN_RU_ACCOUNT_ID:'654321'}
test('approved RU and EN drafts become exact queue envelopes locally, with no production side effect',()=>{
 for(const [target,assetId,locale,accountId] of [
  ['carmen_freelife','na-vysote-ru','ru','654321'],
  ['carmen_freelife','diaries-ep01-ru','ru','654321'],
  ['carmen_aicoach','diaries-ep01-en','en','123456'],
 ]){
  const fields=buildCarmenDraft({...info,target,assetId})
  const draft=nextGrowthPost({fields,id,action:'save',now:new Date(now)})
  assert.equal(isSavedGrowthPost(draft),true)
  assert.equal(prepareCarmenQueuePreview({post:draft,accountId,env,now}),null)
  const post=nextGrowthPost({current:draft,action:'approve',now:new Date(now)})
  assert.equal(isSavedGrowthPost(post),true)
  assert.equal(isSavedGrowthPost({...post,status:'planned_manual'}),false)
  assert.throws(()=>nextGrowthPost({current:post,action:'plan',now:new Date(now)}),{code:'invalid_transition'})
  const queue=prepareCarmenQueuePreview({post,accountId,env,now})
  assert.equal(queue.approved.target,target)
  assert.equal(queue.approved.locale,locale)
  assert.equal(queue.approved.project,'carmen')
  assert.equal(queue.approved.ai,true)
  assert.equal(queue.approved.sourceRevision,2)
  assert.equal(queue.approved.assets[0].sha256,carmenInstagramAsset(assetId).sha256)
  assert.equal(prepareCarmenQueuePreview({post,accountId:'777777',env,now}),null)
  assert.equal(prepareCarmenQueuePreview({post,accountId,env:{},now}),null)
 }
})
test('no arbitrary URLs, locale swaps, legacy fallback, or Carmen file in MyLife',()=>{
 const en=buildCarmenDraft({...info,target:'carmen_aicoach',assetId:'diaries-ep01-en'})
 assert.equal(buildCarmenDraft({...info,target:'carmen_aicoach',assetId:'diaries-ep01-ru'}),null)
 assert.equal(buildCarmenDraft({...info,target:'mylife_aicoach',assetId:'diaries-ep01-en'}),null)
 for(const override of [
  {mediaUrl:en.mediaUrl+'?clone=1'},{mediaUrl:'https://carmen-diaries-media.pages.dev/arbitrary.mp4'},
  {brand:'mylife',socialAccountId:'mylife_aicoach'}, {brand:'holistic_house',socialAccountId:'andy_therapist'},
  {locale:'ru'},{placement:'story'},{channel:'facebook'},
  {sourceUrl:'https://holistichouse.vercel.app/en/private'},
 ])assert.throws(()=>normalizePostFields({...en,...override}),{code:'invalid_post'})
})
test('owner auth and protected legacy separation are explicit; the bridge does not send or enqueue',()=>{
 const actions=readFileSync(new URL('../app/admin/growth-studio/actions.js',import.meta.url),'utf8')
 const bridge=actions.split('export async function createUnifiedReelDraftAction')[1]
 assert.equal(bridge.match(/requireAdminRequest\(\)/g)?.length,2)
 assert.doesNotMatch(bridge,/\.enqueue\(|publishApproved|fetch\(|createUnifiedQueueProvider|advanceQueueItem/)
 assert.match(actions,/if\(pinnedInstagramDestination\(source\.socialAccountId\)\)return \{ok:false,error:'instagram_invalid_approved_post'\}/)
})
