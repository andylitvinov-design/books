import test from 'node:test'
import assert from 'node:assert/strict'
import {startDirectCoachIntroAudio,coachIntroAudioPath} from '../lib/personal-coaching/direct-coach-intro-audio.mjs'
const path=coachIntroAudioPath('merlin','ru')
const flush=()=>new Promise(resolve=>setImmediate(resolve))
function fixture({blocked=false,locale='ru',url=path,archiveOnly=true}={}){
 const events=[],attempts=[],timers=new Map();let seq=0
 class Audio{
  paused=true;ended=false
  play(){let resolve,reject;const p=new Promise((a,b)=>{resolve=a;reject=b});attempts.push({resolve,reject,src:this.src});return p}
  pause(){this.paused=true}
  removeAttribute(){this.src=''}
  load(){this.paused=true;this.ended=false}
 }
 const environment={Audio,setTimeout(fn){timers.set(++seq,fn);return seq},clearTimeout(id){timers.delete(id)}}
 const h=startDirectCoachIntroAudio(url,{environment,archiveOnly,locale,onStart:x=>events.push(x),onEnd:()=>events.push('end'),onError:()=>events.push('error'),onBlocked:()=>events.push('blocked')})
 return {...h,events,attempts,timers}
}
test('original trusted gesture starts exact fixed recording synchronously',()=>{
 const a=fixture();assert.equal(a.attempts.length,1);assert.equal(a.attempts[0].src,path+'&archive=1')
 assert.deepEqual(a.events,[]);a.cancel()
})
test('stale playing event while retry is paused cannot clear the guard timer',async()=>{
 const a=fixture();a.attempts[0].reject(Error('archive unavailable'));await flush()
 assert.equal(a.attempts.length,2);assert.equal(a.audio.paused,true)
 a.audio.onplaying()
 assert.deepEqual(a.events,[]);assert.equal(a.timers.size,1)
 a.audio.paused=false;a.audio.onplaying();assert.deepEqual(a.events,['recording']);assert.equal(a.timers.size,0)
 a.cancel()
})
test('stale ended event before retry has started cannot finish greeting',async()=>{
 const a=fixture();a.attempts[0].reject(Error('retry'));await flush()
 a.audio.onended()
 assert.deepEqual(a.events,[]);assert.equal(a.timers.size,1)
 a.audio.paused=false;a.audio.onplaying();assert.deepEqual(a.events,['recording'])
 a.audio.ended=true;a.audio.onended();assert.deepEqual(a.events,['recording','end'])
})
test('old ended event during new playback does not finish the actual greeting',()=>{
 const a=fixture();a.audio.paused=false;a.audio.onplaying()
 assert.deepEqual(a.events,['recording']);a.audio.ended=false;a.audio.onended();assert.deepEqual(a.events,['recording'])
 a.audio.ended=true;a.audio.onended();assert.deepEqual(a.events,['recording','end'])
})
test('genuine current playback completion stays once only',()=>{
 const a=fixture();a.audio.paused=false;a.audio.onplaying();const ended=a.audio.onended
 a.audio.ended=true;ended();ended();assert.deepEqual(a.events,['recording','end'])
})
test('stale retained callback and cancelled promise cannot operate new attempt',async()=>{
 const a=fixture(),old=a.audio.onplaying;a.attempts[0].reject(Error('retry'));await flush()
 old();assert.deepEqual(a.events,[]);a.cancel();a.attempts[1].reject(Error('late'));await flush();assert.deepEqual(a.events,[]);assert.equal(a.timers.size,0)
})
test('current blocked playback reports blocked and does not start or finish',async()=>{
 const a=fixture(),e=Object.assign(Error('blocked'),{name:'NotAllowedError'})
 a.attempts[0].reject(e);await flush();a.attempts[1].reject(e);await flush()
 assert.deepEqual(a.events,['blocked']);assert.equal(a.timers.size,0)
})
test('supported public coach paths stay local; unsupported module locale remains denied',()=>{
 for(const l of ['en','ru'])for(const c of ['cleopatra','carmen','dion'])assert.match(coachIntroAudioPath(c,l),/^\/api\/coaching\/intro\//)
 assert.equal(coachIntroAudioPath('carmen','es'),null)
 assert.equal(coachIntroAudioPath('https://untrusted.invalid','ru'),null)
})
test('known archived short opening may use only the exact local fallback on a genuine miss',async()=>{
 const local={lang:'ru_RU',localService:true},remote={lang:'ru-RU',localService:false}
 for(const voices of [[remote,local],[remote],[]]){
  const events=[],calls=[]
  class Audio{play(){calls.push(this.src);return Promise.reject(Error('ARCHIVE_MISS'))}pause(){}removeAttribute(){}load(){}}
  class Utterance{constructor(text){this.text=text}}
  const environment={Audio,SpeechSynthesisUtterance:Utterance,setTimeout,clearTimeout,speechSynthesis:{
   getVoices:()=>voices,speak(u){assert.equal(u.voice,local);assert.equal(u.text,'Public synthetic line');u.onstart();u.onend()}
  }}
  startDirectCoachIntroAudio('/api/coaching/intro/ru/merlin?v=8',{environment,archiveOnly:true,locale:'ru',fallbackText:'Public synthetic line',
   onStart:x=>events.push(x),onEnd:()=>events.push('end'),onError:()=>events.push('unavailable')})
  await flush()
  assert.equal(calls.length,2)
  assert.deepEqual(events,voices.includes(local)?['device','end']:['unavailable'])
 }
})
