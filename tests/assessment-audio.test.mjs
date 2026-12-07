import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {localVoice,validAudioItem,audioTextHash,recordingFor,assessmentAudioItem} from '../lib/assessments/assessment-audio.mjs'
const item={id:'definition-v1:q1',locale:'ru',text:'Вопрос'}
test('only local voices in exact questionnaire language',()=>{
 const remote={localService:false,lang:'ru-RU'},en={localService:true,lang:'en-US'},ru={localService:true,lang:'ru-RU'}
 assert.equal(localVoice([remote,en,ru],'ru'),ru)
 assert.equal(localVoice([remote,en],'ru'),null)
 assert.equal(localVoice([ru],'es'),null)
})
test('reviewed immutable recording must match exact text and locale',async()=>{
 const hash='a'.repeat(64),fileHash='b'.repeat(64)
 const row={id:item.id,locale:'ru',reviewed:true,textHash:hash,fileHash,src:'/assessment-audio/'+fileHash+'.mp3'}
 assert.equal(await recordingFor([row],item,async()=>hash),row)
 for(const invalid of [{...row,reviewed:false},{...row,locale:'en'},{...row,src:'https://external.test/a.mp3'},{...row,id:'other'}])assert.equal(await recordingFor([invalid],item,async()=>hash),null)
 assert.equal(await recordingFor([row,row],item,async()=>hash),null)
 assert.equal(await recordingFor([row],item,async()=>fileHash),null)
 assert.equal(validAudioItem({...item,text:''}),false)
 assert.equal(validAudioItem({...item,locale:'fr'}),false)
 assert.equal((await audioTextHash('abc')),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
})
test('question adapter uses original definition only',()=>{
 const q={id:'q1',text:'Question'},def={id:'d1',instrumentLocale:'en',questions:[q]}
 assert.deepEqual(assessmentAudioItem(def,q),{id:'d1:q1',locale:'en',text:'Question'})
 assert.equal(assessmentAudioItem(def,{...q,text:'Changed'}),null)
})
test('runtime never requests microphone or a network synthesis API; both runners share the player',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const component=read('components/app/assessment-voice.jsx')
 assert.match(component,/localVoice\(synth.getVoices\(\),lang\)/)
 assert.match(component,/epoch\.current\+\+/)
 assert.match(component,/visibilitychange/)
 assert.match(component,/pagehide/)
 assert.doesNotMatch(component,/getUserMedia|fetch\(|MediaRecorder/)
 assert.match(read('components/app/wellbeing-golden.jsx'),/<AssessmentVoice/)
 assert.match(read('components/app/app-workspace.jsx'),/<AssessmentVoice/)
 assert.match(read('components/app/app-workspace.jsx'),/setVoiceMode\(next\);if\(next==='audio'\)setMode\('guided'\)/)
})

test('question audio is one compact control and starts in the tap without duplicate autoplay',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const component=read('components/app/assessment-voice.jsx')
 const compact=component.slice(component.indexOf('// The assessment has one compact control'))
 assert.match(compact,/if\(!id\)return null/)
 assert.match(compact,/styles\.compact/)
 assert.match(compact,/else startAudio\(\)/)
 assert.doesNotMatch(component,/styles\.panel|styles\.switch|styles\.controls|setSpeed/)
 assert.match(component,/if\(enabled&&id\)\{manualStart\.current=play;void play\(\)\}\s*onModeChange\('audio'\)/)
 assert.match(component,/if\(manualStart\.current===play\)\{manualStart\.current=null;return\}/)
 assert.match(component,/if\(!deviceOnly&&manifest\.some\(/)
 assert.match(component,/synth\.speak\(utterance\)/)
 assert.match(compact,/stop\(\);setStatus\('ready'\);onModeChange\('text'\)/)
 assert.match(component,/if\(variant==='portrait'\)return/)
 assert.match(read('components/app/assessment-voice.module.css'),/\.audioButton\{[^}]*min-height:44px/)
})
