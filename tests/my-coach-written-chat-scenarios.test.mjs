import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/persona-registry-public.mjs'
import {coachOpeningQuestion,coachOpeningProgress} from '../lib/coaching/coach-opening-protocol.mjs'
import {coachWrittenChatScenario,coachWrittenChatInstruction,coachWrittenChatSuggestions} from '../lib/coaching/coach-written-chat-scenarios.mjs'
const locs=['ru','en','es']
test('every admitted persona has its own localized welcome and immutable professional direction',()=>{
 for(const lang of locs){
  const seen=new Set()
  for(const personaId of PUBLIC_COACH_PERSONA_IDS){
   const s=coachWrittenChatScenario(personaId,lang)
   assert.equal(s.personaId,personaId)
   assert.ok(s.welcome.endsWith(coachOpeningQuestion(personaId,'invitation',lang)))
   assert.ok(s.disclosure&&s.direction&&s.program&&s.programTitle)
   assert.equal(seen.has(s.welcome),false);seen.add(s.welcome)
   assert.match(coachWrittenChatInstruction(personaId,lang,'introductory'),/Director/)
   assert.equal(coachWrittenChatInstruction(personaId,lang,'clarity_day_1'),'')
  }
 }
 assert.equal(coachWrittenChatScenario('not-admitted','ru'),null)
 for(const id of ['carmen','cleopatra','dion','lea','noah','iris','ray'])if(!PUBLIC_COACH_PERSONA_IDS.includes(id))assert.equal(coachWrittenChatScenario(id,'ru'),null)
})
test('opening suggestions follow actual gate and do not manufacture progress',()=>{
 for(const locale of locs)for(const personaId of PUBLIC_COACH_PERSONA_IDS){
  const opening=coachOpeningProgress({personaId,locale,turns:[]})
  const args={personaId,locale,opening}
  const choices=coachWrittenChatSuggestions(args)
  assert.deepEqual(choices.map(x=>x.id),['start','decline'])
  assert.equal(coachOpeningProgress({personaId,locale,turns:[]}).checkmarks.invitation,false)
  assert.equal(coachOpeningProgress({personaId,locale,turns:[choices[0].text]}).checkmarks.invitation,true)
  for(const current of ['name','continuity','focus','feelings','confirmation']){
   const rows=coachWrittenChatSuggestions({...args,opening:{current,completed:false}})
   assert.ok(rows.length>0&&rows.length<=3)
   assert.ok(rows.every(row=>typeof row.text==='string'&&row.text.length<=160))
  }
 }
})
test('suggestions vary by stage and are suppressed in unsafe/pending/declined cases',()=>{
 const base={personaId:'merlin',locale:'ru',opening:{completed:true,current:'complete'},stageIndex:0}
 assert.notDeepEqual(coachWrittenChatSuggestions(base),coachWrittenChatSuggestions({...base,stageIndex:3}))
 assert.notDeepEqual(coachWrittenChatSuggestions(base),coachWrittenChatSuggestions({...base,personaId:'genie'}))
 for(const extra of [{blocked:true},{opening:{declined:true}},{opening:{pendingNameCorrection:true}},{lastTurn:{unanswered:true}},{lastTurn:{interrupted:true}},{lastTurn:{mode:'safety'}},{lastTurn:{mode:'boundary'}}])assert.deepEqual(coachWrittenChatSuggestions({...base,...extra}),[])
})
test('real channel entry and optional UI preserve send, recovery and purchase boundaries',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const host=read('components/my-coach-live-dialogue.jsx'),css=read('components/my-coach-live-dialogue.module.css'),ui=read('components/my-coach-written-chat-assist.jsx'),prompt=read('lib/coaching/conversational-persona.mjs')
 assert.match(host,/writtenChatEntry&&!exactChannelDraftId&&<CoachWrittenChatWelcome/)
 assert.match(host,/writtenChatEntry&&!restoredDraft&&!exactChannelDraftId/)
 assert.match(host,/onDraft=\{text=>\{setDraft\(previous=>previous.trim\(\)\?previous:text\)/)
 assert.match(ui,/onClick=\{\(\)=>onDraft\(item.text\)\}/)
 assert.doesNotMatch(ui,/fetch\(|sendMessage\(|localStorage|sessionStorage|charge\(/)
 assert.match(ui,/onClick=\{onNavigate\}/)
 assert.match(css,/data-coach-greeting-stage="introduction"\] > \[data-coach-open-written-chat\]/)
 assert.match(css,/\.root\[data-my-coach-immersive-session\]:has\(> \[data-my-coach-greeting-gate\] \[data-coach-native-entry-panel\] \[data-native-hero-back\]\) > \[data-coach-open-written-chat\]\{\s*display:none!important;/)
 assert.match(css,/data-coach-greeting-stage="introduction"\] > \[data-coach-channel-entry\]/)
 assert.match(prompt,/geminiText\?\[coachWrittenChatInstruction\(persona.personaId,input.locale,input.courseSessionId\)\]/)
})
