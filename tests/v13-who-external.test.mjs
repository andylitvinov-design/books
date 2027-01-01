import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {whoDraft,readWhoEntry,latestWhoEntry,whoFormUrl,whoScoreInterpretation} from '../lib/app/v13-who-external.mjs'
const id='11111111-1111-4111-8111-111111111111',date='2026-12-07T12:00:00.000Z'
test('WHO-5 external score range and canonical separation',()=>{
 for(let n=0;n<=25;n++){const d=whoDraft(String(n),'ru',id,date,'UTC');assert.equal(readWhoEntry({...d,revision:1}).score,n*4);assert.equal(readWhoEntry(d),null)}
 for(const raw of ['','-1','26','1.5','NaN'])assert.throws(()=>whoDraft(raw,'en',id,date,'UTC'))
 const d=whoDraft('12','es',id,date,'UTC');assert.equal(readWhoEntry({...d,revision:1,tags:['sd-v13-run-link-v1']}),null);assert.equal(latestWhoEntry([{...d,revision:1}]).score,48)
 assert.match(whoFormUrl('es'),/\/es\/publications/);assert.match(whoFormUrl('ru'),/\/ru\/publications/)
})

test('WHO-5 interprets every attainable WHO score and never invents severity bands',()=>{
 for(const locale of ['ru','en','es']){
  for(let raw=0;raw<=25;raw++){
   const score=raw*4,r=whoScoreInterpretation(score,locale)
   assert.deepEqual(r.rows.map(({min,max})=>[min,max]),[[0,48],[52,100]])
   assert.equal(r.rows.filter(b=>b.selected).length,1)
   assert.equal(r.current.min,raw<13?0:52)
   assert.ok(r.rows.every(b=>b.meaning.length>40))
   assert.notEqual(r.rows[0].meaning,r.rows[1].meaning)
  }
 }
 for(const invalid of [null,undefined,'48',-4,49,50,51,101,NaN])assert.equal(whoScoreInterpretation(invalid,'ru'),null)
})

test('the entry screen tells users not to re-enter the converted WHO score',()=>{
 const ui=readFileSync(new URL('../components/app/v13-who-result.jsx',import.meta.url),'utf8')
 assert.match(ui,/до умножения на 4.*52 из 100, введите 13/)
 assert.match(ui,/before multiplying by 4.*52 out of 100, enter 13/)
 assert.match(ui,/antes de multiplicar por 4.*52 de 100, introduce 13/)
 assert.equal(readWhoEntry({...whoDraft('13','ru',id,date,'UTC'),revision:1}).score,52)
})
