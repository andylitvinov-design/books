import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const raw=readFileSync(new URL('../components/app/client-coach-workspace.jsx',import.meta.url),'utf8')
const a=raw.indexOf(' const viewIsCurrent='),b=raw.indexOf(' async function choosePhoto(',a)
assert.ok(a>=0&&b>a)
const handler=(start,end)=>{
 const line=raw.slice(raw.indexOf(start),raw.indexOf('\n',raw.indexOf(start)))
 const begin=line.indexOf('onChange={')+'onChange={'.length,finish=end==='>'?line.lastIndexOf('>'):line.indexOf(end,begin)
 assert.ok(begin>='onChange={'.length&&finish>begin&&line[finish-1]==='}',line)
 return line.slice(begin,finish-1)
}
const handlers={
 language:handler('<select value={voiceLocale}',' disabled={busy}'),
 voice:handler('<select value={selectedVoice}',' disabled={busy}'),
 method:handler('<input type="checkbox" checked={draft.methods.includes(method)}','/>'),
 skill:handler('<select disabled={busy} value={draft.skillScores[key]??\'\'}','>'),
}
function harness({locale='en',voices={},methods=['GROW','CBT','ACT'],skillScores={}}={}){
 const captured={id:'draft',revision:1,voices,methods,skillScores}
 let state=captured,localeState=locale,groupState='all',dirty=false,preview='old'
 const editorState={current:{draft:captured,dirty:false,voiceLocale:locale,group:'all'}}
 const guard={current:{epoch:2,owner:'owner',editStamp:0}}
 const ctx={owner:'owner',guard,viewEpoch:2,draft:captured,editorState,voiceLocale:locale,voiceOptions:[],voiceLocaleState:locale,
  window:{confirm:()=>false},L:(a,b)=>b,CLIENT_COACH_LOCALES:['ru','en'],
  clientCoachVoiceOptions:l=>l==='en'?[{name:'EN1'},{name:'EN2'}]:[{name:'RU1'},{name:'RU2'}],
  COACH_MODULE_METHODS:['GROW','CBT','ACT','Solution'],COACH_SKILL_KEYS:['skillA','skillB'],
  setDraft:fn=>{state=typeof fn==='function'?fn(state):fn},setDirty:v=>{dirty=v},setPreview:v=>{preview=v},
  setVoiceLocale:v=>{localeState=v},setGroup:v=>{groupState=v}}
 const functions=runInNewContext(raw.slice(a,b)+'\n({language:'+handlers.language+',voice:'+handlers.voice+',method:(method,e)=>('+handlers.method+')(e),skill:(key,e)=>('+handlers.skill+')(e)})',ctx)
 return {functions,guard,editorState,read:()=>({state,localeState,groupState,dirty,preview})}
}
const evt=(value,checked)=>({target:{value,checked}})
const own=(obj)=>JSON.parse(JSON.stringify(obj))
test('two batched skill changes preserve both explicit measurements',()=>{
 const h=harness();h.functions.skill('skillA',evt('3'));h.functions.skill('skillB',evt('7'))
 assert.deepEqual(own(h.read().state.skillScores),{skillA:3,skillB:7})
})
test('two batched method edits cannot reintroduce a removed technique',()=>{
 const h=harness();h.functions.method('CBT',evt('',false));h.functions.method('ACT',evt('',false))
 assert.deepEqual(own(h.read().state.methods),['GROW'])
})
test('last method guard survives a second retained event in the same edit batch',()=>{
 const h=harness({methods:['GROW','CBT']});h.functions.method('GROW',evt('',false));h.functions.method('CBT',evt('',false))
 assert.deepEqual(own(h.read().state.methods),['CBT'])
})
test('a voice event retained across a language switch must not overwrite the old language',()=>{
 const h=harness({voices:{en:'EN1',ru:'RU1'}});h.functions.language(evt('ru'));h.functions.voice(evt('EN2'))
 assert.equal(h.read().localeState,'ru');assert.deepEqual(own(h.read().state.voices),{en:'EN1',ru:'RU1'})
})
test('normal explicit voice selection preserves the other locale, and owner change retires old events',()=>{
 const h=harness({locale:'ru',voices:{en:'EN1',ru:'RU1'}});h.functions.voice(evt('RU2'))
 assert.deepEqual(own(h.read().state.voices),{en:'EN1',ru:'RU2'});assert.equal(h.read().dirty,true)
 h.guard.current.owner='other';h.functions.voice(evt('RU1'));assert.deepEqual(own(h.read().state.voices),{en:'EN1',ru:'RU2'})
})
test('a repeated method selection is idempotent and cannot duplicate a method',()=>{
 const h=harness({methods:['GROW']});h.functions.method('CBT',evt('',true));h.functions.method('CBT',evt('',true))
 assert.deepEqual(own(h.read().state.methods),['GROW','CBT'])
})
test('clearing one score preserves a second score added in the same batch',()=>{
 const h=harness({skillScores:{skillA:5}});h.functions.skill('skillB',evt('8'));h.functions.skill('skillA',evt(''))
 assert.deepEqual(own(h.read().state.skillScores),{skillB:8})
})
test('invalid language, locale voice and skill values do not create a private draft edit',()=>{
 const h=harness({voices:{en:'EN1'}});h.functions.voice(evt('RU1'));h.functions.skill('skillA',evt('11'));h.functions.method('unknown',evt('',true));h.functions.language(evt('es'))
 assert.deepEqual(own(h.read().state.voices),{en:'EN1'})
 assert.deepEqual(own(h.read().state.skillScores),{})
 assert.deepEqual(own(h.read().state.methods),['GROW','CBT','ACT'])
 assert.equal(h.read().localeState,'en');assert.equal(h.read().dirty,false);assert.equal(h.guard.current.editStamp,0)
})
