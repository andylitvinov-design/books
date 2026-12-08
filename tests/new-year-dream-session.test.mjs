import test from 'node:test'
import assert from 'node:assert/strict'
import {newYearDreamScenario,newYearDreamInstruction,NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_RELEASE,NEW_YEAR_DREAM_TIME} from '../lib/coaching/new-year-dream-session.mjs'
test('New Year Dream is a separate immutable localized 12-minute release',()=>{
 for(const lang of ['ru','en','es']){
  const s=newYearDreamScenario(lang)
  assert.equal(s.id,NEW_YEAR_DREAM_ID);assert.equal(s.release,NEW_YEAR_DREAM_RELEASE)
  assert.equal(s.stages[0].start,0);assert.equal(s.stages.at(-1).end,720)
  assert.ok(s.stages.every((r,i)=>r.end>r.start&&(i===0||r.start===s.stages[i-1].end)))
  assert.equal(new Set(s.fields.map(f=>f.id)).size,s.fields.length)
  assert.ok(s.fields.every(f=>s.stages.some(r=>r.id===f.stage)))
  assert.equal(s.fields.find(f=>f.id==='practice_consent').type,'consent')
  assert.ok(Object.isFrozen(s.stages[0]))
  assert.match(newYearDreamInstruction(lang),/authorized private provider/)
  assert.match(newYearDreamInstruction(lang),/Never import other Express answers/)
 }
 assert.deepEqual(NEW_YEAR_DREAM_TIME,{minimum:600,target:720,closureBy:780,maximum:900})
 assert.equal(newYearDreamScenario('xx'),null)
})

import {createNewYearDreamMusic,NEW_YEAR_DREAM_MUSIC as MUSIC} from '../lib/coaching/new-year-dream-music.mjs'
import {newYearDreamMusicMode} from '../lib/coaching/new-year-dream-session.mjs'
const RELEASE=NEW_YEAR_DREAM_RELEASE
function fakeContext(){
 const sources=[],gains=[];
 const context={state:"running",currentTime:10,destination:{},decodeAudioData:async()=>({duration:96}),
 createGain(){const g={gain:{value:0,events:[],cancelScheduledValues(){},setValueAtTime(v){this.value=v},linearRampToValueAtTime(v,t){this.value=v;this.events.push([v,t])}},connect(){},disconnect(){this.disconnected=true}};gains.push(g);return g},
 createBufferSource(){const s={start(){this.started=true},stop(t){this.stops=(this.stops||[]).concat(t)},connect(g){this.connectedTo=g},disconnect(){this.disconnected=true}};sources.push(s);return s}};
 return {context,sources,gains};
}
function check(ok,message){if(!ok)throw Error(message)}
async function checkMusic(){
 const {context,sources,gains}=fakeContext();let calls=0;
 const createAbortController=()=>({signal:{},abort(){}});
 const response=()=>({ok:true,arrayBuffer:async()=>({byteLength:44+96*24000*2})});
 const fetcher=async path=>{check(path===MUSIC.asset,"wrong asset");calls++;return response()};
 const a=createNewYearDreamMusic({context,sessionId:"attempt-1",release:RELEASE,fetcher,createAbortController});
 const scope={sessionId:"attempt-1",release:RELEASE,authorizedPrivate:true,active:true,practiceConsent:true,safe:true};
 check(await a.prepare(),"prepare failed");check(calls===1&&sources.length===0,"preload played");
 a.setActivity("coach");a.updateStage({...scope,stageId:"clarify"});check(sources.length===0,"intro played");
 a.updateStage({...scope,stageId:"ground",practiceConsent:false});check(sources.length===0,"unconsented start");
 a.updateStage({...scope,stageId:"ground"});check(sources.length===0,"music played before guidance");
 a.setActivity("coach");check(sources.length===1&&sources[0].started,"ground did not start");
 check(gains[0].gain.value===MUSIC.coachGain,"wrong speech gain");
 a.setActivity("quiet");check(gains[0].gain.value===MUSIC.quietGain,"quiet gain");
 a.setActivity("client");check(gains[0].gain.value===0,"client not quiet");
 a.setActivity("coach");a.updateStage({...scope,stageId:"archetype"});check(sources.length===1,"duplicate track");
 a.setEnabled(false);check(sources[0].stops.includes(0),"manual mute did not cut");
 a.updateStage({...scope,stageId:"resource"});check(sources.length===1,"manual disable overridden");
 a.setEnabled(true);check(sources.length===2,"enable did not resume");
 a.updateStage({...scope,stageId:"close"});check(gains[1].gain.value===0&&sources[1].stops[0]>context.currentTime,"no fade");
 a.setActivity("coach");check(!sources[1].stops.includes(0),"closure speech cut fade");
 a.setActivity("client");check(sources[1].stops.includes(0),"client answer did not cut tail");
 a.updateStage({...scope,stageId:"future"});check(sources.length===2,"terminal return revived");
 a.dispose();check(calls===1,"repeated download");
 const b=fakeContext();let resolve;
 const c=createNewYearDreamMusic({context:b.context,sessionId:"attempt-1",release:RELEASE,fetcher:()=>new Promise(r=>{resolve=r}),createAbortController});
 c.updateStage({...scope,stageId:"ground"});c.setActivity("coach");await Promise.resolve();
 c.pause();resolve(response());await Promise.resolve();await Promise.resolve();await Promise.resolve();
 c.updateStage({...scope,stageId:"ground"});c.setActivity("coach");
 check(b.sources.length===0,"late decode revived paused session");c.dispose();
 const d=fakeContext();const e=createNewYearDreamMusic({context:d.context,sessionId:"attempt-1",release:RELEASE,fetcher:async()=>({ok:false}),createAbortController});
 e.updateStage({...scope,stageId:"ground"});e.setActivity("coach");check(await e.prepare()===false&&d.sources.length===0,"asset failure not silent");e.dispose();
 const f=fakeContext();const g=createNewYearDreamMusic({context:f.context,sessionId:"attempt-1",release:RELEASE,fetcher:async()=>response(),createAbortController});
 await g.prepare();g.updateStage({...scope,stageId:"ground"});g.setActivity("coach");
 g.updateStage({...scope,stageId:"ground",safe:false});check(f.sources[0].stops.includes(0),"safety did not stop");
 g.updateStage({...scope,stageId:"ground"});g.setActivity("coach");check(f.sources.length===1,"unsafe practice restarted");g.dispose();
}
test('New Year local music: explicit practice consent, guidance only, ducking, manual override, fade, late decode and failure isolation',checkMusic)
test('music is scoped to authored stages for every locale',()=>{
 for(const locale of ['ru','en','es']){
  const s=newYearDreamScenario(locale)
  for(const stage of s.stages)assert.equal(stage.music,newYearDreamMusicMode(stage.id))
  assert.equal(s.stages.find(x=>x.id==='ground').music,'ambient')
  assert.equal(s.stages.find(x=>x.id==='close').music,'fade-out')
 }
 assert.equal(createNewYearDreamMusic({context:fakeContext().context,sessionId:'other',release:'old'}),null)
})
