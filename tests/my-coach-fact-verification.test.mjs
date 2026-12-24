import test from 'node:test'
import assert from 'node:assert/strict'
import {acquaintanceRecoveryChoices,beginPrivateCoachRecallSpeech,beginPrivateCoachSalutation,privateCoachRecoveryText} from '../lib/coaching/coach-private-greeting.mjs'
import {coachOpeningProgress,coachSessionOpeningLine,coachSessionNameSalutation,COACH_OPENING_PUBLIC_IDS,coachExplicitNameCorrection,coachNameCorrectionDecision} from '../lib/coaching/coach-opening-protocol.mjs'
import {coachSessionStateView} from '../lib/coaching/coach-session-state-view.mjs'
import {coachConfirmedEvidence} from '../lib/coaching/director-evidence.mjs'
import {coachProfileProgress,coachProfileScorePair} from '../lib/coaching/coach-profile-intake.mjs'
import {buildCoachProfileAudit,coachProfileReviewProgress} from '../lib/coaching/coach-profile-review.mjs'
import {coachInformationChecklist} from '../lib/coaching/coach-information-checklist.mjs'
import {coachSessionCard} from '../lib/coaching/coach-session-card.mjs'
import {verifyCoachSemanticHint} from '../lib/coaching/semantic-evidence.mjs'
const user=content=>({role:'user',content})
for(const [locale,yes,badConsent,name,focus,feeling,repair,quoted,goal] of [
 ['en','Yes','Yes, but not now','Alex','goal','I feel calm','Say again','My friend said: I want to quit.','I want to improve my relationships.'],
 ['ru','Да','Да, но не хочу','Анна','цель','спокойно','Повторите','Моя подруга сказала: я хочу уволиться.','Я хочу улучшить отношения.'],
 ['es','Sí','Sí, pero no','María','meta','me siento bien','Otra vez','Mi amiga dijo: quiero renunciar.','Quiero mejorar mis relaciones.']
]){
 test(locale+': ambiguous opening answers and reported speech never confirm client facts',()=>{
  const get=turns=>coachOpeningProgress({locale,turns})
  assert.equal(get([badConsent]).checkmarks.invitation,false)
  assert.equal(get([yes,name+'?']).current,'name')
  assert.equal(get([yes,quoted]).current,'name')
  assert.equal(get([yes,name,focus,repair]).current,'feelings')
  assert.equal(get([yes,name,focus,yes]).current,'feelings')
  assert.equal(get([yes,name,focus,feeling,badConsent]).completed,false)
  assert.equal(get([yes,name,focus,feeling,yes]).completed,true)
  for(const message of [quoted,goal+'?']){
   assert.equal(coachConfirmedEvidence({locale,message}).goalRestated,false)
   assert.equal(coachSessionCard({locale,message}).workingTopicQuote,null)
   assert.equal(coachSessionStateView({locale,turns:[user(message)]}).factStatus.topic,'not_explored')
   assert.equal(coachInformationChecklist([user(message)]).find(x=>x.key==='goal').factStatus,'not_explored')
   assert.equal(verifyCoachSemanticHint({kind:'goal_focus',quote:message},message),null)
  }
  assert.equal(coachSessionStateView({locale,turns:[user(goal)]}).factStatus.topic,'needs_confirmation')
  assert.equal(coachProfileProgress({locale,turns:['3 8?','0 8']}).ratings[0].current,0)
 })
}
test('saved identity is confirmed without turning Correct into a name, and explicit corrections preserve opening length',()=>{
 const o={locale:'en',allowPrior:true,priorSession:{name:'Mary',topic:'Work'}}
 const p=coachOpeningProgress({...o,turns:['Yes','Correct','Continue','goal','I feel calm','Yes']})
 const pending=coachOpeningProgress({...o,turns:['Yes','Correct','Continue','goal','I feel calm','Yes','Actually, my name is Anna']})
 const q=coachOpeningProgress({...o,turns:['Yes','Correct','Continue','goal','I feel calm','Yes','Actually, my name is Anna','Correct']})
 assert.equal(pending.answers.name.value,'Mary')
 assert.equal(pending.pendingNameCorrection.name,'Anna')
 assert.equal(pending.consumedTurns,p.consumedTurns)
 assert.equal(p.answers.name.value,'Mary')
 assert.equal(q.answers.name.value,'Anna')
 assert.equal(q.completed,true)
 assert.equal(q.consumedTurns,p.consumedTurns)
})
test('new questions do not become ratings; old encrypted protocol decoder remains readable',()=>{
 assert.equal(coachProfileScorePair('3 and 8?').current,3)
 const p=coachProfileReviewProgress({audit:buildCoachProfileAudit([]),turns:['3 8?','0 8'],locale:'en'})
 assert.equal(p.updates[0].current,0)
})

