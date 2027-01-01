import test from 'node:test';
import assert from 'node:assert/strict';
import {planEmotionVideo} from '../lib/coaching/coach-emotion-video-planner.mjs';
import {chooseCoachReaction} from '../lib/coaching/coach-reaction-director.mjs';
const asset=(id,emotionIds)=>({videoId:id,runtimeCharacterId:'mira',cameraGroup:'primary',runtimeApproved:true,qualityStatus:'approved',anchorEvidence:'verified',playbackSha256:'a'.repeat(64),emotionIds,startAnchorId:'a0',endAnchorId:'a0',permanentPlaybackUrl:'https://holistichouse.vercel.app/'+id+'.mp4',intensity:2});
const assets=[asset('positive',['E06']),asset('neutral',['E00']),asset('empathy',['E05']),asset('mixed',['E05','E07'])];
const args={assets,characterId:'mira',cameraGroup:'primary',currentAnchorId:'a0',mode:'coach',sessionActive:true};
test('explicit empathy scene overrides positive kind and chooses verified exact empathy, not neutral or cheering',()=>{
 const plan=planEmotionVideo({...args,intent:{kind:'encouragement',scene:'empathy'}});
 assert.equal(plan?.videoId,'empathy');assert.equal(plan?.emotionId,'E05');
});
test('mixed positive empathy footage remains excluded, neutral only when exact empathy unavailable',()=>{
 const plan=planEmotionVideo({...args,assets:assets.filter(a=>a.videoId!=='empathy'),intent:{kind:'encouragement',scene:'empathy'}});
 assert.equal(plan?.videoId,'neutral');assert.equal(plan?.emotionId,'E00');
});
test('safety reason forbids both planner and legacy profile selection even with non-hold kind',()=>{
 assert.equal(planEmotionVideo({...args,intent:{kind:'encouragement',reason:'safety'}}),null);
 assert.equal(chooseCoachReaction('mira',{kind:'presence',reason:'safety'},['MIR-01','MIR-02']),null)
});

import {createReactionPlayback} from '../lib/coaching/coach-reaction-playback.mjs';
class Video{
 constructor(){this.l={};this.attrs={};this.paused=true;this.readyState=0;this.currentTime=0;this.currentSrc=''}
 addEventListener(k,v){(this.l[k]??=[]).push(v)} removeEventListener(k,v){this.l[k]=(this.l[k]||[]).filter(x=>x!==v)}
 getAttribute(k){return this.attrs[k]??null} setAttribute(k,v){this.attrs[k]=v} removeAttribute(k){delete this.attrs[k]}
 load(){} pause(){this.paused=true} play(){this.paused=false;return Promise.resolve()}
}
test('new empathy/safety hint cancels queued positive one-shot in the actual two-buffer controller',()=>{
 const anchor='a'.repeat(64);
 const blocks=['positive','neutral','empathy'].map((id,i)=>({id,src:'/images/holistic-house/my-coach-motion/'+id+'.mp4',sha256:String(i+1).repeat(64),anchorHash:anchor,width:1080,height:1440,duration:5}));
 const emotionAssets=blocks.map((b,i)=>({...asset(b.id,[['E06','E00','E05'][i]]),playbackSha256:b.sha256,startAnchorId:anchor,endAnchorId:anchor,permanentPlaybackUrl:'https://holistichouse.vercel.app'+b.src}));
 const videos=[new Video(),new Video()],player=createReactionPlayback({media:{coach:'mira',group:'primary',anchorHash:anchor,width:1080,height:1440,blocks,emotionAssets},videos});
 try{
  player.update({kind:'encouragement',scene:'encourage',speaker:'coach',turnKey:1},true);
  assert.equal(player.snapshot().queued,'encouragement');assert.equal(player.snapshot().wanted,'positive');
  player.update({kind:'speaking',scene:'empathy',speaker:'coach',turnKey:1},true);
  assert.equal(player.snapshot().queued,null);assert.equal(player.snapshot().wanted,'empathy');
  player.update({kind:'presence',reason:'safety',speaker:'none',turnKey:1},true);
  assert.equal(player.snapshot().queued,null);assert.equal(player.snapshot().wanted,null)
 }finally{player.dispose()}
});
