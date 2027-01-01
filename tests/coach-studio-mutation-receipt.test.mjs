import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {studioMutationReceipt} from '../lib/coaching/studio-submit-lock.mjs'
const form=(values={})=>({get:key=>({id:'coach-id',revision:'3',slug:'our-coach',intent:'publish',...values}[key])})
const draft=(v={})=>({id:'coach-id',revision:4,slug:'our-coach',content:{},...v})
test('draft save requires exact ID, next revision, slug and content',()=>{
 const valid={status:'saved',draft:draft()}
 assert.equal(studioMutationReceipt(valid,form(),'draft'),true)
 for(const d of [undefined,draft({id:'other'}),draft({revision:3}),draft({revision:5}),draft({slug:'another'}),draft({content:null})])assert.equal(studioMutationReceipt({status:'saved',draft:d},form(),'draft'),false)
})
test('photo receipt requires exact row and immutable media metadata',()=>{
 assert.equal(studioMutationReceipt({status:'photo_saved',draft:draft({media:{version:'v',alt:{}}})},form(),'photo'),true)
 for(const d of [draft(),draft({revision:5,media:{version:'v',alt:{}}}),draft({media:{version:'',alt:{}}})])assert.equal(studioMutationReceipt({status:'photo_saved',draft:d},form(),'photo'),false)
})
test('release replay cannot advance a stale editor revision or falsely confirm an overwritten pointer',()=>{
 const p=draft({revision:3,active_version:3})
 assert.equal(studioMutationReceipt({status:'released',draft:p},form(),'release'),true)
 assert.equal(studioMutationReceipt({status:'released',draft:{...p,active_version:2}},form(),'release'),false)
 assert.equal(studioMutationReceipt({status:'released',draft:{...p,revision:4}},form(),'release'),false)
 assert.equal(studioMutationReceipt({status:'reviewed',draft:{...p,reviewed_revision:3}},form({intent:'review'}),'release'),true)
 assert.equal(studioMutationReceipt({status:'reviewed',draft:{...p,reviewed_revision:2}},form({intent:'review'}),'release'),false)
 assert.equal(studioMutationReceipt({status:'released',draft:{...p,active_version:null}},form({intent:'unpublish'}),'release'),true)
 assert.equal(studioMutationReceipt({status:'released',draft:{...p,active_version:2}},form({intent:'rollback',targetVersion:'2'}),'release'),true)
})
test('actual editor, photo and release callbacks check receipt before updating state or operation id',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const a=read('app/admin/my-coach/coaches/[id]/editor.jsx'),b=read('app/admin/my-coach/coaches/[id]/release-panel.jsx')
 assert.match(a,/studioMutationReceipt\(result, form, 'draft'\)\) return[\s\S]*?setLastSaved\(result.draft\)/)
 assert.match(a,/studioMutationReceipt\(result, form, 'photo'\)\) return[\s\S]*?setLastSaved\(result.draft\)/)
 assert.match(b,/studioMutationReceipt\(result, form, 'release'\)\) return[\s\S]*?onDraft\(result.draft\)[\s\S]*?setOperation\(crypto.randomUUID\(\)\)/)
})