test('all public coach personas greet a known client by name in all locales',()=>{
  for(const id of COACH_OPENING_PUBLIC_IDS)for(const locale of ['ru','en','es']){
    assert.ok(coachSessionOpeningLine(id,locale,'Alex').includes('Alex'))
    assert.ok(!coachSessionOpeningLine(id,locale,'').includes('Alex'))
    assert.equal(coachSessionOpeningLine(id,locale,'sad'),coachSessionOpeningLine(id,locale))
  }
})

test('name correction requires separate confirmation and cannot advance focus',()=>{
  const scope={locale:'en',priorSession:{name:'Alex',topic:''},allowPrior:true}
  const pending=coachOpeningProgress({...scope,turns:['yes','yes','Call me Maria']})
  assert.equal(pending.answers.name.value,'Alex')
  assert.equal(pending.pendingNameCorrection.name,'Maria')
  const confirmed=coachOpeningProgress({...scope,turns:['yes','yes','Call me Maria','yes']})
  assert.equal(confirmed.answers.name.value,'Maria')
  assert.equal(confirmed.current,'focus')
  const rejected=coachOpeningProgress({...scope,turns:['yes','yes','Call me Maria','no']})
  assert.equal(rejected.answers.name.value,'Alex')
  assert.equal(rejected.current,'focus')
  assert.equal(coachExplicitNameCorrection('Называйте меня Анна'),'Анна')
  assert.equal(coachNameCorrectionDecision('Верно'),'confirm')
  assert.equal(coachNameCorrectionDecision('maybe'),'pending')
})

test('private Live salutation speaks only a matching local device voice, and cancellation settles',async()=>{
 const sent=[],timers=new Map();let cancelled=0,serial=0
 const schedule=(fn)=>{timers.set(++serial,fn);return serial},clear=id=>timers.delete(id)
 const synthesis={getVoices:()=>[{lang:'ru-RU',localService:false},{lang:'en-US',localService:true},{lang:'ru-RU',localService:true}],speak:u=>sent.push(u),cancel:()=>cancelled++}
 const options={text:coachSessionNameSalutation('Анна','ru'),locale:'ru',synthesis,Utterance:class{constructor(text){this.text=text}},schedule,clear}
 const first=beginPrivateCoachSalutation(options)
 assert.equal(sent[0].text,'Здравствуйте, Анна.')
 assert.equal(sent[0].voice.localService,true)
 assert.equal(sent[0].voice.lang,'ru-RU')
 sent[0].onend()
 assert.equal(await first.done,'spoken')
 assert.equal(timers.size,0)
 first.cancel();assert.equal(cancelled,0)
 const second=beginPrivateCoachSalutation(options)
 second.cancel();second.cancel()
 assert.equal(await second.done,'text')
 assert.equal(cancelled,1);assert.equal(timers.size,0)
 const noLocal=beginPrivateCoachSalutation({...options,synthesis:{...synthesis,getVoices:()=>[{lang:'ru-RU',localService:false}]}})
 assert.equal(await noLocal.done,'text')
 const muted=beginPrivateCoachSalutation({...options,muted:true})
 assert.equal(await muted.done,'text')
 assert.equal(sent.length,2)
})

