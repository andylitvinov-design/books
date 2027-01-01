import test from 'node:test'
import assert from 'node:assert/strict'
import {createCoachModuleRegistry} from '../lib/coaching/coach-module-registry.mjs'
const definition=(id='new-coach',extra={})=>({id,version:'test-v1',presentationVersion:'v1',voices:{ru:'Despina',en:'Despina',es:null},gates:{mediaStaged:true,visualDeviceAccepted:true,acousticReviewed:true,runtimeWired:true,publicAdmission:true},...extra})
test('only evidence-complete modules enter the roster',()=>{
 const good=definition(),held=definition('held',{gates:{...good.gates,acousticReviewed:false}})
 const r=createCoachModuleRegistry([good,held]);assert.deepEqual(r.admittedIds,['new-coach']);assert.deepEqual(r.entry('held',42),{});assert.deepEqual(r.entry('new-coach',42),{'new-coach':42});assert.deepEqual(r.get('held').blockedBy,['acousticReviewed'])
})
for(const gate of Object.keys(definition().gates))test('fail closed on '+gate,()=>{const d=definition();d.gates[gate]=false;const r=createCoachModuleRegistry([d]);assert.equal(r.isAdmitted(d.id),false);assert.equal(r.voiceAllowed(d.id,'ru'),false)})
test('voice lock is locale-specific with no fallback',()=>{const r=createCoachModuleRegistry([definition()]);assert.equal(r.voiceAllowed('new-coach','en','Despina'),true);assert.equal(r.voiceAllowed('new-coach','en','Callirrhoe'),false);assert.equal(r.voiceAllowed('new-coach','es'),false);assert.equal(r.voiceAllowed('unknown','ru'),false);assert.equal(r.voiceAllowed('new-coach','fr'),false)})
test('missing, malformed and duplicate definitions cannot activate',()=>{assert.throws(()=>createCoachModuleRegistry([definition(),definition()]),/ID_INVALID/);assert.throws(()=>createCoachModuleRegistry([definition('__proto__')]),/ID_INVALID/);assert.throws(()=>createCoachModuleRegistry([definition('ok',{gates:{publicAdmission:true}})]),/EVIDENCE_INVALID/);assert.throws(()=>createCoachModuleRegistry([definition('ok',{voices:{ru:'Despina'}})]),/VOICES_INVALID/);const d=definition();d.gates.publicAdmission='true';assert.throws(()=>createCoachModuleRegistry([d]),/EVIDENCE_INVALID/)})
test('manifest snapshot cannot be changed after validation',()=>{const d=definition(),r=createCoachModuleRegistry([d]);d.gates.acousticReviewed=false;d.voices.ru='Callirrhoe';assert.equal(r.voiceAllowed('new-coach','ru','Despina'),true);assert.throws(()=>{r.get('new-coach').gates.publicAdmission=false},TypeError);assert.throws(()=>r.admittedIds.push('fake'),TypeError)})
test('no voices means no admission even with complete release evidence',()=>{const d=definition('ok',{voices:{ru:null,en:null,es:null}});assert.deepEqual(createCoachModuleRegistry([d]).admittedIds,[])})

test('shared projections include only admitted modules and fail on missing content',()=>{const r=createCoachModuleRegistry([definition(),definition('held',{gates:{...definition().gates,runtimeWired:false}})]);assert.deepEqual(r.project(m=>m.version),{'new-coach':'test-v1'});assert.throws(()=>r.project(()=>undefined),/PROJECTION_MISSING/);assert.deepEqual(r.voiceOptions('new-coach'),['Despina']);assert.deepEqual(r.voiceOptions('held'),[])})
test('numeric voice passport must match exact presentation version, locale and voice',()=>{const r=createCoachModuleRegistry([definition()]);const p={personaId:'new-coach',locale:'ru',voiceName:'Despina',presentationVersion:'v1'};assert.equal(r.voiceAdmission(p),'approved-live');for(const extra of [{locale:'es'},{voiceName:'Kore'},{voiceName:undefined},{presentationVersion:'v2'}])assert.equal(r.voiceAdmission({...p,...extra}),'editorial-only');assert.equal(r.voiceAdmission({...p,personaId:'mira'}),null)})

test('owner voice-only release admits exact voices without inventing motion or device evidence',()=>{
 const d=definition(),voiceRelease={approvedBy:'owner',approvedOn:'2026-12-12',presentationVersion:'v1',voices:{...d.voices}}
 const held={...d,gates:Object.fromEntries(Object.keys(d.gates).map(k=>[k,false]))}
 const r=createCoachModuleRegistry([{...held,voiceRelease}])
 assert.deepEqual(r.admittedIds,[d.id]);assert.deepEqual(r.motionAdmittedIds,[])
 assert.equal(r.get(d.id).motionAdmitted,false);assert.equal(r.get(d.id).gates.acousticReviewed,false)
 assert.deepEqual(r.get(d.id).motionBlockedBy,Object.keys(d.gates))
 assert.equal(r.voiceAllowed(d.id,'ru','Despina'),true);assert.equal(r.voiceAllowed(d.id,'es'),false)
 assert.equal(r.voiceAllowed(d.id,'ru','Kore'),false)
 assert.equal(createCoachModuleRegistry([held]).isAdmitted(d.id),false)
 for(const invalid of [{...voiceRelease,presentationVersion:'v2'},{...voiceRelease,approvedBy:'client'},{...voiceRelease,voices:{...d.voices,es:'Kore'}},{...voiceRelease,voices:{...d.voices,ru:'Kore'}}])assert.throws(()=>createCoachModuleRegistry([{...held,voiceRelease:invalid}]),/VOICE_RELEASE_INVALID/)
})

test('voice-only owner release needs a valid civil date, not a date-shaped string',()=>{
 const d=definition(),held={...d,gates:Object.fromEntries(Object.keys(d.gates).map(k=>[k,false]))}
 const receipt=date=>({approvedBy:'owner',approvedOn:date,presentationVersion:'v1',voices:{...d.voices}})
 for(const date of ['2026-02-30','2025-02-29','2026-00-01','2026-13-01','2026-12-00','0000-01-01','2026-04-31'])assert.throws(()=>createCoachModuleRegistry([{...held,voiceRelease:receipt(date)}]),/VOICE_RELEASE_INVALID/,date)
 for(const date of ['2024-02-29','2026-12-12','2000-02-29'])assert.equal(createCoachModuleRegistry([{...held,voiceRelease:receipt(date)}]).isAdmitted(d.id),true,date)
})
test('an owner voice-only receipt cannot claim release when every locale is unapproved',()=>{
 const d=definition('held',{voices:{ru:null,en:null,es:null}})
 assert.throws(()=>createCoachModuleRegistry([{...d,voiceRelease:{approvedBy:'owner',approvedOn:'2026-12-12',presentationVersion:'v1',voices:{...d.voices}}}]),/VOICE_RELEASE_INVALID/)
})
