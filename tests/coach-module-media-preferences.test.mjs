import test from 'node:test'
import assert from 'node:assert/strict'
import {createCoachModuleRegistry} from '../lib/coaching/coach-module-registry.mjs'
import {validCoachModuleMotionManifest,projectCoachModuleMotion} from '../lib/coaching/coach-module-media-contract.mjs'
import {coachModulePreferenceKey,coachModuleStylePreferenceKey,splitCoachModuleChoices} from '../lib/personal-coaching/coach-module-preference-keys.mjs'
const root='/images/holistic-house/my-coach-motion/new-coach/'
const manifest=()=>({poster:{path:root+'portrait.jpg',sha256:'a'.repeat(64)},opening:{path:root+'greeting.mp4',sha256:'b'.repeat(64)},listening:{path:root+'listening.mp4',sha256:'c'.repeat(64)}})
const mk=(id,allowed)=>({id,version:'test',presentationVersion:'v1',voices:{ru:'Despina',en:'Despina',es:null},gates:{mediaStaged:true,visualDeviceAccepted:true,acousticReviewed:true,runtimeWired:true,publicAdmission:allowed}})
const registry=createCoachModuleRegistry([mk('new-coach',true),mk('held-coach',false)])
test('module media has exact first-party poster and independent silent opening/listening paths',()=>{const m=manifest();assert.equal(validCoachModuleMotionManifest(m),true);assert.deepEqual(projectCoachModuleMotion(registry,{'new-coach':m,'held-coach':null}),{'new-coach':{poster:m.poster.path,posterType:'image/jpeg',opening:m.opening.path,listening:m.listening.path}})})
test('invalid or missing media never admits a substitute image or shared clip',()=>{for(const bad of [null,{...manifest(),poster:{path:'https://example.com/img.jpg',sha256:'a'.repeat(64)}},{...manifest(),poster:{path:root+'../other.jpg',sha256:'a'.repeat(64)}},{...manifest(),opening:{path:root+'greeting.mp4',sha256:'wrong'}},{...manifest(),listening:manifest().opening}]){assert.equal(validCoachModuleMotionManifest(bad),false);assert.throws(()=>projectCoachModuleMotion(registry,{'new-coach':bad,'held-coach':null}),/MEDIA_INVALID/)}assert.throws(()=>projectCoachModuleMotion(registry,{'new-coach':manifest()}),/ROSTER_INVALID/)})
test('storage keys preserve Carmen rollback and uniquely isolate other module identities',()=>{assert.equal(coachModulePreferenceKey('carmen'),'myCoachCarmenPreferences');assert.equal(coachModulePreferenceKey('carmen','style'),'myCoachCarmenStylePreferences');assert.equal(coachModulePreferenceKey('cleopatra'),'myCoachModule:cleopatra:preferences');assert.notEqual(coachModulePreferenceKey('new-coach'),coachModulePreferenceKey('newcoach'));assert.notEqual(coachModulePreferenceKey('cleopatra'),coachModulePreferenceKey('cleopatra','style'));assert.throws(()=>coachModulePreferenceKey('__proto__'),/INVALID/)})
test('cross-module choices stay out of the older source persona and Carmen overlay',()=>{
 const r=createCoachModuleRegistry([mk('carmen',true),mk('cleopatra',true),mk('held-coach',false)])
 assert.equal(coachModuleStylePreferenceKey('mira','carmen'), 'myCoachCarmenStylePreferences')
 assert.equal(coachModuleStylePreferenceKey('cleopatra','carmen',true),'myCoachModule:cleopatra:style:carmen')
 assert.notEqual(coachModuleStylePreferenceKey('carmen','cleopatra',true),coachModuleStylePreferenceKey('mira','cleopatra'))
 assert.throws(()=>coachModuleStylePreferenceKey('carmen','carmen',true),/INVALID/)
 assert.deepEqual(splitCoachModuleChoices(r,'carmen',{style:'cleopatra',mission:'mira',values:'carmen'}),{base:{mission:'mira'},overlays:{cleopatra:{style:'cleopatra'}}})
 assert.deepEqual(splitCoachModuleChoices(r,'mira',{style:'carmen',mission:'cleopatra'}),{base:{},overlays:{carmen:{style:'carmen'},cleopatra:{mission:'cleopatra'}}})
 assert.throws(()=>splitCoachModuleChoices(r,'mira',{style:'held-coach'}),/INVALID/)
})

test('voice-only approval cannot project an unapproved moving image',()=>{
 const d=mk('voice-only',false)
 const r=createCoachModuleRegistry([{...d,voiceRelease:{approvedBy:'owner',approvedOn:'2026-12-12',presentationVersion:d.presentationVersion,voices:d.voices}}])
 assert.equal(r.isAdmitted(d.id),true)
 assert.equal(r.get(d.id).motionAdmitted,false)
 assert.deepEqual(projectCoachModuleMotion(r,{[d.id]:null}),{})
 assert.deepEqual(projectCoachModuleMotion(r,{[d.id]:manifest()}),{})
})