test('a silent local greeting is cancelled before capture, but speech in progress keeps its full window',async()=>{
 for(const entryRecall of [false,true]){
  const timers=new Map(),events=[]
  let utterance
  const synthesis={getVoices:()=>[{localService:true,lang:'es-ES'}],
   speak:u=>{utterance=u;events.push('queued')},cancel:()=>events.push('cancel')}
  const options={text:'Hola.',locale:'es',entryRecall,synthesis,Utterance:class{},
   schedule:(fn,ms)=>{timers.set(ms,fn);return ms},clear:ms=>timers.delete(ms)}
  const stalled=beginPrivateCoachSalutation(options)
  const limit=Math.min(...timers.keys())
  assert.ok(limit>0&&limit<1000)
  timers.get(limit)()
  assert.equal(await stalled.done,'text')
  stalled.cancel()
  assert.deepEqual(events,['queued','cancel'])
  assert.equal(timers.size,0)
  assert.equal(utterance.onstart,null)
  for(const state of ['speaking','pending','paused']){
   const busy=beginPrivateCoachSalutation({...options,synthesis:{...synthesis,[state]:true}})
   assert.equal(await busy.done,'text')
   assert.deepEqual(events,['queued','cancel'])
  }
  for(const startEvent of [true,false]){
   const active=beginPrivateCoachSalutation(options)
   const late=timers.get(limit)
   if(startEvent)utterance.onstart()
   else synthesis.speaking=true
   late()
   assert.equal(events.filter(e=>e==='cancel').length,1)
   assert.ok(timers.has(entryRecall?20000:6500))
   utterance.onend()
   assert.equal(await active.done,'spoken')
   assert.equal(timers.size,0)
   synthesis.speaking=false
  }
  const archive=beginPrivateCoachRecallSpeech(options)
  assert.deepEqual([...timers.keys()],[120000])
  archive.cancel()
 }
})

import {coachProtocolSessionControlUtterance,coachProtocolEvidenceVeto} from '../lib/coaching/coach-protocol-relevance.mjs'
test('owner incident: interface commands never become life facts or an opening refusal',()=>{
 for(const message of ['No, I want to check protocol of the session.','I want to check the protocol',"I didn't find an answer for the session today.",'Нет, я хочу проверить протокол сессии','No, quiero ver el protocolo de la sesión']){
  assert.equal(coachProtocolSessionControlUtterance(message),true,message)
  assert.equal(coachProtocolEvidenceVeto(message),true)
  assert.equal(coachProtocolEvidenceVeto(message,{historicalReview:true}),false)
  const opening=coachOpeningProgress({turns:[message],locale:'en'})
  assert.equal(opening.declined,false)
  assert.equal(opening.current,'invitation')
 }
 assert.equal(coachProtocolEvidenceVeto('My problem is money.'),false)
 assert.equal(coachOpeningProgress({turns:['No.']}).declined,true)
 for(const word of ['sad','Sad','happy','triste','грустно']){
  const p=coachOpeningProgress({turns:['Yes',word]})
  assert.equal(p.current,'name')
  assert.equal(p.answers.name,undefined)
 }
 assert.equal(coachOpeningProgress({turns:['Yes','Call me Happy']}).answers.name.value,'Happy')
})

test('S00 speaks the approved recovery facts, stopping point and decision in schedule order',async()=>{
 const speech=await import('../lib/coaching/coach-private-greeting.mjs')
 assert.equal(typeof speech.privateCoachRecoveryText,'function')
 const decisions={
  en:'Would you like to start over or continue where we left off?',
  ru:'Начнём заново или продолжим с того места, где остановились?',
  es:'¿Empezamos de nuevo o continuamos donde lo dejamos?',
 }
 for(const [locale,decision] of Object.entries(decisions)){
  const result=speech.privateCoachRecoveryText({locale,facts:['Last confirmed fact'],pendingQuestion:'Exact pending question?'})
  assert.equal(result.decision,decision)
  assert.ok(result.speech.indexOf('Last confirmed fact')>=0)
  assert.ok(result.speech.indexOf('Last confirmed fact')<result.speech.indexOf('Exact pending question?'))
  assert.ok(result.speech.endsWith(decision))
  assert.ok(!speech.privateCoachRecoveryText({locale}).speech.includes('undefined'))
  const continueOnly=speech.privateCoachRecoveryText({locale,canRestart:false,pendingQuestion:'Exact pending question?'})
  assert.notEqual(continueOnly.decision,decision)
  assert.ok(continueOnly.speech.includes('Exact pending question?'))
 }
})

