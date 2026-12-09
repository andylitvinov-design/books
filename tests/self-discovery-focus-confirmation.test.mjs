import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createAnswerConfirmation} from '../lib/app/answer-confirmation.mjs'
const flush=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve()}
test('answer confirmation is silent until committed, once per answer, reuses unlocked audio',async()=>{
 let starts=0,stops=0,resumes=0
 const param={setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}}
 class Audio{state='suspended';currentTime=0;destination={};resume(){resumes++;this.state='running';return Promise.resolve()}createOscillator(){return{frequency:param,connect(){},disconnect(){},start(){starts++},stop(){stops++}}}createGain(){return{gain:param,connect(){},disconnect(){}}}}
 const prepare=createAnswerConfirmation(()=>Audio),confirm=prepare()
 assert.equal(starts,0);assert.equal(resumes,1)
 confirm();confirm();await flush();assert.equal(starts,1);assert.equal(stops,1)
 prepare()();await flush();assert.equal(starts,2);assert.equal(resumes,1)
})
test('unsupported and rejected audio never block an answer',async()=>{
 assert.doesNotThrow(()=>createAnswerConfirmation(()=>null)()())
 assert.doesNotThrow(()=>createAnswerConfirmation(()=>{throw Error('unavailable')})()())
 class Audio{state='suspended';resume(){return Promise.reject(Error('blocked'))}}
 assert.doesNotThrow(()=>createAnswerConfirmation(()=>Audio)()());await flush()
})
test('existing runner confirms only a successful save, keeps safety, selection and navigation',()=>{
 const source=readFileSync(new URL('../components/app/app-workspace.jsx',import.meta.url),'utf8')
 assert.ok(source.includes('const confirm = autoAdvance ? prepareAnswerConfirmation() : null'))
 assert.ok(source.includes('if (saved && !saved.safetySignal) confirm?.()'))
 assert.ok(source.includes('pendingChoice?.questionId===question.id?pendingChoice.value:run.answers[question.id]'))
 assert.ok(source.includes('mode === \'guided\' && manualGuidedNext'))
 const css=readFileSync(new URL('../components/app/discovery-golden-frame.module.css',import.meta.url),'utf8')
 assert.ok(css.includes('min-height:54px!important'))
 assert.ok(css.includes('var(--hh-light-canvas,#fbf5e9)'))
})
