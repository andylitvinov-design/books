import {NativeCoachInputGate} from '../lib/coaching/native-coach-input-gate.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {createNativeRehearsalCapture,nativeProtocolReviewRequest} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {nativeProgressSnapshot} from '../lib/coaching/native-session-continuity.mjs'
import {expressRelaxResumeReadiness} from '../lib/coaching/express-relax-resume.mjs'

const id='00000000-0000-4000-8000-000000000001'
const old='OLD_REVIEWED_ANSWER_NOT_FOR_PROVIDER'
const en={program:'clarity',courseSessionId:'clarity_day_1',locale:'en',version:'review-test-v1',resumeCoachId:'mira',activeCoachId:'caesar',
 stages:[{id:'situation'},{id:'support'}],fields:[
 {id:'goal',stage:'situation',label:'Goal',kind:'text',question:'What general outcome could be useful?'},
 {id:'support',stage:'support',label:'Support',kind:'text',question:'What neutral support might help?'},
 {id:'confidence',stage:'support',label:'Confidence',kind:'rating',question:'How feasible could the example feel from 0 to 10?'}]}
const ru={...en,locale:'ru',fields:[
 {...en.fields[0],label:'Цель',question:'Какой результат мог бы быть полезным?'},
 {...en.fields[1],label:'Поддержка',question:'Какая поддержка могла бы помочь?'},
 {...en.fields[2],label:'Уверенность',question:'Насколько выполнимым мог бы быть пример по шкале от 0 до 10?'}]}
const saved=[{fieldId:'goal',label:'Goal',status:'candidate',value:old}]
function driver(capture){let t=0;return {
 coach:text=>capture.observe({outputTranscription:{text},turnComplete:true},++t),
 human:text=>capture.observe({inputTranscription:{text},turnComplete:true},++t),
 reject:()=>capture.observe({inputRejected:true,turnComplete:true},++t)
}}
function resume(){const progress=nativeProgressSnapshot(en,saved,'f1'),cap=createNativeRehearsalCapture(id,en,{resumeCursor:'f1',progress}),d=driver(cap);d.coach(expressRelaxResumeReadiness('en'));d.human('Yes');return {cap,d}}
test('explicit Russian and English requests resolve only canonical questions and numbers',()=>{
 for(const [spec,phrase,index] of [[ru,'Давай вернёмся к этому пункту',1],[ru,'Вернёмся к цели',0],[ru,'Хочу изменить ответ на вопрос 2',1],[ru,'Вернёмся к пункту 99',null],[en,'Can we revisit the previous question?',0],[en,'Please return to field 1',0],[en,'I want to change my answer to question 2',1],[en,'Go back to question 99',null]]){
  assert.deepEqual(nativeProtocolReviewRequest(phrase,spec,{currentIndex:1,previousIndex:0}),{index})
 }
 assert.equal(nativeProtocolReviewRequest('I want a different outcome',en),null)
 assert.equal(nativeProtocolReviewRequest('"Go back to field 1"',en),null)
 assert.deepEqual(nativeProtocolReviewRequest('Go back to field Goal',{...en,fields:[en.fields[0],{...en.fields[1],label:'Goal'}]}),{index:null})
})
test('resumed answered field is reopened only on explicit request; candidate replaces through existing review',()=>{
 const {cap,d}=resume()
 d.coach(en.fields[0].question);d.human('An unsolicited replacement must not be accepted')
 assert.deepEqual(cap.snapshot().rows,[])
 d.coach(en.fields[1].question)
 d.human('Please return to field 1')
 assert.deepEqual(cap.snapshot().rows,[])
 assert.equal(cap.checkpointCursor(),'f1')
 const cue=cap.nextCorrection().realtimeInput.text
 assert.match(cue,/Field: goal/)
 assert.doesNotMatch(cue,new RegExp(old))
 assert.match(cue,/candidate/)
 d.coach(en.fields[0].question);d.human('A manageable new outcome')
 assert.deepEqual(cap.snapshot().rows.map(({fieldId,value})=>[fieldId,value]),[['goal','A manageable new outcome']])
 assert.equal(cap.checkpointCursor(),'f1')
 d.coach(en.fields[1].question);d.human('A neutral chair could help')
 assert.equal(cap.checkpointCursor(),'f2')
 assert.equal(cap.snapshot().rows.length,2)
})
test('fresh generic capture recognizes revision without recording the navigation command',()=>{
 const cap=createNativeRehearsalCapture(id,en),d=driver(cap)
 d.coach(en.fields[0].question);d.human('An initial outcome')
 d.coach(en.fields[1].question);d.human('Can we revisit the previous question?')
 assert.match(cap.nextCorrection().realtimeInput.text,/Field: goal/)
 d.coach(en.fields[0].question);d.human('A more concrete outcome')
 assert.deepEqual(cap.snapshot().rows.map(({fieldId,value})=>[fieldId,value]),[['goal','A more concrete outcome']])
})
test('ambiguous field asks once without saving; numbered follow-up targets correct field',()=>{
 const {cap,d}=resume()
 d.coach(en.fields[1].question);d.human('Go back to field 99')
 assert.match(cap.nextCorrection().realtimeInput.text,/field is ambiguous/)
 assert.equal(cap.nextCorrection(),null)
 d.coach('Which point do you want to revise?');d.human('1')
 assert.match(cap.nextCorrection().realtimeInput.text,/Field: goal/)
 assert.deepEqual(cap.snapshot().rows,[])
})
test('invalid corrected answer never replaces a saved value; clarification is bounded',()=>{
 const {cap,d}=resume()
 d.coach(en.fields[1].question);d.human('Please return to field 3')
 assert.match(cap.nextCorrection().realtimeInput.text,/Field: confidence/)
 d.coach(en.fields[2].question);d.human('not sure')
 assert.deepEqual(cap.snapshot().rows,[])
 assert.match(cap.nextCorrection().realtimeInput.text,/leave it open/)
 d.coach(en.fields[2].question);d.human('not sure')
 assert.equal(cap.nextCorrection(),null)
 assert.deepEqual(cap.snapshot().rows,[])
 d.coach(en.fields[2].question);d.human('0')
 assert.equal(cap.snapshot().rows.find(row=>row.fieldId==='confidence')?.value,'0')
 assert.equal(cap.checkpointCursor(),'f1')
})
test('cancel and rejected speech are not corrections or saved answers',()=>{
 const {cap,d}=resume()
 d.coach(en.fields[1].question);d.reject()
 assert.deepEqual(cap.snapshot().rows,[])
 d.coach(en.fields[1].question);d.human('Please return to field 1')
 d.human('Never mind')
 assert.equal(cap.nextCorrection(),null)
 d.coach(en.fields[1].question);d.human('A chair could help')
 assert.deepEqual(cap.snapshot().rows.map(row=>row.fieldId),['support'])
})