test('the first-party handoff recap uses the previous coach, device calendar, confirmed evidence and server remainder',()=>{
 for(const [locale,salutation,minutes] of [['en','Hello, Anna.','minutes'],['ru','Здравствуйте, Анна.','минут'],['es','Hola, Ana.','minutos']]){
  const previousMeetingAt='2026-11-29T02:15:00.000Z'
  const recap=privateCoachRecoveryText({locale,salutation,previousMeetingAt,previousCoachName:'Mira',
   elapsedSeconds:420,remainingSeconds:780,pendingQuestion:'Priority?',facts:['one','two','three','four']})
  const expectedDate=new Intl.DateTimeFormat(locale,{dateStyle:'long'}).format(new Date(previousMeetingAt))
  assert.ok(recap.context.includes(expectedDate))
  assert.ok(recap.context.startsWith(salutation))
  assert.ok(recap.context.includes('Mira'))
  assert.ok(recap.time.includes('7 '+minutes))
  assert.ok(recap.time.includes('13 '+minutes))
  assert.deepEqual(recap.confirmed,['one','two','three'])
  assert.ok(!recap.speech.includes('four'))
  assert.ok(recap.speech.indexOf('Priority?')<recap.speech.indexOf(recap.time))
  assert.ok(recap.speech.includes(recap.review))
  assert.equal(privateCoachRecoveryText({locale,elapsedSeconds:420,remainingSeconds:null}).time.includes('13'),false)
 }
 const unknown=privateCoachRecoveryText({previousMeetingAt:'yesterday',updatedAt:'2026-11-29T10:00:00Z',elapsedSeconds:null,remainingSeconds:null})
 assert.equal(unknown.context,'')
 assert.equal(unknown.time,'')
 assert.equal(unknown.review,'')
 assert.match(privateCoachRecoveryText({elapsedSeconds:1200,remainingSeconds:0}).time,/0 seconds/u)
 assert.match(privateCoachRecoveryText({elapsedSeconds:425}).time,/recorded duration: 7 minutes 5 seconds/u)
})

test('S00 distinguishes a new introduction with a retained profile from a resumable encounter',()=>{
 const labels={
  en:['Use my saved profile','Start fresh','new introduction'],
  ru:['Использовать мой профиль','С чистого листа','нового знакомства'],
  es:['Usar mi perfil guardado','Empezar de cero','nueva presentación'],
 }
 for(const [locale,[reuse,fresh,decision]] of Object.entries(labels)){
  const modes=['continue','restart']
  const next=acquaintanceRecoveryChoices({modes,remainingSeconds:0},locale)
  assert.deepEqual(next,{nextEncounter:true,choices:[{id:'continue',label:reuse},{id:'restart',label:fresh}]})
  const recap=privateCoachRecoveryText({locale,nextEncounter:next.nextEncounter,facts:['Reviewed fact']})
  assert.ok(recap.decision.includes(decision))
  assert.ok(recap.speech.includes('Reviewed fact'))
  assert.equal(recap.time,'')
  const active=acquaintanceRecoveryChoices({modes,remainingSeconds:65},locale)
  assert.equal(active.nextEncounter,false)
  assert.notEqual(active.choices[0].label,reuse)
  assert.notEqual(privateCoachRecoveryText({locale}).decision,recap.decision)
  for(const permitted of [['start'],['restart']]){
   const restricted=acquaintanceRecoveryChoices({modes:permitted,remainingSeconds:0},locale)
   assert.equal(restricted.nextEncounter,false)
   assert.deepEqual(restricted.choices.map(row=>row.id),permitted)
  }
 }
})

