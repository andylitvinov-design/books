import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {BALANCED_REACTION_ASSETS} from '../lib/coaching/coach-balanced-reaction-assets.mjs'
import {withBalancedReactions} from '../lib/coaching/coach-balanced-reactions.mjs'
import {releasedReactionMedia} from '../lib/coaching/coach-reaction-v4-registry.mjs'
import {qualityScreenedReactionMedia} from '../lib/coaching/coach-reaction-quality.mjs'
import {REACTION_V4_RELEASED} from '../lib/coaching/coach-reaction-v4-release.mjs'
import {planEmotionVideo} from '../lib/coaching/coach-emotion-video-planner.mjs'
const sha=p=>createHash('sha256').update(readFileSync(new URL('../public'+p,import.meta.url))).digest('hex')
test('six unique first-party assets are exact immutable bytes and ten seconds',()=>{
 assert.equal(BALANCED_REACTION_ASSETS.length,6)
 for(const a of BALANCED_REACTION_ASSETS){
  assert.equal(sha(a.src),a.sha256);assert.equal(a.frames,240);assert.equal(a.duration,10)
  assert.match(a.src,/balanced-v1\/[a-z-]+-[a-f0-9]{8}-v1\.mp4$/)
 }
})
test('only exact intended camera and emotion is selectable; old blocks not replaced',()=>{
 for(const [coach,group,kind,id] of [['mira','primary','thinking','mira-thinking'],['sofia','primary','empathy','sofia-empathy'],['max','primary','encouragement','max-encouragement'],['merlin','alternate','understanding','merlin-understanding'],['merlin','alternate','encouragement','merlin-encouragement'],['sofia','primary','interest','SOF-01'],['max','primary','empathy','MAX-02']]){
  const old=qualityScreenedReactionMedia(releasedReactionMedia(coach,REACTION_V4_RELEASED,group),{restoreApprovedOriginals:true})
  const media=withBalancedReactions(old)
  for(const b of old.blocks)assert.ok(media.blocks.includes(b))
  const req={assets:media.emotionAssets,characterId:coach,cameraGroup:group,currentAnchorId:media.anchorHash,intent:{kind},sessionActive:true}
  assert.equal(planEmotionVideo(req)?.videoId,id,coach+kind)
  assert.equal(planEmotionVideo({...req,intent:{kind:'hold'}}),null)
  assert.equal(planEmotionVideo({...req,cameraGroup:group==='primary'?'alternate':'primary'}),null)
  assert.equal(planEmotionVideo({...req,currentAnchorId:'wrong'}),null)
 }
})
test('the reserved candidates and unrelated media are not activated',()=>{
 for(const [coach,group] of [['harry','primary'],['genie','primary'],['alex','primary'],['merlin','primary']]){
  const old=qualityScreenedReactionMedia(releasedReactionMedia(coach,REACTION_V4_RELEASED,group),{restoreApprovedOriginals:true})
  assert.equal(withBalancedReactions(old),old)
 }
})
