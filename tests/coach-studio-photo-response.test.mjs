import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {studioMutationReceipt} from '../lib/coaching/studio-submit-lock.mjs'
const form={get:key=>({id:'synthetic',revision:'2'}[key])}
const source=readFileSync(new URL('../app/admin/my-coach/coaches/[id]/editor.jsx',import.meta.url),'utf8')
const signature='const [photoState, upload, uploading] = useActionState('
const start=source.indexOf(signature)+signature.length
const end=source.indexOf(', null)',start)
assert.ok(start>=signature.length&&end>start)
const make=Function('submitCoachStudioPhoto','setLastSaved','mutation','studioMutationReceipt','return ('+source.slice(start,end)+')')
test('a lost photo response retains the current revision and unlocks without automatic retry',async()=>{
 let attempts=0,changed=0
 const mutation={current:true}
 const action=make(async()=>{attempts++;throw Error('connection closed')},()=>changed++,mutation,studioMutationReceipt)
 assert.deepEqual(await action(null,form),{status:'photo_unconfirmed'})
 assert.equal(attempts,1);assert.equal(changed,0);assert.equal(mutation.current,false)
 assert.match(source,/photoState\?\.status === 'photo_unconfirmed'/)
 assert.match(source,/проверьте сохранённый черновик в другой вкладке/)
})
test('incomplete photo success cannot replace the editor draft',async()=>{
 const mutation={current:true},changed=[]
 const action=make(async()=>({status:'photo_saved'}),value=>changed.push(value),mutation,studioMutationReceipt)
 assert.deepEqual(await action(null,form),{status:'photo_unconfirmed'})
 assert.deepEqual(changed,[]);assert.equal(mutation.current,false)
})
test('confirmed upload and explicit revision conflict preserve their existing behavior',async()=>{
 for(const result of [{status:'photo_saved',draft:{id:'synthetic',revision:3,content:{},media:{version:'photo-v1',alt:{ru:'Фото'}}}},{status:'conflict',revision:4}]){
  const changed=[],mutation={current:true}
  const action=make(async()=>result,value=>changed.push(value),mutation,studioMutationReceipt)
  assert.deepEqual(await action(null,form),result);assert.equal(mutation.current,false)
  assert.deepEqual(changed,result.draft?[result.draft]:[])
 }
})