test('S00 renders the trusted interval since the previous meeting separately from consumed session time',()=>{
 const previousMeetingAt='2026-11-29T02:15:00.000Z'
 for(const locale of ['en','ru','es']){
  for(const [seconds,amount,unit] of [[0,0,'second'],[120,2,'minute'],[86399,23,'hour'],[86400,1,'day']]){
   const recap=privateCoachRecoveryText({locale,previousMeetingAt,secondsSincePreviousMeeting:seconds,
    elapsedSeconds:420,remainingSeconds:780})
   const interval=new Intl.RelativeTimeFormat(locale).format(-amount,unit)
   assert.ok(recap.context.includes(interval))
   assert.ok(recap.speech.includes(interval))
   assert.ok(recap.time.includes('13'))
  }
  const dateOnly=new Intl.DateTimeFormat(locale,{dateStyle:'long'}).format(new Date(previousMeetingAt))
  for(const bad of [null,-1,NaN]){
   const recap=privateCoachRecoveryText({locale,previousMeetingAt,secondsSincePreviousMeeting:bad})
   assert.ok(recap.context.includes(dateOnly))
   assert.ok(!recap.context.includes('('))
  }
  assert.equal(privateCoachRecoveryText({locale,secondsSincePreviousMeeting:86400}).context,'')
 }
})

test('S00 accepts only an explicit available command in the current language',async()=>{
 const {coachRecoveryCommand}=await import('../lib/coaching/coach-private-greeting.mjs')
 assert.equal(typeof coachRecoveryCommand,'function')
 const choices=['continue','restart']
 for(const [locale,resume,restart,ambiguous,denied] of [
  ['en','Continue where we left off.','START OVER!','Continue or restart','Do not restart'],
  ['ru','Давай продолжим.','Начнём заново!','Продолжить или начать заново','Не продолжать'],
  ['es','¡Continuemos!','Empezar de nuevo.','Continuar o reiniciar','No reiniciar'],
 ]){
  assert.equal(coachRecoveryCommand(resume,locale,choices),'continue')
  assert.equal(coachRecoveryCommand(restart,locale,choices),'restart')
  assert.equal(coachRecoveryCommand(restart,locale,['continue']),null)
  assert.equal(coachRecoveryCommand(ambiguous,locale,choices),null)
  assert.equal(coachRecoveryCommand(denied,locale,choices),null)
 }
 assert.equal(coachRecoveryCommand('Continue my session','en',choices),'continue')
 assert.equal(coachRecoveryCommand('Продолжить сессию','ru',choices),'continue')
 assert.equal(coachRecoveryCommand('Reiniciar sesión','es',choices),'restart')
 assert.equal(coachRecoveryCommand('continue','es',choices),null)
 assert.equal(coachRecoveryCommand('restart','en',['start']),null)
})

test('S00 microphone requires browser-enforced installed local recognition',async()=>{
 const {localCoachRecognitionAvailable,createLocalCoachRecognition}=await import('../lib/coaching/coach-private-greeting.mjs')
 assert.equal(typeof localCoachRecognitionAvailable,'function')
 const options=[]
 class LocalRecognition{
  static available(input){options.push(input);return 'available'}
  get processLocally(){return this.local}
  set processLocally(value){this.local=value}
  start(){assert.fail('creation must not start capture')}
  abort(){}
 }
 class RemoteRecognition{
  static available(){assert.fail('unsupported browser must not be probed')}
  start(){assert.fail('remote microphone must not be used')}
 }
 assert.equal(await localCoachRecognitionAvailable(RemoteRecognition,'en'),false)
 assert.equal(createLocalCoachRecognition(RemoteRecognition,'en'),null)
 assert.equal(await localCoachRecognitionAvailable(LocalRecognition,'es'),true)
 assert.deepEqual(options,[{langs:['es-ES'],processLocally:true}])
 const local=createLocalCoachRecognition(LocalRecognition,'es')
 assert.equal(local.processLocally,true)
 assert.equal(local.lang,'es-ES')
 assert.equal(local.continuous,false)
 assert.equal(local.interimResults,false)
 LocalRecognition.available=()=> 'downloadable'
 assert.equal(await localCoachRecognitionAvailable(LocalRecognition,'ru'),false)
 LocalRecognition.available=()=>Promise.reject(Error('permission'))
 assert.equal(await localCoachRecognitionAvailable(LocalRecognition,'ru'),false)
})
