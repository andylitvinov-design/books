import test from 'node:test'
import assert from 'node:assert/strict'
import {whoDraft,readWhoEntry,latestWhoEntry,whoFormUrl} from '../lib/app/v13-who-external.mjs'
const id='11111111-1111-4111-8111-111111111111',date='2026-12-07T12:00:00.000Z'
test('WHO-5 external score range and canonical separation',()=>{
 for(let n=0;n<=25;n++){const d=whoDraft(String(n),'ru',id,date,'UTC');assert.equal(readWhoEntry({...d,revision:1}).score,n*4);assert.equal(readWhoEntry(d),null)}
 for(const raw of ['','-1','26','1.5','NaN'])assert.throws(()=>whoDraft(raw,'en',id,date,'UTC'))
 const d=whoDraft('12','es',id,date,'UTC');assert.equal(readWhoEntry({...d,revision:1,tags:['sd-v13-run-link-v1']}),null);assert.equal(latestWhoEntry([{...d,revision:1}]).score,48)
 assert.match(whoFormUrl('es'),/\/es\/publications/);assert.match(whoFormUrl('ru'),/\/ru\/publications/)
})
