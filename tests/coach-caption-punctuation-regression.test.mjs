import test from 'node:test'
import assert from 'node:assert/strict'
import {appendObservedCaption,assembleObservedInputCaption} from '../lib/coaching/gemini-caption-assembly.mjs'
import {createAntiStressObservedTranscript} from '../lib/coaching/anti-stress-observed-transcript.mjs'

test('cumulative punctuation revisions preserve exact original language words without duplication',()=>{
 for(const [before,after] of [
  ['Я очень устал.','Я очень устал, хочу отдохнуть.'],
  ['Я чувствую тревогу,','Я чувствую тревогу. Хочу спокойствия.'],
  ['I feel tired.','I feel tired, and I need rest.'],
  ['Necesito descansar.','Necesito descansar, no trabajar.'],
  ['Нет.','Нет, сейчас не хочу.'],
  ['Мне тяжело…','Мне тяжело.'],
  ['Я хочу покоя','Я хочу покоя.']
 ])assert.equal(appendObservedCaption(before,after),after)
})

test('a lexical prefix is not a cumulative transcript',()=>{
 for(const [before,after] of [['да','давайте продолжим'],['no','nothing changed'],['нет','нетерпение'],['sí','sílaba']])
  assert.equal(appendObservedCaption(before,after),before+' '+after)
})

test('timed to untimed cumulative revisions retain the whole literal answer, not a false rejection',()=>{
 const evidence={}
 let text=assembleObservedInputCaption(evidence,'',{input:'Я не хочу.',inputStart:0,inputEnd:2})
 text=assembleObservedInputCaption(evidence,text,{input:'Я не хочу, мне нужна пауза.'})
 assert.equal(text,'Я не хочу, мне нужна пауза.')
 assert.notEqual(evidence.captionRejected,true)
 const reducer=createAntiStressObservedTranscript()
 reducer.observe({inputTranscription:{text:'Я не хочу.',finished:true,startOffset:'0s',endOffset:'2s'}},1)
 const rows=reducer.observe({inputTranscription:{text:'Я не хочу, мне нужна пауза.',finished:true},turnComplete:true},2)
 assert.equal(rows[0].text,'Я не хочу, мне нужна пауза.')
 assert.notEqual(rows[0].rejected,true)
})

test('untimed to timed revision accepts punctuation, not contradictions or lexical prefixes',()=>{
 const evidence={}
 let text=assembleObservedInputCaption(evidence,'',{input:'I need rest.'})
 text=assembleObservedInputCaption(evidence,text,{input:'I need rest, not advice.',inputStart:0,inputEnd:3})
 assert.equal(text,'I need rest, not advice.')
 assert.notEqual(evidence.captionRejected,true)
 for(const [first,second] of [['Да','Нет'],['да','давайте'],['no','nothing'],['семь','четыре']]){
  const e={}
  const old=assembleObservedInputCaption(e,'',{input:first,inputStart:0,inputEnd:1})
  assert.equal(assembleObservedInputCaption(e,old,{input:second}),first)
  assert.equal(e.captionRejected,true)
 }
})

test('timed repetitions and contradictory overlap remain distinct; provisional text is not evidence',()=>{
 const c=createAntiStressObservedTranscript()
 const f=(text,startOffset,endOffset)=>({inputTranscription:{text,startOffset,endOffset,finished:true}})
 c.observe(f('да','0s','1s'),1)
 assert.equal(c.observe({...f('да','1s','2s'),turnComplete:true},2)[0].text,'да да')
 c.observe(f('да','0s','2s'),1)
 assert.equal(c.observe({...f('нет','1s','3s'),turnComplete:true},2)[0].rejected,true)
 c.observe({interimInputTranscription:{text:'да'}},1)
 assert.equal(c.observe({turnComplete:true},2)[0].rejected,true)
})
