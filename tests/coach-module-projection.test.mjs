import test from 'node:test'
import assert from 'node:assert/strict'
import {createCoachModuleRegistry} from '../lib/coaching/coach-module-registry.mjs'
import {createCoachContentProjection} from '../lib/coaching/coach-module-projection.mjs'
const mk=(id,allowed=true)=>({id,version:'test-v1',presentationVersion:'v1',voices:{ru:'Despina',en:'Despina',es:null},gates:{mediaStaged:true,visualDeviceAccepted:true,acousticReviewed:true,runtimeWired:true,publicAdmission:allowed}})
const registry=createCoachModuleRegistry([mk('new-coach'),mk('held-coach',false)])
const rows=()=>({'new-coach':{persona:{name:'New'},dialogue:['choice']},'held-coach':{persona:{name:'Held'},dialogue:['support']}})
const fields=['persona','dialogue']
test('new module gets every registered projection; held module remains unavailable',()=>{const p=createCoachContentProjection(registry,rows(),fields);assert.deepEqual(p.project('persona'),{'new-coach':{name:'New'}});assert.deepEqual(p.project('dialogue'),{'new-coach':['choice']});assert.equal(p.get('held-coach').persona.name,'Held');assert.equal(p.get('unknown'),null)})
test('missing or unregistered module fails closed even when held',()=>{const r=rows();delete r['held-coach'];assert.throws(()=>createCoachContentProjection(registry,r,fields),/ROSTER_INVALID/);assert.throws(()=>createCoachContentProjection(registry,{...rows(),extra:rows()['held-coach']},fields),/ROSTER_INVALID/)})
test('every declared field is required, with no unknown fields',()=>{const r=rows();delete r['held-coach'].dialogue;assert.throws(()=>createCoachContentProjection(registry,r,fields),/INCOMPLETE:held-coach/);assert.throws(()=>createCoachContentProjection(registry,rows(),['persona','persona']),/FIELDS_INVALID/);const p=createCoachContentProjection(registry,rows(),fields);assert.throws(()=>p.project('unknown'),/FIELD_INVALID/)})
test('nested data is snapshotted, not mutated by the source or callers',()=>{const r=rows(),p=createCoachContentProjection(registry,r,fields);r['new-coach'].persona.name='Changed';assert.equal(p.get('new-coach').persona.name,'New');assert.throws(()=>p.get('new-coach').dialogue.push('bad'),TypeError);assert.throws(()=>{p.project('persona')['new-coach'].name='bad'},TypeError)})
test('non-data objects and undefined content are rejected',()=>{const r=rows();r['new-coach'].dialogue=[()=>1];assert.throws(()=>createCoachContentProjection(registry,r,fields),/CONTENT_INVALID/);r['new-coach'].dialogue=[undefined];assert.throws(()=>createCoachContentProjection(registry,r,fields),/CONTENT_INVALID/)})
