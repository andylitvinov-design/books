import test from 'node:test'
import assert from 'node:assert/strict'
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
