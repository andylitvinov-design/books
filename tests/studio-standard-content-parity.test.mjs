import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as registration from '../lib/coaching/studio-protocol-registration.mjs'
const row={id:'module_synthetic_v1',title:{ru:'Synthetic'}}
const exact={sessionId:row.id,templateVersion:'v1',fields:[{id:'one',question:{ru:'Q',en:'Q',es:'Q'}}]}
const head={session_id:row.id,release_id:'',version:'v1',payload:exact}
const expected=()=>exact
test('equal version labels cannot hide a changed protocol payload',()=>{
 const different={...head,payload:{...exact,fields:[{id:'one',question:{ru:'Changed',en:'Q',es:'Q'}}]}}
 assert.deepEqual(registration.compareStandardProtocolVersions([row],[{id:row.id,version:'v1'}],()=> 'v1').matching,[row])
 assert.deepEqual(registration.compareStandardProtocolContents([row],[different],expected),{matching:[],different:[row],unknown:[]})
 assert.deepEqual(registration.compareStandardProtocolContents([row],[{...head,payload:{fields:exact.fields,templateVersion:'v1',sessionId:row.id}}],expected),{matching:[row.id],different:[],unknown:[]})
})
test('missing, ambiguous, foreign and malformed payloads do not prove readiness',()=>{
 for(const heads of [[],[head,head],[{...head,release_id:'other'}],[{...head,payload:null}],[{...head,payload:[]}]]){
  assert.deepEqual(registration.compareStandardProtocolContents([row],heads,expected),{matching:[],different:[],unknown:[row]})
 }
 assert.deepEqual(registration.compareStandardProtocolContents([row],[{...head,version:'old'}],expected).different,[row])
 assert.deepEqual(registration.compareStandardProtocolContents([row],[head],()=>{throw Error('unavailable')}).unknown,[row])
})
test('admin compares exact source-owned standard payloads server-side and strips them from the editor',()=>{
 const page=readFileSync(new URL('../app/admin/my-coach/scenarios/page.jsx',import.meta.url),'utf8')
 assert.match(page,/head.session_id=any\(\$1::text\[\]\) and head.release_id=''/)
 assert.match(page,/technicalHeads\?\.map\(\(\{payload,\.\.\.head\}\)=>head\)/)
 assert.match(page,/compareStandardProtocolContents\(rows,technicalHeads,standardScenarioCandidateTemplate\)/)
 assert.match(page,/heads=\{heads\}/)
 assert.doesNotMatch(page,/heads=\{technicalHeads\}/)
})
