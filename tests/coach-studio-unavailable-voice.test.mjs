import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const s=readFileSync(new URL('../app/admin/my-coach/coaches/[id]/editor.jsx',import.meta.url),'utf8')
const a=s.indexOf('function studioVoiceChoiceView('),b=s.indexOf('function VoiceChoice(',a)
const view=(name,options)=>runInNewContext(s.slice(a,b)+'\nstudioVoiceChoiceView(name,options)',{name,options})
test('unavailable saved voice stays a submitted non-admitted choice, even with empty catalog',()=>{
 for(const options of [[],[{name:'Callirrhoe'}]]){
  const state=view('Zephyr',options)
  assert.equal(state.unavailable,true);assert.equal(state.disabled,false);assert.equal(state.selected,undefined)
 }
 assert.match(s,/<select name=\{'candidate\.'\+locale\} value=\{name\} disabled=\{disabled\}/)
 assert.match(s,/unavailable && <option value=\{name\}>/)
})
test('available voices keep preview and intentionally cleared empty field may be disabled',()=>{
 const chosen=view('Zephyr',[{name:'Zephyr'}]);assert.equal(chosen.unavailable,false);assert.equal(chosen.selected.name,'Zephyr')
 assert.equal(view('',[]).disabled,true)
 assert.equal(view('',[{name:'Zephyr'}]).disabled,false)
 assert.match(s,/\{selected && <>/)
})
test('unavailable selection is explicit and server INVALID_VOICE is understandable',()=>{
 assert.match(s,/INVALID_VOICE: 'Сохранённый голос сейчас недоступен/)
 assert.match(s,/unavailable \? 'Очистить выбор'/)
 assert.match(s,/unavailable && <p role="status">/)
})
