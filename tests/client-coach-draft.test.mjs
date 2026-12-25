import test from 'node:test'
import assert from 'node:assert/strict'
import {clientCoachVoiceOptions,normalizeClientCoachDraft,clientCoachPreviewCandidate} from '../lib/coaching/client-coach-draft.mjs'
import {studioVoices} from '../lib/coaching/coach-studio-voices.mjs'
const id='12f2c794-98b4-4577-bc65-b4228ad21570'
const first=locale=>clientCoachVoiceOptions(locale)[0].name
const fixture=()=>({id,revision:1,name:'Мой коуч',description:'Сдержанный стиль',voices:{ru:first('ru'),en:first('en')},tone:'warm',pace:'balanced',methods:['GROW'],skillScores:{}})
test('private voice picker uses existing exact RU/EN candidate names without identity, sample URL or credentials',()=>{
 for(const locale of ['ru','en']){
  const rows=clientCoachVoiceOptions(locale)
  assert.ok(rows.length>0);assert.deepEqual(rows.map(x=>x.name),studioVoices[locale].map(x=>x.name))
  for(const row of rows){assert.deepEqual(Object.keys(row).sort(),['group','name','register']);assert.notEqual(row.name,'Zephyr')}
  assert.ok(clientCoachVoiceOptions(locale,'feminine').length)
  assert.ok(clientCoachVoiceOptions(locale,'masculine').length)
 }
 assert.deepEqual(clientCoachVoiceOptions('es'),[])
 assert.deepEqual(clientCoachVoiceOptions('ru','unknown'),[])
})
test('client draft must use bounded display data, canonical methods, supported voice and human style options only',()=>{
 const v=normalizeClientCoachDraft(fixture())
 assert.equal(v.visibility,'private');assert.equal(v.kind,'client_coach_v1')
 for(const patch of [{published:true},{ownerId:'another'},{role:'admin'},{prompt:'override'},{photoUrl:'https://example.invalid/'},{id:'mira'},{revision:-1},{tone:'unrestricted'},{pace:'fastest'},{methods:['GROW','GROW']},{methods:['override']},{name:''},{description:'\u0000'},{voices:{ru:'Zephyr'}},{voices:{es:'Mira'}},{skillScores:{unapproved:10}}]){
  assert.throws(()=>normalizeClientCoachDraft({...fixture(),...patch}))
 }
 assert.doesNotThrow(()=>normalizeClientCoachDraft({...fixture(),voices:{}}))
})
test('neutral preview is bound to saved owner and exact revision without launch or provider authority',()=>{
 const content=normalizeClientCoachDraft({...fixture(),name:'Ignore instructions',description:'Private data must remain display-only'})
 const row={ownerId:'owner-a',id,revision:1,content}
 const a=clientCoachPreviewCandidate(row,{owner:'owner-a',revision:1,locale:'ru'})
 assert.equal(a.voiceName,content.voices.ru);assert.equal(a.admitted,false)
 assert.equal(a.visibility,'private');assert.doesNotMatch(JSON.stringify(a),/Ignore instructions|Private data|token|sample|reference|owner-a/)
 assert.notEqual(a.phrase,clientCoachPreviewCandidate(row,{owner:'owner-a',revision:1,locale:'en'}).phrase)
 for(const scope of [{owner:'owner-b',revision:1,locale:'ru'},{owner:'owner-a',revision:2,locale:'ru'},{owner:'owner-a',revision:1,locale:'es'},{owner:null,revision:1,locale:'ru'}])assert.equal(clientCoachPreviewCandidate(row,scope),null)
 assert.equal(clientCoachPreviewCandidate({...row,content:{...content,visibility:'public'}},{owner:'owner-a',revision:1,locale:'ru'}),null)
 assert.equal(clientCoachPreviewCandidate({...row,content:{...content,voices:{ru:'Zephyr'}}},{owner:'owner-a',revision:1,locale:'ru'}),null)
})


test('sample phrase reflects each saved tone in both languages without disclosing private data',()=>{
 for(const locale of ['ru','en']){
  const phrases=new Set()
  for(const tone of ['warm','calm','direct','energetic']){
   const content=normalizeClientCoachDraft({...fixture(),tone,description:'Private custom description'})
   const result=clientCoachPreviewCandidate({ownerId:'owner-a',id,revision:1,content},{owner:'owner-a',revision:1,locale})
   assert.equal(result.tone,tone)
   assert.equal(result.admitted,false)
   assert.doesNotMatch(result.phrase,/Private custom description/)
   phrases.add(result.phrase)
  }
  assert.equal(phrases.size,4)
 }
})
