import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('professional V13 shows introduction before launch and one compact manual-next test screen',()=>{
 const player=read('components/app/personality-v13-lesson-player.jsx'),runner=read('components/app/app-workspace.jsx'),css=read('components/app/discovery-golden-frame.module.css')
 assert.match(player,/continueWelcome=\(\)=>setWelcomed\(true\)/)
 assert.match(player,/stage===2&&pin\?/)
 assert.match(player,/onLaunch\(next.slot,pin,false\)/)
 assert.doesNotMatch(player,/AssessmentVoice|PersonalityV13Reflection|\/self-discovery\/wellbeing/)
 assert.match(runner,/!compactV13&&voiceAllowed&&question/)
 assert.match(runner,/mode==='guided'&&!compactV13/)
 assert.match(runner,/data-discovery-v13-question/)
 assert.match(runner,/key=\{compactV13\?question\?\.id/)
 assert.match(css,/data-discovery-v13-question=true[^\n]*min-height:44px/)
})
