import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {requireBoundariesAccess} from '../lib/commerce/personal-boundaries-access.mjs'

const actor={id:'buyer'}
const session=slug=>'module_personal_boundaries_'+slug+'_v1'
const paid=['house','fortress','brook','gate','bridge'].map(session)
test('only the first three immutable lesson IDs are included before payment',async()=>{
  const db={query:()=>assert.fail('unexpected order lookup')}
  for(const id of ['window','meadow','circle'].map(session))await requireBoundariesAccess(db,actor,id)
  for(const id of ['module_tarot_session_v1','module_new_year_dream_live_v1'])await requireBoundariesAccess(db,actor,id)
  for(const id of [session('unknown'),'module_personal_boundaries_window_v2'])
    await assert.rejects(requireBoundariesAccess(db,actor,id),{status:403})
  await assert.rejects(requireBoundariesAccess(db,null,session('window')),{status:403})
})
test('five lessons check the same account and exact USD offer again on every entry',async()=>{
  let installed=false,verified=false,reads=0
  const db={async query(sql,args){
    if(sql.includes('to_regclass'))return {rows:[{installed}]}
    reads++
    assert.deepEqual(args,['buyer',2000,JSON.stringify([{id:'personal-boundaries-v1',amountMinor:2000}])])
    assert.match(sql,/account_id=\$1 and status='paid' and currency='USD' and total_minor=\$2/)
    assert.match(sql,/verified_receipt_digest ~ .* and items=\$3::jsonb/)
    return {rows:verified?[{entitled:1}]:[]}
  }}
  await assert.rejects(requireBoundariesAccess(db,actor,paid[0]),{status:503})
  installed=true
  for(const id of paid){
    await assert.rejects(requireBoundariesAccess(db,{...actor,paid:true,lesson:1},id),{status:403})
    verified=true
    await requireBoundariesAccess(db,actor,id)
    verified=false
    await assert.rejects(requireBoundariesAccess(db,actor,id),{status:403})
  }
  assert.equal(reads,15)
})
test('both the audio transaction and direct template binding require access before reading progress',()=>{
  for(const [name,before] of [['standard-module-live','const row=await lockCoachDraft'],['course-protocol-run-template','const activated=required']]){
    const source=readFileSync(new URL('../lib/app/'+name+'.js',import.meta.url),'utf8')
    const guard=source.indexOf('await requireBoundariesAccess(db,actor,')
    assert.ok(guard>0&&guard<source.indexOf(before))
  }
})
