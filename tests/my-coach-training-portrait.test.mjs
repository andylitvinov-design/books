import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8')
test('synthetic training mirrors actual scheduled output and drains to idle',async()=>{
 const pilot=await read('components/app/my-coach-acquaintance-free-pilot.jsx')
 assert.match(pilot,/onStart:\(\) => setPlaybackPhase\('speaking'\)/)
 assert.match(pilot,/onEnd:\(\) => \{ if \(!player.playing\) \{ setPlaybackPhase\('thinking'\); resolveDrain\?\.\(\) \} \}/)
 assert.match(pilot,/player.stop\(\)\s+setPlaybackPhase\('thinking'\)/)
 assert.match(pilot,/playbackPhase:busy \? playbackPhase : 'idle'/)
 assert.match(pilot,/if \(current\(\)\) \{\s+if \(!completedSuccessfully\) setAllowance\(null\)\s+publish\(false\); active.current = null\s+\}/)
 const transition=pilot.split('const setPlaybackPhase = phase => {')[1].split('const failPlayback')[0]
 let phase='thinking',calls=[]
 const change=new Function('current','controller','publish','readPhase','return function(phase){let playbackPhase=readPhase();'+transition.replace('playbackPhase = phase','playbackPhase = phase; this.phase=phase') )
 const target={phase}
 const step=change(()=>true,{signal:{aborted:false}},b=>calls.push(b),()=>target.phase)
 step.call(target,'speaking');step.call(target,'speaking');step.call(target,'thinking')
 assert.equal(target.phase,'thinking');assert.deepEqual(calls,[true,true])
})
test('shared portrait uses only synthetic playback while training, never private reactions or captions',async()=>{
 const source=await read('components/my-coach-live-dialogue.jsx')
 const expression=source.split('const motionPhase=')[1].split('\n  // The visual director')[0]
 const phase=new Function('trainingEntry','trainingView','paused','voiceState','busy','introComplete','return '+expression)
 assert.equal(phase(true,{busy:true,playbackPhase:'speaking'},true,{phase:'idle'},false,false),'speaking')
 assert.equal(phase(true,{busy:true,playbackPhase:'thinking'},false,{phase:'speaking'},false,true),'thinking')
 assert.equal(phase(true,{busy:false,playbackPhase:'speaking'},false,{phase:'speaking'},false,true),'idle')
 assert.equal(phase(true,null,false,{phase:'speaking'},false,true),'idle')
 assert.equal(phase(false,null,false,{phase:'speaking'},false,true),'speaking')
 assert.match(source,/trainingEntry\?coachReactionIntent\(\{\s*phase:motionPhase,micActive:false/)
 assert.match(source,/const reactionIntent=trainingEntry\?observedReactionIntent:/)
 assert.match(source,/emotionRelease=\{trainingEntry\?null:emotionRelease\}/)
 assert.match(source,/const portraitCaption=trainingEntry\?\(trainingView\?\.turns/)
 assert.match(source,/trainingView=trainingEntry&&\s*trainingPreview\?\.accountId===freshRecovery.owner/)
})