test('fresh Clarity final answer keeps earlier missing points open',()=>{
 const cap=createNativeRehearsalCapture(id,en),d=driver(cap)
 d.coach(en.fields[0].question);d.human('A concrete outcome')
 d.coach(en.fields[2].question);d.human('8')
 assert.equal(cap.checkpointCursor(),'f1')
 assert.match(cap.nextCorrection().realtimeInput.text,/One informational point remains unresolved/)
 d.coach(en.fields[1].question);d.human('Skip')
 assert.equal(cap.checkpointCursor(),'complete')
 assert.equal(cap.snapshot().rows.find(row=>row.fieldId==='support')?.status,'skipped')
})
test('a clearly marked unrelated answer is not recorded as the requested field',()=>{
 const cap=createNativeRehearsalCapture(id,en),d=driver(cap)
 d.coach(en.fields[1].question);d.human('My goal: to achieve a concrete outcome')
 assert.deepEqual(cap.snapshot().rows,[])
 const cue=cap.nextCorrection().realtimeInput.text
 assert.match(cue,/Field: support/)
 assert.match(cue,/mismatch/)
 d.coach(en.fields[1].question);d.human('A neutral chair could help')
 assert.equal(cap.snapshot().rows[0].fieldId,'support')
})


for(const [spec,request,boundary,repair,answer] of [
 [en,'Please return to field 1','Just listen to me.','You misunderstood me.','A manageable revised outcome'],
 [ru,'Вернёмся к цели','Просто выслушайте меня.','Вы меня не поняли.','Более конкретный посильный результат'],
])test('explicitly reopened review preserves the pending field across listening and contact repair: '+spec.locale,()=>{
 for(const interruption of [boundary,repair]){
  const stored=[{fieldId:'goal',label:spec.fields[0].label,status:'candidate',value:old}]
  const progress=nativeProgressSnapshot(spec,stored,'f1')
  const cap=createNativeRehearsalCapture(id,spec,{resumeCursor:'f1',progress})
  const d=driver(cap),gate=new NativeCoachInputGate({tailMs:0})
  let now=100
  const coach=text=>{d.coach(text);gate.noteCompletedRows([{role:'coach',text}],++now)}
  const human=text=>{gate.noteSentFrame(.02,64);d.human(text);gate.noteCompletedRows([{role:'client',text}],++now);gate.finishCoachTurn()}
  coach(expressRelaxResumeReadiness(spec.locale));human(spec.locale==='ru'?'Да':'Yes')
  coach(spec.fields[1].question);human(request)
  assert.equal(gate.mayRepairQuestion(),true)
  const cue=cap.nextCorrection().realtimeInput.text
  assert.match(cue,/Field: goal/)
  assert.ok(cue.includes(spec.fields[0].question))
  assert.doesNotMatch(cue,new RegExp(old))
  assert.equal(cap.canPractice(),false,'an open review never authorizes practice')
  coach(spec.fields[0].question);human(interruption)
  assert.deepEqual(cap.snapshot().rows,[],'delivery feedback cannot replace a reviewed value')
  assert.equal(cap.checkpointCursor(),'f1','review does not rewrite the forward cursor')
  assert.equal(cap.canPractice(),false)
  assert.equal(cap.nextCorrection(),null,'a contact repair must not restart the review question')
  assert.equal(gate.questionsBlocked(),true)
  assert.equal(gate.mayRepairQuestion(),false)
  human(answer)
  assert.deepEqual(cap.snapshot().rows.map(({fieldId,status,value})=>({fieldId,status,value})),[
   {fieldId:'goal',status:'candidate',value:answer},
  ],'the later volunteered answer still belongs to the exact delivered review field')
  assert.equal(cap.checkpointCursor(),'f1')
  assert.equal(cap.canPractice(),false,'the remaining forward field stays pending')
  assert.equal(gate.questionsBlocked(),interruption===boundary,'ordinary answers retain listening but end transient contact repair')
  if(interruption===boundary){
   human(spec.locale==='ru'?'Теперь можете задавать вопросы.':'You may ask questions.')
   assert.equal(gate.questionsBlocked(),false)
   assert.equal(cap.snapshot().rows.length,1,'permission to ask is not another protocol answer')
  }
 }
})
