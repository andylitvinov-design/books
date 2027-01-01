import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
const func=(name,next)=>source.slice(source.indexOf('  function '+name+'('),source.indexOf('  function '+next+'(',source.indexOf('  function '+name+'(')))
test('late provider PCM while parked is held without resetting gain or live audio route',()=>{
 const calls=[]
 const r={paused:true,context:{state:'running'},hadAudio:false,pendingAudio:[],player:{setVolume:x=>calls.push(['volume',x])},duplexCapture:{reset:()=>calls.push(['reset'])}}
 const queue=runInNewContext(func('queueLivePart','handleAudio')+'\nqueueLivePart',{
  holdAudioPart:(_r,p)=>{calls.push(['hold',p]);return 'held'},refreshLiveAudioRoute:()=>calls.push(['route'])
 })
 assert.equal(queue(r,'pcm'),'held')
 assert.deepEqual(calls,[['hold','pcm']])
})
test('a late terminal packet cannot restore gain during a background pause',()=>{
 let volume=null
 const r={paused:true,ended:false,modelTurnComplete:true,player:{playing:false,setVolume:v=>volume=v},pendingAudio:[],hadAudio:false}
 const finish=runInNewContext(func('finishAudibleTurn','maybeReconnectOnGoAway')+'\nfinishAudibleTurn',{phaseChange:()=>{},flushSideband:()=>{}})
 finish(r);assert.equal(volume,0)
})
test('an explicit mute change during pause keeps output gain parked until Play succeeds',()=>{
 const start=source.indexOf('  useEffect(()=>{\n    const r=runtime.current\n    r?.duplexCapture?.reset()')
 assert.ok(start>=0)
 const end=source.indexOf('  },[outputMuted])',start)
 assert.ok(end>start)
 const body=source.slice(start+'  useEffect(()=>{\n'.length,end)
 const changes=[]
 const r={paused:true,player:{setVolume:v=>changes.push(['gain',v]),setMuted:v=>changes.push(['mute',v])},duplexCapture:{reset:()=>{}}}
 runInNewContext(body,{runtime:{current:r},outputMuted:false})
 assert.deepEqual(changes,[['gain',0],['mute',false]])
 r.paused=false;runInNewContext(body,{runtime:{current:r},outputMuted:false})
 assert.deepEqual(changes.slice(2),[['gain',1],['mute',false]])
})
test('foreground PCM keeps immediate playback with no extra wait',()=>{
 const calls=[]
 const r={paused:false,context:{state:'running'},hadAudio:false,pendingAudio:[],player:{setVolume:x=>calls.push(['volume',x]),append:p=>{calls.push(['append',p]);return true}},duplexCapture:{reset:()=>calls.push(['reset'])}}
 const queue=runInNewContext(func('queueLivePart','handleAudio')+'\nqueueLivePart',{refreshLiveAudioRoute:()=>calls.push(['route']),holdAudioPart:()=>assert.fail('foreground must not wait')})
 assert.equal(queue(r,'pcm'),'queued')
 assert.equal(r.hadAudio,true)
 assert.deepEqual(calls,[['reset'],['volume',1],['route'],['append','pcm']])
})
test('Play restores gain only after first fresh microphone frame and final capture validation',()=>{
 const resume=source.slice(source.indexOf('  async function resumePausedSession('),source.indexOf('  function sendParkedWelcome('))
 const verified=resume.indexOf('if(!captureReady())throw Error',resume.indexOf('if(!await waitForParkedProviderTurn'))
 assert.ok(verified>resume.indexOf('await bounded(firstFrame,2500)'))
 assert.ok(resume.indexOf('r.paused=false')>verified)
 assert.ok(resume.indexOf('r.player?.setVolume?.(1)')>resume.indexOf('r.paused=false'))
})
