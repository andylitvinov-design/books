import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {submitStudioForm} from '../lib/coaching/studio-submit-lock.mjs'
function click(){const form={},button={value:'publish'};let prevented=0;return {currentTarget:form,nativeEvent:{submitter:button},preventDefault(){prevented++},prevented:()=>prevented}}
test('one shared lock rejects rapid draft, photo and release clicks before React renders',()=>{
 const lock={current:false},sent=[],make=(form,submitter)=>({form,submitter}),transition=fn=>fn()
 const a=click(),b=click(),c=click()
 assert.equal(submitStudioForm(a,lock,false,x=>sent.push(['save',x]),transition,make),true)
 assert.equal(submitStudioForm(b,lock,false,x=>sent.push(['photo',x]),transition,make),false)
 assert.equal(submitStudioForm(c,lock,false,x=>sent.push(['publish',x]),transition,make),false)
 assert.equal(a.prevented()+b.prevented()+c.prevented(),3)
 assert.equal(sent.length,1);assert.equal(sent[0][1].submitter,a.nativeEvent.submitter)
 lock.current=false
 assert.equal(submitStudioForm(c,lock,false,x=>sent.push(['publish',x]),transition,make),true)
 assert.equal(sent.length,2)
})
test('synchronous transition or form construction failure cannot leave the lock held',()=>{
 const event=click(),lock={current:false}
 assert.throws(()=>submitStudioForm(event,lock,false,()=>{},()=>{throw Error('dispatch')},()=>({})))
 assert.equal(lock.current,false)
 assert.throws(()=>submitStudioForm(event,lock,false,()=>{},()=>{},()=>{throw Error('form')}))
 assert.equal(lock.current,false)
 assert.equal(submitStudioForm(event,lock,true,()=>{throw Error('busy')},()=>{},()=>({})),false)
})
test('actual editor, photo and release forms use the same lock and clear only in action finalizers',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const a=read('app/admin/my-coach/coaches/[id]/editor.jsx'),b=read('app/admin/my-coach/coaches/[id]/release-panel.jsx')
 assert.match(a,/const mutation = useRef\(false\)/)
 assert.match(a,/submitStudioForm\(event, mutation, busy, submit, startTransition\)/)
 assert.match(a,/submitStudioForm\(event, mutation, busy, upload, startTransition\)/)
 assert.match(a,/mutation=\{mutation\}/)
 assert.equal((a.match(/finally \{\s*mutation.current = false/g)||[]).length,2)
 assert.match(b,/submitStudioForm\(event, mutation, busy \|\| pending, submit, startTransition\)/)
 assert.match(b,/finally \{\s*mutation.current = false/)
})
