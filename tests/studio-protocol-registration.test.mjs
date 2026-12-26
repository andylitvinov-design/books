import test from 'node:test'
import assert from 'node:assert/strict'
import {summarizeStandardProtocolRegistration as summarize} from '../lib/coaching/studio-protocol-registration.mjs'
const rows=['a','b','c'].map(id=>({id,title:{ru:id}}))
const head=(session_id,release_id,version)=>({session_id,release_id,version})
test('an unavailable registry is not reported as missing',()=>{
 assert.deepEqual(summarize(rows,null),{available:false,registered:[],missing:[],ambiguous:[]})
})
test('the base head is scoped to currently listed scenarios and not inferred from pilots',()=>{
 const result=summarize(rows,[head('a','','v1'),head('b','pilot','v2'),head('other','','other')])
 assert.deepEqual(result.registered,[{id:'a',version:'v1'}])
 assert.deepEqual(result.missing,[rows[1],rows[2]])
 assert.deepEqual(result.ambiguous,[])
})
test('ambiguous or incomplete base heads never count as registered',()=>{
 const result=summarize(rows,[head('a','','v1'),head('a','','v2'),head('b','','  '),head('c','','v3')])
 assert.deepEqual(result.registered,[{id:'c',version:'v3'}])
 assert.deepEqual(result.missing,[])
 assert.deepEqual(result.ambiguous,[rows[0],rows[1]])
})
