import test from 'node:test'
import assert from 'node:assert/strict'
import {createAntiStressObservedTranscript,finalizedObservedInputBoundary} from '../lib/coaching/anti-stress-observed-transcript.mjs'
import {nativeLiveReplyGrace} from '../lib/coaching/native-live-reply-grace.mjs'
const context={now:8000,reason:'recover',socketOpen:true,ordinary:true,finalCaption:'A full sentence.',turnActive:true}
test('a confirmed ordinary input on an open socket gets one bounded chance for late output',()=>{
 assert.deepEqual(nativeLiveReplyGrace(null,context),{hold:true,since:8000})
 assert.deepEqual(nativeLiveReplyGrace(8000,{...context,now:10999}),{hold:true,since:8000})
 assert.deepEqual(nativeLiveReplyGrace(8000,{...context,now:11000}),{hold:false,since:8000})
})
test('no grace for socket failure, guidance, silence, rejected input or no active turn',()=>{
 for(const override of [{socketOpen:false},{ordinary:false},{reason:'quiet'},{reason:'discard'},{finalCaption:null},{finalCaption:'  '},{turnActive:false}]){
  assert.deepEqual(nativeLiveReplyGrace(8000,{...context,...override}),{hold:false,since:null})
 }
})

test('settled markerless short replies can wait but are not explicit confirmation',()=>{
 const transcript=createAntiStressObservedTranscript()
 transcript.observe({inputTranscription:{text:'Ну давай'}},1)
 assert.equal(transcript.explicitFinalInput(),null)
 assert.equal(nativeLiveReplyGrace(null,{...context,finalCaption:null,settledInput:transcript.canWaitForOrdinaryReply?.()}).hold,true)
 assert.deepEqual(transcript.observe(finalizedObservedInputBoundary(),2),[])
})
test('unfinished, interim, interrupted or rejected input cannot prolong the wait',()=>{
 for(const update of [{interimInputTranscription:{text:'Ну'}},{inputTranscription:{text:'Ну',finished:false}},{interrupted:true},{inputRejected:true}]){
  const transcript=createAntiStressObservedTranscript()
  transcript.observe({inputTranscription:{text:'Ну давай'}},1)
  transcript.observe(update,2)
  assert.equal(nativeLiveReplyGrace(null,{...context,finalCaption:null,settledInput:transcript.canWaitForOrdinaryReply?.()}).hold,false)
 }
})
