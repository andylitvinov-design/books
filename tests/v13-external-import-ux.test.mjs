import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {EXTERNAL_IMPORT_COPY} from '../lib/app/v13-external-import-copy.mjs'

test('external-only questionnaire entry is localized and optional',()=>{
 assert.deepEqual(Object.keys(EXTERNAL_IMPORT_COPY).sort(),['en','es','ru'])
 for(const copy of Object.values(EXTERNAL_IMPORT_COPY))for(const key of ['intro','enter','next','cancel','source'])assert.ok(copy[key].trim(),key)
})

test('external import controls are only rendered after an explicit entry action',()=>{
 for(const file of ['v13-external-result','v13-who-result']){
  const source=readFileSync(new URL('../components/app/'+file+'.jsx',import.meta.url),'utf8')
  assert.match(source,/\[editing,setEditing\]=useState\(false\)/)
  assert.match(source,/\{!editing&&<button[^>]+onClick=\{\(\)=>setEditing\(true\)\}/)
  const form=source.indexOf('{editing&&<>')
  assert.ok(form>0,file)
  for(const marker of ['type="number"','type="checkbox"','onClick={()=>void save()}']){
   assert.ok(source.indexOf(marker)>form,marker)
   assert.equal(source.split(marker).length,2,marker)
  }
  assert.match(source,/if\(!owner\|\|[^\n]+\|\|!consent\|\|attempt\.current\?\.busy\)return/)
  assert.match(source,/a\.saver\.save\(a\.draft\)/)
  assert.match(source,/setEditing\(false\)/)
 }
 const external=readFileSync(new URL('../components/app/v13-external-result.jsx',import.meta.url),'utf8')
 assert.match(external,/\{onSkip&&!editing&&<button className=\{styles\.primary\} type="button" onClick=\{onSkip\}>\{entry\.next\}/)
})
