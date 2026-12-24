import test from 'node:test'
import assert from 'node:assert/strict'
import {myCoachProtocolPdfOptions} from '../lib/personal-coaching/session-protocol.mjs'
const id='8afbf841-49a0-46e1-b5c1-124a116efa28'
const sample=()=>({
  id,personaId:'mira',locale:'ru',
  startedAt:'2026-11-19T20:00:00.000Z',completedAt:'2026-11-19T20:20:00.000Z',
  durationSeconds:1200,goal:'Разобраться в целях',clientSummary:'Мне стало яснее, что нужна поддержка.',clientNextStep:'Обсудить нагрузку с коллегой.',
  turns:[
    {role:'user',content:'Я хочу понять, чего мне не хватает для следующего шага.',secret:'not-for-report'},
    {role:'assistant',content:'Что вам сейчас важнее всего?',mode:'ai',stage:'explore',suggestion:'Возможный шаг: поговорить с коллегой.',reasoning:'hidden reasoning'},
    {role:'user',content:'Я хочу попросить больше поддержки.',audioUrl:'https://example.invalid/secret.wav'},
    {role:'assistant',content:'Как вы могли бы об этом попросить?',mode:'offline'},
  ],
})


test('structured PDF and Insight use the authored course overview, not a competing generic method map',()=>{
 const headings={ru:['Контрольные пункты сессии','Информация по методике'],en:['Session checkpoints','Method-specific information'],es:['Puntos de la sesión','Información por método']}
 for(const locale of ['ru','en','es']){
  const base={...sample(),locale}
  assert.ok(myCoachProtocolPdfOptions(base,{documentKind:'protocol'}).protocolOverview.includes(headings[locale][1]),'free method keeps its information map')
  for(const courseSessionId of ['goal_result','business_design','life_direction','module_tarot_session_v1','module_new_year_dream_live_v1','module_dreams_lesson_01_v1']){
   const obj={...base,courseSessionId,...(courseSessionId.startsWith('module_')?{courseScenarioVersion:'hh-coach-thematic-v2-20261128'}:{})}
   const protocol=myCoachProtocolPdfOptions(obj,{documentKind:'protocol'}),combined=myCoachProtocolPdfOptions(obj),raw=myCoachProtocolPdfOptions(obj,{documentKind:'transcript'})
   for(const out of [protocol,combined]){
    assert.ok(out.protocolOverview.includes(headings[locale][0]),locale+' '+courseSessionId)
    assert.ok(!out.protocolOverview.includes(headings[locale][1]),locale+' '+courseSessionId)
   }
   assert.deepEqual(protocol.entries,[])
   assert.deepEqual(combined.entries,raw.entries)
   assert.equal(raw.protocolOverview,'')
  }
 }
})
