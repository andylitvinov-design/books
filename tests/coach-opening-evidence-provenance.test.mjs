import test from 'node:test'
import assert from 'node:assert/strict'
import {coachOpeningQuestion,coachOpeningProgress,coachNameCorrectionQuestion,coachOpeningFocusExchange,coachOpeningUserHistory} from '../lib/coaching/coach-opening-protocol.mjs'
import {coachOpeningTurn} from '../lib/coaching/coach-opening-entry.mjs'
const flags=[{interrupted:true},{rejected:true},{final:false},{privateGreetingPrefix:true},{requestedSavedContext:true},{interim:true},{unanswered:true},{recognitionUncertain:true}]
const samples=[['en','Yes','Maya','goal','I feel tired','No'],['ru','Да','Анна','цель','Я чувствую усталость','Нет'],['es','Sí','María','meta','Me siento cansada','No']]
const user=(content,meta={})=>({role:'user',content,...meta})
const assistant=(content,meta={})=>({role:'assistant',content,...meta})
for(const [locale,yes,name,focus,feel,no] of samples)test('opening provenance cannot falsely advance '+locale,()=>{
 const q=(gate,m)=>assistant(coachOpeningQuestion('mira',gate,locale),m),p=turns=>coachOpeningProgress({locale,personaId:'mira',turns})
 const start=[q('invitation'),user(yes)], nameTurns=[...start,q('name'),user(name),assistant(coachNameCorrectionQuestion(name,locale))],confirmed=[...nameTurns,user(yes)],focused=[...confirmed,q('focus'),user(focus)],felt=[...focused,q('feelings'),user(feel)]
 for(const meta of flags){
  assert.equal(p([q('invitation'),user(yes,meta)]).checkmarks.invitation,false,JSON.stringify(meta))
  assert.equal(p([...start,q('name'),user(name,meta)]).checkmarks.name,false)
  assert.equal(p([...nameTurns,user(yes,meta)]).checkmarks.name,false)
  assert.equal(p([...confirmed,q('focus'),user(focus,meta)]).checkmarks.focus,false)
  assert.equal(p([...focused,q('feelings'),user(feel,meta)]).checkmarks.feelings,false)
  assert.equal(p([...felt,q('confirmation'),user(yes,meta)]).checkmarks.confirmation,false)
  assert.equal(p([...start,q('name',meta),user(name)]).checkmarks.name,false)
  assert.equal(p([...start,q('name'),user(name),assistant(coachNameCorrectionQuestion(name,locale),meta),user(yes)]).checkmarks.name,false)
  assert.equal(coachOpeningFocusExchange([q('focus',meta)],focus),'')
 }
 assert.equal(p([...felt,q('confirmation'),user(yes)]).completed,true)
 // Clear independent refusal is still honored, even on an incomplete invitation.
 assert.equal(p([q('invitation',{interrupted:true}),user(no)]).declined,true)
})
test('invalid early name question does not bypass the later valid identity echo',()=>{
 const q=(g,m)=>assistant(coachOpeningQuestion('mira',g,'en'),m)
 const turns=[q('name',{rejected:true}),user('Maya'),q('invitation'),user('Yes')]
 const p=coachOpeningProgress({turns,locale:'en',personaId:'mira'})
 assert.equal(p.checkmarks.invitation,true);assert.equal(p.checkmarks.name,false)
})

test('legacy fallback filters negative provenance before projecting text',()=>{
 const rows=[...flags.map(f=>user('Yes',f)),assistant('Yes'),user('Maya',{final:true})];assert.deepEqual(coachOpeningUserHistory(rows),['Maya']);
 for(const f of flags){const r=coachOpeningTurn({locale:'en',turns:[user('Yes',f)],message:'Maya'},'mira');assert.equal(r.openingProgress.checkmarks.invitation,false);assert.equal(r.openingProgress.checkmarks.name,false)}
})
test('actual scenario-first director cannot use rejected historical invitation to unlock course',async()=>{
 const {normalizeGenerativeCoachInput}=await import('../lib/coaching/generative-persona.mjs')
 const {coachSessionDirective}=await import('../lib/coaching/coach-session-director.mjs')
 const goodHistory=['Yes','Maya','goal','I feel tired'].map(content=>user(content))
 const {input,persona}=normalizeGenerativeCoachInput({personaId:'mira',locale:'en',consent:true,message:'Yes',turns:goodHistory,courseSessionId:'clarity_day_1'})
 const good=coachSessionDirective(input,persona)
 assert.equal(good.courseScenarioFirst,true)
 assert.equal(good.courseScenarioActive,true)
 const bad=coachSessionDirective({...input,turns:[user('Yes',{rejected:true}),...goodHistory.slice(1)]},persona)
 assert.equal(bad.courseScenarioActive,false)
})
