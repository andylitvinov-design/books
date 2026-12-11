import test from 'node:test'
import assert from 'node:assert/strict'
import {projectPaidCourseEntryHistory} from '../lib/coaching/scenario-modules/paid-course-entry-history.mjs'
import {paidCourseTextChoice} from '../lib/coaching/scenario-modules/paid-course-entry.mjs'
import {readPaidCourseEntryView} from '../lib/coaching/scenario-modules/paid-course-entry-client.mjs'
const scope={programId:'dreams-coaching',variant:'standard',releaseId:'v1',locale:'ru',coachId:'mira'}
const templates=[{programId:scope.programId,variant:scope.variant,sourceScenarioVersion:'v1',sessionId:'dreams_01',templateVersion:'t1'}]
const record=(patch={})=>({createdAt:'2026-12-10T12:00:00Z',correction:false,view:{programId:scope.programId,variant:scope.variant,sessionId:'dreams_01',templateVersion:'t1',protocolId:'protocol-1',courseRunId:'run-1',coachId:'mira',locale:'ru',status:'in_progress',revision:3,next:{fieldId:'goal'},...patch}})
const project=(records,complete=true)=>projectPaidCourseEntryHistory({scope,templates,records,complete})
test('verified history: active, previous, new and unavailable are distinct',()=>{
 assert.deepEqual(project([]),{status:'new',runId:null,checkpointId:null,revision:null})
 assert.deepEqual(project([record()]),{status:'active',runId:'run-1',checkpointId:'protocol-1',revision:3})
 assert.equal(project([record({coachId:'max'})]).status,'previous')
 assert.equal(project([record({locale:'en'})]).status,'previous')
 assert.equal(project([record({status:'reviewed',next:null})]).status,'previous')
 assert.equal(project([record({status:'in_progress',next:null})]).status,'previous')
 assert.equal(project([record({templateVersion:'old'})]).status,'unavailable')
})
test('missing/corrected/ambiguous history fails closed',()=>{
 assert.equal(project([],false).status,'unavailable')
 assert.equal(project([{...record(),correction:true}]).status,'unavailable')
 assert.equal(project([{...record(),view:null}]).status,'unavailable')
 assert.equal(project([record(),record()]).status,'unavailable')
 assert.equal(project([record(),record({protocolId:'p2',courseRunId:'r2'})]).status,'unavailable')
 assert.equal(project(Array.from({length:65},()=>record())).status,'unavailable')
})
test('explicit multilingual choices reject ambiguity',()=>{
 for(const [locale,yes,no,restart] of [['ru','Да, продолжим!','Не сейчас','Начать заново'],['en','Yes, continue','Not now','Start over'],['es','Sí, continuar','Ahora no','Empezar de nuevo']]){
  assert.equal(paidCourseTextChoice(yes,locale,'decision'),'accept')
  assert.equal(paidCourseTextChoice(no,locale,'decision'),'decline')
  assert.equal(paidCourseTextChoice(restart,locale,'history-choice','active'),'restart')
  assert.equal(paidCourseTextChoice(yes+'?',locale,'decision'),null)
 }
 for(const input of ['может быть да','да но нет','«да»'])assert.equal(paidCourseTextChoice(input,'ru','decision'),null)
 assert.equal(paidCourseTextChoice('да','ru','history-choice','active'),null)
 assert.equal(paidCourseTextChoice('продолжим','ru','history-choice','previous'),null)
 assert.equal(paidCourseTextChoice('продолжим','ru','history-choice','active'),'continue')
})
test('client view rejects fabricated payment, account change and missing proof',()=>{
 const v={accountId:'a',attemptId:'123e4567-e89b-42d3-a456-426614174000',stage:'presentation',history:'new',proof:'opaque'}
 assert.equal(readPaidCourseEntryView(v,'a').stage,'presentation')
 for(const x of [{...v,accountId:'b'},{...v,stage:'payment'},{...v,proof:null},{...v,stage:'blocked',proof:null}])assert.throws(()=>readPaidCourseEntryView(x,'a'))
 assert.equal(readPaidCourseEntryView({...v,stage:'blocked'},'a').stage,'blocked')
 assert.throws(()=>readPaidCourseEntryView({...v,stage:'blocked',proof:null},'a'))
})
