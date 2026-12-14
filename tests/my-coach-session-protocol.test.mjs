import {standardScenarioTopic,STANDARD_SCENARIO_TOPICS} from '../lib/coaching/standard-scenario-public.mjs'
import './ordinary-session-intelligence.test.mjs'
import './express-analysis-intake.test.mjs'
import './express-analysis-voice.test.mjs'
import './express-analysis-messenger.test.mjs'
import './coach-chat-protocol-cards.test.mjs'
import './protocol-coverage.test.mjs'
import './coach-draft-clock.test.mjs'
import './coach-profile-intake.test.mjs'
import './coach-profile-review.test.mjs'
import {resolveClarityDialogueRelease} from '../lib/coaching/clarity-scenario-releases.mjs'
import './clarity-scenario-releases.test.mjs'
import {COACH_COURSE_FIELD_REVIEW_VERSION} from '../lib/coaching/coach-course-protocol-schema.mjs'
import './coach-acquaintance.test.mjs'
import './coach-acquaintance-reaction.test.mjs'
import './coach-acquaintance-live-wiring.test.mjs'
import './acquaintance-course-voice.test.mjs'
import './coach-early-contact.test.mjs'
import './my-coach-speech-amendments.test.mjs'
import './my-coach-speech-evidence.test.mjs'
import './my-coach-speech-review.test.mjs'
import './coach-private-recall.test.mjs'
import './my-coach-private-entry-context.test.mjs'
import './goal-session-scenarios.test.mjs'
import './my-coach-session-stage-view.test.mjs'
import {coachCourseProtocolSchema,coachCourseCheckpointGuidance,coachCourseProtocolGuidance,coachCourseProtocolRows,appendCoachCourseFieldReview,normalizeCoachCourseFieldReview} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {geminiLiveThematicCheckpointGuidance} from '../lib/coaching/gemini-live-free.mjs'
import {normalizeMyCoachDraft} from '../lib/personal-coaching/protocol-draft.mjs'
import {COACH_COURSE_SESSIONS,COACH_PROGRAM_SESSIONS,coachCourseLiveInstruction} from '../lib/coaching/coach-course-journey.mjs'
import test from 'node:test'
import './coach-session-contract.test.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coachProtocolControlUtterance,COACH_PROTOCOL_VERIFICATION_INSTRUCTION} from '../lib/coaching/coach-protocol-relevance.mjs'
import {coachSessionCard} from '../lib/coaching/coach-session-card.mjs'
import {coachConfirmedEvidence} from '../lib/coaching/director-evidence.mjs'
import {verifyCoachSemanticHint} from '../lib/coaching/semantic-evidence.mjs'
import {normalizeMyCoachProtocol,myCoachProtocolPdfOptions,MY_COACH_PROTOCOL_MAX_TURNS,MY_COACH_PROTOCOL_MAX_CHARS,MY_COACH_PROTOCOL_MAX_TURN_CHARS} from '../lib/personal-coaching/session-protocol.mjs'
import {coachInformationChecklist,COACH_INFORMATION_KEYS} from '../lib/coaching/coach-information-checklist.mjs'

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
test('archived Clarity protocol and transcript review preserve the selected release after a timing update',()=>{
 const prior='clarity-20261129-contact'
 for(const courseSessionId of ['clarity_day_1','clarity_day_2','clarity_day_3']){
  const old=resolveClarityDialogueRelease(courseSessionId,prior)
  const current=resolveClarityDialogueRelease(courseSessionId)
  for(const release of [old,current]){
   const courseFieldReview={courseSessionId,version:release.reviewVersion+'-transcript',events:[]}
   const protocol={...sample(),courseSessionId,dialogueRelease:release.id,courseScenarioVersion:release.scenarioVersion,courseFieldReview}
   const archive=normalizeMyCoachProtocol(protocol)
   assert.equal(archive.dialogueRelease,release.id)
   assert.equal(archive.courseScenarioVersion,release.scenarioVersion)
   assert.deepEqual(archive.courseFieldReview,courseFieldReview)
   assert.throws(()=>normalizeMyCoachProtocol({...protocol,dialogueRelease:release.id===prior?current.id:prior}),/CLARITY_PROTOCOL_VERSION_INVALID/)
  }
 }
})

test('protocol captures every completed visible user/coach exchange in order',()=>{
  const result=normalizeMyCoachProtocol(sample())
  assert.equal(result.turns.length,4)
  assert.equal(result.goal,'Разобраться в целях')
  assert.equal(result.clientSummary,'Мне стало яснее, что нужна поддержка.')
  assert.equal(result.clientNextStep,'Обсудить нагрузку с коллегой.')
  assert.deepEqual(result.turns.map(turn=>turn.role),['user','assistant','user','assistant'])
  assert.deepEqual(result.turns.map(turn=>turn.content),sample().turns.map(turn=>turn.content))
  const all=JSON.stringify(result)
  assert.equal(all.includes('hidden reasoning'),false)
  assert.equal(all.includes('secret.wav'),false)
  assert.equal(all.includes('not-for-report'),false)
  assert.equal(all.includes('audioUrl'),false)
})
test('Russian/English/Spanish print projections preserve both voices and label suggestions as unconfirmed',()=>{
  for(const lang of ['ru','en','es']){
    const options=myCoachProtocolPdfOptions({...sample(),locale:lang},{locale:lang==='ru'?'es':'ru'})
    assert.equal(options.locale,lang)
    assert.equal(options.entryKind,'dialogue')
    assert.equal(options.entries.length,2)
    assert.match(options.entries[0].question,/хочу понять/)
    assert.match(options.entries[0].answer,/Что вам сейчас важнее всего/)
    assert.match(options.entries[0].reflection,/поговорить с коллегой/)
    assert.match(options.entries[1].answer,/Как вы могли бы об этом попросить/)
    assert.equal(options.actionPlan,'')
    assert.equal(options.clientReflection,'Мне стало яснее, что нужна поддержка.')
    assert.equal(options.clientNextStep,'Обсудить нагрузку с коллегой.')
    assert.ok(options.protocolNote)
  }
})
test('interrupted coach replies stay visible but are marked as not necessarily heard',()=>{
  const sampleSession=sample()
  sampleSession.turns[1].interrupted=true
  const normalized=normalizeMyCoachProtocol(sampleSession)
  assert.equal(normalized.turns[1].interrupted,true)
  assert.match(myCoachProtocolPdfOptions(normalized,{locale:'ru'}).entries[0].reflection,/перебит/)
})
test('no fake confirmed commitment, scores or hidden vendor metadata is copied into the PDF',()=>{
  const options=myCoachProtocolPdfOptions(sample())
  const text=JSON.stringify(options)
  assert.doesNotMatch(text,/hidden reasoning|secret.wav|not-for-report/)
  assert.equal(options.entries.some(x=>x.reflection?.includes('Возможный шаг')),true)
  assert.equal(options.actionPlan,'')
})
test('strict role ordering, nonempty content, and valid end time required',()=>{
  assert.throws(()=>normalizeMyCoachProtocol({...sample(),turns:[]}),/MY_COACH_PROTOCOL_INVALID/)
  assert.throws(()=>normalizeMyCoachProtocol({...sample(),turns:sample().turns.slice(0,3)}),/MY_COACH_PROTOCOL_INVALID/)
  const outOfOrder=sample();outOfOrder.turns[1].role='user'
  assert.throws(()=>normalizeMyCoachProtocol(outOfOrder),/MY_COACH_PROTOCOL_INVALID/)
  const empty=sample();empty.turns[0].content='  '
  assert.throws(()=>normalizeMyCoachProtocol(empty),/MY_COACH_PROTOCOL_INVALID/)
  assert.throws(()=>normalizeMyCoachProtocol({...sample(),completedAt:'2026-11-18T11:00:00Z'}),/MY_COACH_PROTOCOL_INVALID/)
})
test('hard caps prevent oversized transcripts and invented fields',()=>{
  const tooMany=sample()
  tooMany.turns=Array.from({length:MY_COACH_PROTOCOL_MAX_TURNS+2},(_,i)=>({
    role:i%2===0?'user':'assistant',content:'Hello'
  }))
  assert.throws(()=>normalizeMyCoachProtocol(tooMany),/MY_COACH_PROTOCOL_INVALID/)
  const control=sample();control.turns[0].content='Bad\u0001data'
  assert.throws(()=>normalizeMyCoachProtocol(control),/MY_COACH_PROTOCOL_INVALID/)
  const large=sample();large.turns[0].content='a'.repeat(MY_COACH_PROTOCOL_MAX_TURN_CHARS+1)
  assert.throws(()=>normalizeMyCoachProtocol(large),/MY_COACH_PROTOCOL_INVALID/)
  const unknown=sample();unknown.personaId='untrusted-model-provider'
  assert.throws(()=>normalizeMyCoachProtocol(unknown),/MY_COACH_PROTOCOL_INVALID/)
})
test('saving requires explicit consent; GET validates the serving host and owner authorization',()=>{
  const route=readFileSync(new URL('../app/api/app/my-coach/protocol/route.js',import.meta.url),'utf8')
  const service=readFileSync(new URL('../lib/app/personal-coaching.js',import.meta.url),'utf8')
  assert.match(route,/requireSameOrigin\(request,config\)/)
  assert.match(route,/requestOrigin\(request,config\)/)
  assert.match(route,/await auth\.verified\(\)/)
  assert.match(service,/input\.consent!==true/)
  assert.match(service,/seal\(envelope,sealContext\(actor\),config\)/)
  assert.match(service,/revision=revision\+1/)
})
test('the main voice session opens a closing menu and retains explicit review with PDF actions',()=>{
  const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
  const archive=readFileSync(new URL('../components/app/my-coaching-plan.jsx',import.meta.url),'utf8')
  assert.match(ui,/onClick=\{openHangupMenu\}/)
  assert.match(ui,/onChoice=\{leaveEarlySession\}/)
  assert.match(ui,/if\(earlyExit.completion&&choice==='results'\)\{\s*setProtocolOpen\(true\);setEarlyExit\(null\);return/)
  const leave=ui.slice(ui.indexOf('  async function leaveEarlySession'),ui.indexOf('  function endWithProtocol'))
  assert.doesNotMatch(leave,/saveProtocol\(/)
  assert.match(leave,/if\(!retainPendingClient\(\)\)throw Error\('PENDING_CLIENT'\)/)
  assert.match(leave,/if\(earlyExit\.completion\?!\['daybook','exit','chat'\]\.includes\(choice\):!\['switch','exit'\]\.includes\(choice\)\)throw Error\('INVALID_DESTINATION'\)/)
  assert.match(leave,/if\(choice==='chat'&&!protocolOwnerReady\)throw Error\('CHAT_ACCOUNT_REQUIRED'\)/)
  assert.match(leave,/window\.location\.assign\(choice==='chat'\?channelHref\('written-chat',switchChannelId\):/)
  assert.ok(leave.indexOf("if(!revision)throw Error('DRAFT_NOT_SYNCED')")<leave.indexOf('window.location.assign('))
  assert.match(leave,/autoSaveRef.current&&!protocolSaved&&turnsRef.current.length/)
  assert.match(leave,/await autoSaveQueueRef.current\?\.flush\(\)/)
  assert.match(leave,/if\(!revision\)throw Error\('DRAFT_NOT_SYNCED'\)/)
  assert.match(ui,/data-my-coach-protocol/)
  assert.match(ui,/downloadCoachingSessionPdf/)
  assert.match(ui,/openCoachingSessionPdf/)
  // Starting the session after the first-party storage notice is the owner action;
  // external provider consent and the verified account boundary remain separate.
  assert.doesNotMatch(ui,/protocolConsent|data-coach-autosave-consent/)
  assert.match(ui,/const saveToAccount=Boolean\(protocolOwnerRef\.current\)/)
  assert.match(ui,/autoSaveRef\.current=saveToAccount/)
  assert.match(ui,/setAutoSaveEnabled\(saveToAccount\)/)
  const save=ui.slice(ui.indexOf('  async function saveProtocol(){'),ui.indexOf('  async function closeProtocolToRating(){'))
  assert.match(save,/const owner=protocolOwnerRef\.current/)
  assert.match(save,/if\(!owner\)\{setProtocolError/)
  assert.match(save,/'X-HH-Account-ID':owner/)
  assert.match(save,/action:'save',consent:true,protocol/)
  assert.match(save,/if\(draftRevision===null\|\|draftRevision===undefined\)throw Error\('DRAFT_NOT_SYNCED'\)/)
  const close=ui.slice(ui.indexOf('  async function closeProtocolToRating(){'),ui.indexOf('  async function submitSessionRating(){'))
  // Explicit owner override: Cancel must never publish a final report.
  assert.doesNotMatch(close,/await saveProtocol\(/)
  assert.match(close,/if\(!protocolSaved\)\{[\s\S]*resumeFromProtocol\(\)/)
  const primary=ui.slice(ui.indexOf('data-coach-result-actions'),ui.indexOf('data-coach-result-actions')+1800)
  assert.match(primary,/onClick=\{saveProtocol\}/)
  assert.match(primary,/data-coach-edit-result/)
  assert.match(primary,/onClick=\{closeProtocolToRating\}/)
  assert.match(ui,/MyCoachResultPreview/)
  assert.match(ui,/checked=\{geminiConsent\}/)
  assert.match(ui,/protocolSaveSnapshotRef\.current\|\|currentProtocol\(\)/)
  assert.match(ui,/onClick=\{interceptSessionExit\}/)
  assert.match(archive,/data-my-coach-saved-protocol/)
  assert.match(archive,/deleteProtocol\(protocol\)/)
})

test('checklist reports only client-supplied information in six compact states',()=>{
  const turns=[
    {role:'assistant',content:'Your motivation is very strong. You have a complete action plan.'},
    {role:'user',content:'Я хочу наладить отношения с коллегами и чувствовать себя спокойнее на работе.'},
    {role:'assistant',content:'I suggest you ask a colleague for help.'},
    {role:'user',content:'Мне мешает постоянная нехватка времени и страх отказа, поэтому я часто отступаю.'},
    {role:'user',content:'Для меня важно чувствовать спокойствие и больше уверенности в повседневной жизни.'}
  ]
  const rows=coachInformationChecklist(turns)
  assert.deepEqual(rows.map(row=>row.key),COACH_INFORMATION_KEYS)
  const lookup=Object.fromEntries(rows.map(row=>[row.key,row]))
  assert.equal(lookup.goal.status,'complete')
  assert.equal(lookup.obstacles.status,'complete')
  assert.equal(lookup.motivation.status,'complete')
  assert.equal(lookup.situation.status,'complete')
  assert.equal(lookup.resources.status,'missing')
  assert.equal(lookup.nextSteps.status,'missing')
  assert.ok(!JSON.stringify(rows).includes('I suggest'))
  assert.equal(coachInformationChecklist([],{selectedGoal:'Calm'}).find(x=>x.key==='goal').status,'partial')
})
test('a client topic correction resets old checkmarks and partial evidence is not marked complete',()=>{
  const turns=[
    {role:'user',content:'I want to change jobs because I am exhausted and it is difficult at work right now.'},
    {role:'user',content:'Давайте сменим тему. Теперь мне важно понять отношения с ребёнком.'},
    {role:'user',content:'Я хочу.'}
  ]
  const rows=Object.fromEntries(coachInformationChecklist(turns).map(row=>[row.key,row]))
  assert.equal(rows.goal.status,'partial')
  assert.equal(rows.obstacles.status,'missing')
  assert.equal(rows.situation.status,'missing')
  assert.ok(!JSON.stringify(rows).includes('change jobs'))
})
test('owner mobile design keeps voice controls, back and explicit Insight while overlaying the transcript',()=>{
  const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
  const css=readFileSync(new URL('../components/my-coach-live-dialogue.module.css',import.meta.url),'utf8')
  assert.match(ui,/data-coach-progress-accordion/)
  assert.match(ui,/sessionProgressSummary/)
  assert.match(ui,/data-coach-basic-pro-toggle/)
  assert.match(ui,/data-coach-profile-open/)
  assert.match(ui,/onClick=\{openHangupMenu\}/)
  assert.match(ui,/<PhoneOff size=\{24\}/)
  assert.match(ui,/data-coach-dock-speaker/)
  assert.doesNotMatch(ui,/data-coach-panel=/)
  assert.match(ui,/data-coach-finish-with-protocol/)
  assert.match(ui,/Session Insight/)
  assert.match(ui,/<ArrowLeft size=\{16\}/)
  assert.match(ui,/data-coach-live-wave/)
  assert.match(css,/height:clamp\(320px,47dvh,448px\)/)
  assert.match(css,/\.sessionProgress\[data-coach-progress-accordion\]/)
  assert.match(css,/\.voicePlayNotice\[data-coach-pro-same-tap-disclosure\]/)
  assert.match(ui,/data-coach-pro-same-tap-disclosure/)
  assert.doesNotMatch(ui,/data-coach-experience-consent/)
})
test('PDF prints the provisional key-information map using only the client transcript',()=>{
  const report=myCoachProtocolPdfOptions(sample(),{locale:'ru'})
  assert.match(report.protocolOverview,/Информация по методике/)
  assert.match(report.protocolOverview,/GROW/)
  assert.match(report.protocolOverview,/Цель \/ результат/)
  assert.match(report.protocolOverview,/Я хочу понять/)
  assert.doesNotMatch(report.protocolOverview,/Возможный шаг: поговорить с коллегой/)
})

test('all 80 completed exchanges retain the original client goal and method evidence',()=>{
  const obj=sample()
  obj.turns=Array.from({length:160},(_,i)=>({
    role:i%2===0?'user':'assistant',
    content:i===0?'Я хочу разобраться с карьерой и найти спокойную работу с поддержкой коллег.':
      i%2===0?'Сегодня я рассказываю дополнительную историю.':'Что было дальше?'
  }))
  assert.equal(normalizeMyCoachProtocol(obj).turns.length,160)
  assert.match(coachInformationChecklist(obj.turns).find(x=>x.key==='goal').quote,/разобраться с карьерой/)
  assert.match(myCoachProtocolPdfOptions(obj,{locale:'ru'}).protocolOverview,/разобраться с карьерой/)
})
test('client-only last turn survives in a truthful PDF without a fabricated AI answer',()=>{
  const obj=sample()
  obj.turns.push({role:'user',content:'Я ещё хочу сказать, что мне нужен отдых.',unanswered:true})
  assert.equal(normalizeMyCoachProtocol(obj).turns.at(-1).unanswered,true)
  const report=myCoachProtocolPdfOptions(obj,{locale:'ru'})
  assert.equal(report.entries.length,3)
  assert.match(report.entries.at(-1).question,/нужен отдых/)
  assert.match(report.entries.at(-1).answer,/Ответ ИИ отсутствует/)
  const bad=sample();bad.turns.push({role:'user',content:'An unmarked last turn.'})
  assert.throws(()=>normalizeMyCoachProtocol(bad),/MY_COACH_PROTOCOL_INVALID/)
})
test('method-specific report differs between Merlin, Sofia and Harry',()=>{
  const cases=[['merlin','appreciative_inquiry','удачный опыт'],['sofia','solution_focused','предпочтительное будущее'],['harry','oskar','оценка сейчас']]
  for(const [personaId,methodId,field] of cases){
    const obj=sample();obj.personaId=personaId;obj.methodId=methodId
    assert.match(myCoachProtocolPdfOptions(obj,{locale:'ru'}).protocolOverview.toLowerCase(),new RegExp(field))
  }
  const wrong=sample();wrong.personaId='merlin';wrong.methodId='oskar'
  assert.throws(()=>normalizeMyCoachProtocol(wrong),/MY_COACH_PROTOCOL_INVALID/)
})
test('PDF exports all six fields for each approved secondary coaching method',()=>{
 const cases=[
  ['mira','oskar'],['max','woop'],['sofia','grow'],
  ['alex','grow'],['merlin','grow'],['harry','woop'],
 ]
 for(const [personaId,methodId] of cases){
  const obj=sample();obj.personaId=personaId;obj.methodId=methodId
  const overview=myCoachProtocolPdfOptions(obj,{locale:'ru'}).protocolOverview
  assert.equal(overview.split('\n').length,7,personaId+' '+methodId)
 }
})
test('method overview comes before the dialogue in A4 PDF',()=>{
  const src=readFileSync(new URL('../lib/personal-coaching/session-pdf.js',import.meta.url),'utf8')
  assert.ok(src.indexOf('section(t.information, protocolOverview)')<src.indexOf('paragraph(entryKind ==='))
})
test('Summary preserves pending last utterance, lets user exit and sends method ID',()=>{
  const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
  assert.match(ui,/inFlightClientRef/)
  assert.match(ui,/unanswered:true/)
  assert.match(ui,/if\(protocolOpen\|\|ratingOpen\)return/)
  assert.match(ui,/turn\.unanswered===true/)
  assert.match(ui,/methodId:locked\?\.methodId\|\|restoredMethod\.current\|\|visibleMethodId/)
})

test('live coach logo returns to localized Holistic House home; Back keeps coach selector',()=>{
  const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
  const brand=ui.split('<Link className={styles.sessionBrand} ')[1]?.split('>')[0]
  assert.ok(brand)
  assert.ok(brand.includes("href={'/'+lang}"))
  assert.ok(brand.includes('{...browseProps}'))
  assert.ok(!brand.includes('/coaching/sessions'))
  const back=ui.split('<Link className={styles.chooseCoach} ')[1]?.split('>')[0]
  assert.ok(back?.includes("href={writtenChatEntry?'/'+lang+'/app/messages?section=chats':coachFeedBackHref(lang,goalCoachHref(clarityCoachHref('/'+lang+'/my-coach',clarityDay||clarityCourseDay(selectedCourseId),activeCourseRunId),selectedCourseId),feedOrigin,Boolean("))
  assert.ok(back?.includes('showCoachProfile&&!entryRecoveryVisible&&!expressOpen&&!channelEntry&&!clarityDay&&!courseRunId&&!businessRunId&&!initialBusinessCourseId&&!goalTopic&&!continueAcquaintance&&!restoredDraft'))
  assert.ok(back?.includes('data-coach-feed-back='))
  assert.ok(ui.includes('const activeCourseRunId=restoredCourseRunId||courseRunId'))
  assert.ok(back?.includes('onClick={navigateBackToCoaches}'))
  assert.match(ui,/if\(!protocolSaved&&\(turnsRef\.current\.length>0\|\|speechRef\.current\?\.hasLiveSession\?\.\(\)\)\)\{event\.preventDefault\(\);endWithProtocol\(\)\}/)
})

test('chronological live voice report preserves greeting, consecutive utterances and trailing client words',()=>{
 const obj=sample()
 obj.turnLayout='chronological'
 obj.turns=[
  {role:'assistant',content:'Привет!'},
  {role:'user',content:'Моя цель — развитие бизнеса.'},
  {role:'user',content:'Хочу больше времени на отдых.'},
  {role:'assistant',content:'Уточним',interrupted:true},
  {role:'user',content:'И ещё один момент.'},
 ]
 const normalized=normalizeMyCoachProtocol(obj)
 assert.equal(normalized.turnLayout,'chronological')
 assert.deepEqual(normalized.turns.map(x=>x.content),obj.turns.map(x=>x.content))
 assert.equal(normalized.turns.at(-1).unanswered,true)
 const options=myCoachProtocolPdfOptions(normalized)
 assert.equal(options.entries.length,5)
 assert.match(options.entries[0].answer,/Привет/)
 assert.match(options.entries[2].question,/отдых/)
 assert.match(options.entries[3].reflection,/перебит/)
 assert.match(options.entries[4].answer,/Ответ ИИ отсутствует/)
 const pdf=readFileSync(new URL('../lib/personal-coaching/session-pdf.js',import.meta.url),'utf8')
 assert.match(pdf,/!question && !\(dialogue && actualAnswer\)/)
 assert.match(pdf,/actualAnswer \|\| \(dialogue \? '' : t.skipped\)/)
})
test('profile numbers must match a real client utterance and not the coach inference',()=>{
 const obj=sample()
 obj.turns=[{role:'user',content:'Сейчас 3, хочу 7'},{role:'assistant',content:'Понял.'}]
 obj.profileCheckin={version:'hh-coach-profile-intake-v1',completed:false,ratings:[
  {axis:'anchor',kind:'rated',current:3,desired:7,quote:'Сейчас 3, хочу 7'}
 ]}
 assert.equal(normalizeMyCoachProtocol(obj).profileCheckin.ratings[0].desired,7)
 obj.profileCheckin.ratings[0].desired=9
 assert.throws(()=>normalizeMyCoachProtocol(obj),/MY_COACH_PROTOCOL_INVALID/)
 obj.profileCheckin.ratings[0].desired=7
 obj.turns[0].content='Пока не знаю.'
 obj.turns[1].content='Сейчас 3, хочу 7'
 assert.throws(()=>normalizeMyCoachProtocol(obj),/MY_COACH_PROTOCOL_INVALID/)
})
test('live protocol does not silently discard old turns or limit profile evidence to opening',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const live=ui.slice(ui.indexOf('function appendLiveTranscript'),ui.indexOf('function markCoachSpeechInterrupted'))
 assert.ok(live.includes('const next=[...turnsRef.current,entry]'))
 assert.ok(!live.includes('slice(-96)'))
 assert.match(ui,/profileHistory=profileEvidence.slice\(openingProgress.consumedTurns\)/)
 assert.match(ui,/turnLayout:'chronological'/)
})

test('a single spoken pair cannot be copied into several profile axes',()=>{
 const obj=sample()
 obj.turns=[{role:'user',content:'3 и 7'},{role:'assistant',content:'Следующая сфера.'}]
 obj.profileCheckin={version:'hh-coach-profile-intake-v1',completed:false,ratings:[
  {axis:'anchor',kind:'rated',current:3,desired:7,quote:'3 и 7'},
  {axis:'connection',kind:'rated',current:3,desired:7,quote:'3 и 7'}
 ]}
 assert.throws(()=>normalizeMyCoachProtocol(obj),/MY_COACH_PROTOCOL_INVALID/)
 obj.turns.push({role:'user',content:'3 и 7'},{role:'assistant',content:'Спасибо.'})
 assert.equal(normalizeMyCoachProtocol(obj).profileCheckin.ratings.length,2)
})
test('saved protocol cannot be rebound to a different signed-in account',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const route=readFileSync(new URL('../app/api/app/my-coach/protocol/route.js',import.meta.url),'utf8')
 assert.match(ui,/if\(!active\|\|turnsRef.current.length\|\|protocolStartedRef.current\)return/)
 assert.match(ui,/const owner=protocolOwnerRef.current/)
 assert.match(ui,/'X-HH-Account-ID':owner/)
 assert.match(route,/provided&&provided!==actor.id/)
})


test('speech repair and process instructions never become working goals, semantic hints or confirmed evidence',()=>{
  const invalid=["Say again","Please repeat","I want you to never forget the main goal","Но я хочу, чтобы вы никогда не забывали, цель, основную цель каждого из нас.","Повторите пожалуйста","ещё раз","Quiero que nunca olvides el objetivo","Otra vez","Recuerda mi nombre"]
  const legitimate=["I want to achieve financial freedom","I want to remember my own values","Я хочу улучшить отношения","Я хочу, чтобы вы помогли мне разобраться в цели","Quiero lograr mi meta","Quiero recordar mis valores","I feel afraid today","Моя цель — найти работу"]
  for(const message of invalid)assert.equal(coachProtocolControlUtterance(message),true,message)
  for(const message of legitimate)assert.equal(coachProtocolControlUtterance(message),false,message)
  const message='Но я хочу, чтобы вы никогда не забывали, цель, основную цель каждого из нас.'
  const input={locale:'ru',message,turns:[]}
  assert.equal(coachSessionCard(input).workingTopicQuote,null)
  assert.equal(coachConfirmedEvidence(input).goalRestated,false)
  assert.equal(verifyCoachSemanticHint({kind:'goal_focus',quote:message},message),null)
  assert.equal(coachSessionCard({locale:'ru',message:'Я хочу улучшить отношения',turns:[]}).workingTopicQuote,'Я хочу улучшить отношения')
  assert.equal(coachConfirmedEvidence({locale:'ru',message:'Я хочу улучшить отношения',turns:[]}).goalRestated,true)
  assert.match(COACH_PROTOCOL_VERIFICATION_INSTRUCTION,/ask one specific natural clarifying question/)
  for(const path of ['lib/coaching/conversational-persona.mjs','lib/coaching/gemini-live-free.mjs']){
    const source=readFileSync(new URL('../'+path,import.meta.url),'utf8')
    assert.match(source,/COACH_PROTOCOL_VERIFICATION_INSTRUCTION,/)
  }
})

test('active coach browsing preserves original tab; coach profile pauses voice',()=>{
  const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
  assert.match(ui,/const browseProps=keepCoachTab\?\{target:'_blank',rel:'noopener noreferrer'/)
  const nav=ui.slice(ui.indexOf('  function pauseForNavigation('),ui.indexOf('  function interceptSessionExit('))
  assert.match(nav,/speechRef\.current\?\.pauseSession\?\.\(\)/)
  assert.doesNotMatch(nav,/endWithProtocol|\.stop\?\./)
  const profile=ui.slice(ui.indexOf('  function openCoachProfile('),ui.indexOf('  function toggleComposer('))
  assert.match(profile,/const kept=speechRef\.current\?\.pauseSession\?\.\(\)===true/)
  assert.match(profile,/if\(!kept&&!speechRef\.current\?\.hasLiveSession/)
  assert.match(ui,/if\(!speechRef\.current\?\.hasLiveSession\?\.\(\)\)setVoiceState/)
})


test('introductory protocol uses seven canonical report blocks without fabricating outer ratings',()=>{
 const obj={...sample(),locale:'en',courseSessionId:'introductory'}
 const report=myCoachProtocolPdfOptions(obj,{locale:'ru'})
 for(const label of ['Personal Information','Current Situation','Emotional State','Personal Profile','Goals & Motivation','Obstacles & Resources','Conclusions & Next Steps']){
  assert.ok(report.protocolOverview.includes(label),label)
 }
 assert.match(report.protocolOverview,/no verified outer ratings/)
 assert.match(report.protocolOverview,/Needs confirmation/)
 assert.doesNotMatch(report.protocolOverview,/Возможный шаг: поговорить с коллегой/)
})
test('saved protocol displays the shared normalized PDF overview',()=>{
 const ui=readFileSync(new URL('../components/app/my-coaching-plan.jsx',import.meta.url),'utf8')
 assert.match(ui,/myCoachProtocolPdfOptions\(protocol,\{locale,template:protocol\.template\}\)\.protocolOverview/)
 assert.match(ui,/data-coach-saved-protocol-overview/)
})


test('session protocol and transcript are separate exports, retaining legacy combined caller compatibility',()=>{
 const obj={...sample(),locale:'en',courseSessionId:'business_design'}
 const p=myCoachProtocolPdfOptions(obj,{locale:'ru',documentKind:'protocol'})
 assert.equal(p.entryKind,'protocol')
 assert.deepEqual(p.entries,[])
 assert.match(p.protocolOverview,/Business function map/)
 assert.match(p.protocolOverview,/Target structure/)
 assert.match(p.protocolOverview,/Leadership validation/)
 assert.doesNotMatch(p.protocolOverview,/Strategic options/)
 assert.doesNotMatch(p.protocolOverview,/Возможный шаг: поговорить с коллегой/)
 assert.match(p.protocolOverview,/No question-bound answer verified/)
 const t=myCoachProtocolPdfOptions(obj,{locale:'en',documentKind:'transcript'})
 assert.equal(t.protocolOverview,'')
 assert.equal(t.clientReflection,'')
 assert.equal(t.clientNextStep,'')
 assert.equal(t.topic,'')
 assert.equal(t.entries.length,2)
 assert.notEqual(t.slug,p.slug)
 assert.equal(myCoachProtocolPdfOptions(obj).entries.length,2)
 assert.throws(()=>myCoachProtocolPdfOptions(obj,{documentKind:'unknown'}),/MY_COACH_PROTOCOL_INVALID/)
})
test('both live and saved protocol use separate explicit transcript export',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const archive=readFileSync(new URL('../components/app/my-coaching-plan.jsx',import.meta.url),'utf8')
 assert.match(ui,/function exportProtocol\(print=false,documentKind='protocol'\)/)
 assert.match(ui,/exportProtocol\(false,'transcript'\)/)
 assert.match(archive,/function exportProtocol\(protocol,print=false,documentKind='protocol'\)/)
 assert.match(archive,/exportProtocol\(protocol,false,'transcript'\)/)
})

test('every thematic course has distinct versioned multilingual checkpoints shared with the model instruction',()=>{
 for(const item of [...COACH_COURSE_SESSIONS,...COACH_PROGRAM_SESSIONS])for(const lang of ['en','ru','es']){
   const schema=coachCourseProtocolSchema(item.id,lang)
   assert.equal(schema.courseSessionId,item.id)
   assert.equal(schema.version,'hh-coach-course-report-v1')
   assert.ok(schema.checkpoints.length>=3)
   assert.equal(new Set(schema.checkpoints.map(row=>row.id)).size,schema.checkpoints.length)
   const instruction=coachCourseLiveInstruction(item.id,lang)
   for(const row of schema.checkpoints)assert.ok(instruction.includes(row.label),row.id)
 }
 assert.equal(coachCourseProtocolSchema('introductory'),null)
 assert.equal(coachCourseProtocolSchema('meaning_axes_inner_growth'),null)
 assert.equal(coachCourseProtocolSchema('constructor'),null)
 assert.equal(coachCourseProtocolGuidance('unknown','ru'),'')
})

test('thematic checkpoint captures a visible question candidate without automatic confirmation',()=>{
 const course='goal_result',q=coachCourseProtocolSchema(course,'en').checkpoints.find(x=>x.id==='goal').question
 const turns=[{role:'assistant',content:q},{role:'user',content:'I want to open a new studio.'}]
 const row=coachCourseProtocolRows(course,turns,null,'en').find(x=>x.id==='goal')
 assert.equal(row.status,'needs_confirmation')
 assert.equal(row.turnIndex,1)
 assert.equal(row.questionTurnIndex,0)
 const interrupted=coachCourseProtocolRows(course,[{...turns[0],interrupted:true},turns[1]],null,'en').find(x=>x.id==='goal')
 assert.notEqual(interrupted.source,'visible_prompt_candidate')
 assert.equal(interrupted.status,'needs_confirmation')
 const repair=coachCourseProtocolRows(course,[turns[0],{role:'user',content:'Please repeat it'}],null,'en').find(x=>x.id==='goal')
 assert.equal(repair.status,'not_explored')
})
test('explicit course review binds exact client quote, retains correction history and skip, rejects forged or foreign source',()=>{
 const course='goal_result',obj={...sample(),locale:'en',courseSessionId:course}
 let review=appendCoachCourseFieldReview(null,course,obj.turns,'goal','turn:0')
 review=appendCoachCourseFieldReview(review,course,obj.turns,'goal','turn:2')
 review=appendCoachCourseFieldReview(review,course,obj.turns,'success','skip')
 const record=normalizeMyCoachProtocol({...obj,courseFieldReview:review})
 assert.equal(record.courseFieldReview.events.length,3)
 assert.equal(record.courseFieldReview.events[0].quote,obj.turns[0].content)
 assert.equal(record.courseFieldReview.events[1].revision,2)
 const rows=coachCourseProtocolRows(course,record.turns,record.courseFieldReview,'ru')
 assert.equal(rows.find(x=>x.id==='goal').quote,obj.turns[2].content)
 assert.equal(rows.find(x=>x.id==='goal').source,'client_reviewed_quote')
 assert.equal(rows.find(x=>x.id==='success').status,'skipped_by_client')
 assert.deepEqual(normalizeMyCoachProtocol(record),record)
 assert.throws(()=>appendCoachCourseFieldReview(review,course,obj.turns,'goal','turn:1'),/MY_COACH_PROTOCOL_INVALID/)
 assert.throws(()=>normalizeCoachCourseFieldReview(review,'business_design',obj.turns),/MY_COACH_PROTOCOL_INVALID/)
 const tampered=structuredClone(review);tampered.events[0].quote='Invented quote'
 assert.throws(()=>normalizeMyCoachProtocol({...obj,courseFieldReview:tampered}),/MY_COACH_PROTOCOL_INVALID/)
 assert.equal(normalizeMyCoachDraft({courseSessionId:course,protocol:record}).protocol.courseFieldReview,undefined)
 const report=myCoachProtocolPdfOptions(record,{locale:'en',documentKind:'protocol'})
 assert.match(report.protocolOverview,/Client-reviewed quote \(not server-issued question proof\)/)
 assert.match(report.protocolOverview,/Skipped by client/)
 assert.ok(report.protocolOverview.includes(obj.turns[2].content))
 assert.equal(myCoachProtocolPdfOptions(record,{documentKind:'transcript'}).protocolOverview,'')
})

test('explicitly reopening a reviewed checkpoint suppresses stale candidates without deleting the evidence history',()=>{
 const course='goal_result',q=coachCourseProtocolSchema(course,'en').checkpoints.find(x=>x.id==='goal').question
 const turns=[{role:'assistant',content:q},{role:'user',content:'I want to open a new studio.'}]
 const getRow=review=>coachCourseProtocolRows(course,turns,review,'en').find(x=>x.id==='goal')
 assert.equal(getRow(null).status,'needs_confirmation')
 let review=appendCoachCourseFieldReview(null,course,turns,'goal','turn:1')
 assert.equal(getRow(review).status,'confirmed')
 review=appendCoachCourseFieldReview(review,course,turns,'goal','open')
 assert.equal(getRow(review).status,'not_explored')
 assert.equal(getRow(review).quote,'')
 assert.equal(getRow(review).turnIndex,null)
 assert.equal(getRow(review).source,'client_selected_open')
 assert.equal(review.events.length,2)
 assert.equal(review.events[0].quote,turns[1].content)
 review=appendCoachCourseFieldReview(review,course,turns,'goal','turn:1')
 assert.equal(getRow(review).status,'confirmed')
 assert.equal(review.events.length,3)
})


import {coachProtocolCanAppend,coachProtocolRoomForExchange} from '../lib/personal-coaching/protocol-capture.mjs'
test('private protocol never rotates its first turns or accepts an exchange without reply capacity',()=>{
 const history=Array.from({length:MY_COACH_PROTOCOL_MAX_TURNS-2},(_,i)=>({role:i%2?'assistant':'user',content:'turn '+i}))
 assert.equal(coachProtocolRoomForExchange(history,'last question'),true)
 assert.equal(coachProtocolRoomForExchange([...history,{role:'user',content:'pending'}],'another question'),false)
 assert.equal(coachProtocolCanAppend(history,[{role:'user',content:'last question'},{role:'assistant',content:'reply'}]),true)
 assert.equal(coachProtocolCanAppend(history,[{role:'user',content:'last question'},{role:'assistant',content:'reply'},{role:'user',content:'overflow'}]),false)
 assert.equal(history[0].content,'turn 0')
 const large=Array.from({length:Math.floor(MY_COACH_PROTOCOL_MAX_CHARS/1200)-2},()=>({role:'user',content:'x'.repeat(1200)}))
 large.push({role:'user',content:'x'.repeat(800)})
 assert.equal(coachProtocolRoomForExchange(large,'x'.repeat(1200)),false)
 assert.equal(coachProtocolRoomForExchange(large,'short'),true)
 assert.equal(coachProtocolCanAppend(large,[{role:'assistant',content:'x'.repeat(1200),suggestion:'x'.repeat(300)}]),true)
 assert.equal(coachProtocolRoomForExchange([], 'x'.repeat(1201)),true)
 assert.equal(coachProtocolRoomForExchange([], 'x'.repeat(MY_COACH_PROTOCOL_MAX_TURN_CHARS+1)),false)
})
test('all typed reply paths synchronously commit transcript and checkpoint before releasing the request',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const commit=ui.slice(ui.indexOf('function commitCompletedClientTurn'),ui.indexOf('async function discardPrivateDraft'))
 assert.match(commit,/turnRequestRef.current!==requestId/)
 assert.match(commit,/coachProtocolCanAppend\(rows,entries\)/)
 assert.match(commit,/turnsRef.current=next;setTurns\(next\);queuePrivateDraft\(next\)/)
 const send=ui.slice(ui.indexOf('async function sendMessage'),ui.indexOf('function endWithProtocol'))
 assert.equal((send.match(/commitCompletedClientTurn\(requestId,message,/g)||[]).length,9)
 // Explicit recall is the ninth typed path. It must remain first-party,
 // guarded by safety/boundary checks, and persist only a neutral acknowledgement.
 const recallStart=send.indexOf('if(coachExplicitRecall(message)&&!coachingBrainSafety(currentInput)&&!coachingBrainBoundary(currentInput))')
 const recallEnd=send.indexOf('if(isNameCorrection&&!coachingBrainSafety',recallStart)
 assert.ok(recallStart>=0&&recallEnd>recallStart)
 const recall=send.slice(recallStart,recallEnd)
 // The archive lookup is a sideband: even pending or rejected retrieval
 // cannot delay the neutral receipt or replace it with archived content.
 assert.match(recall,/void loadPrivateRecall\(responseLocale\)/)
 assert.doesNotMatch(recall,/\bawait\b|\.then\(|setBusy\(|speechRef\.current/)
 assert.ok(recall.indexOf('void loadPrivateRecall(responseLocale)')<recall.indexOf('const acknowledgment=privateRecallReceipt(responseLocale)'))
 assert.match(commit,/inFlightClientRef.current\?\.requestId!==requestId/)
 assert.match(recall,/if\(!commitCompletedClientTurn\([\s\S]*?\)\)return null/)
 assert.match(recall,/const acknowledgment=privateRecallReceipt\(responseLocale\)/)
 assert.match(recall,/!commitCompletedClientTurn\(requestId,message,\{role:'assistant',content:acknowledgment,locale:responseLocale,mode:'offline',stage:'memory',requestedSavedContext:true\}\)/)
 assert.doesNotMatch(recall,/content:reply\b/)
 assert.match(recall,/return \{reply:acknowledgment,mode:'identity',locale:responseLocale\}/)
 assert.doesNotMatch(recall,/appFetch\(|fetch\(|setTurns\(/)
 assert.equal((recall.match(/commitCompletedClientTurn\(requestId,message,/g)||[]).length,1)
 assert.equal((send.slice(0,recallStart).concat(send.slice(recallEnd)).match(/commitCompletedClientTurn\(requestId,message,/g)||[]).length,8)
 const identity=send.slice(send.indexOf('if(isNameCorrection&&!coachingBrainSafety'),send.indexOf('// The last opening turn'))
 assert.match(identity,/!coachingBrainSafety\(currentInput\)&&!coachingBrainBoundary\(currentInput\)/)
 assert.match(identity,/!commitCompletedClientTurn\(requestId,message,/)
 assert.ok(identity.indexOf('result.saved!==true')<identity.indexOf('confirmedNameRef.current=candidate'))
 const knownOpening=send.slice(send.indexOf('if(greetingIdentity.name&&!openingProgress.completed'),send.indexOf('// The review of an existing profile'))
 assert.match(knownOpening,/coachOpeningTurn\(/)
 assert.match(knownOpening,/!commitCompletedClientTurn\(requestId,message,/)
 assert.doesNotMatch(knownOpening,/fetch\(|appFetch\(|setTurns\(/)
 assert.match(send,/coachNameCorrectionQuestion\(candidate,responseLocale\)[\s\S]*?if\(!commitCompletedClientTurn\(requestId,message,/)
 assert.match(send,/const firstParty=coachOpeningTurn\([\s\S]*?if\(!commitCompletedClientTurn\(requestId,message,/)
 assert.doesNotMatch(send,/slice\(-160\)|setTurns\(previous=>/)
 assert.match(send,/coachProtocolRoomForExchange\(turnsRef.current,message\)/)
 assert.match(send,/if\(response.status===401\)\{[\s\S]*?retainPendingClient\(\)/)
 const save=ui.slice(ui.indexOf('async function saveProtocol'),ui.indexOf('async function closeProtocolToRating'))
 assert.match(save,/if\(!queuePrivateDraft\(turnsRef.current\)\)throw Error\('DRAFT_NOT_SYNCED'\)/)
})


// A failed request followed by a later successful exchange must not turn the
// earlier unanswered client utterance into a confirmed answer after reload.
test('chronological checkpoint and reviewed report preserve prior unanswered utterances',async()=>{
 const {normalizeMyCoachDraft,draftTranscriptPrefix}=await import('../lib/personal-coaching/protocol-draft.mjs')
 const obj=sample();obj.turnLayout='chronological'
 obj.turns=[
  {role:'user',content:'Первое сообщение без ответа.',unanswered:true},
  {role:'user',content:'Следующий вопрос.'},
  {role:'assistant',content:'Ответ на следующий вопрос.'},
 ]
 const normalized=normalizeMyCoachProtocol(obj)
 assert.equal(normalized.turns[0].unanswered,true)
 assert.equal(normalized.turns[1].unanswered,undefined)
 const draft=normalizeMyCoachDraft({courseSessionId:'introductory',protocol:obj})
 assert.deepEqual(draft.protocol.turns,normalized.turns)
 assert.match(myCoachProtocolPdfOptions(normalized,{locale:'ru'}).entries[0].answer,/Ответ ИИ отсутствует/)
 const stripped={...normalized,turns:normalized.turns.map(({unanswered,...row})=>row)}
 assert.equal(draftTranscriptPrefix(normalized,stripped),false)
 const pending={...normalized,turns:[normalized.turns[0]]}
 const answered={...pending,turns:[{role:'user',content:pending.turns[0].content},{role:'assistant',content:'A reply'}]}
 assert.equal(draftTranscriptPrefix(pending,answered),true)
 const legacy=sample();legacy.turns[0].unanswered=true
 assert.throws(()=>normalizeMyCoachProtocol(legacy),/MY_COACH_PROTOCOL_INVALID/)
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const {clarityCourseBatchPending,clarityCourseBatchReceipt,courseBatchCopy}=await import('../lib/coaching/course-batch-review.mjs')
 const {authoredProtocolTemplates}=await import('../lib/coaching/protocol-template-seed.mjs')
 const {runInNewContext}=await import('node:vm')
 const template=authoredProtocolTemplates().find(row=>row.current&&row.template.sessionId==='clarity_day_1').template
 const ref=current=>({current}),scope={coachId:'mira',visitId:'visit-1'}
 let offered
 // Invoke the actual panel checkpoint. The writer captures its candidate snapshot
 // so historical unanswered flags and the terminal owner receipt can be compared.
 const context={clarityBatchRef:ref(null),courseGateRef:ref(null),courseGateAttemptRef:ref(null),courseGateBusyRef:ref(false),
   profileV3BusyRef:ref(false),profileV3FaultRef:ref(null),profileV3Ref:ref(null),protocolOwnerRef:ref('owner'),autoSaveRef:ref(true),
   protocolSaved:false,clarityCourseDay:()=>1,selectedCourseId:template.sessionId,restoredDraft:false,relayClockRef:ref({accountId:'owner'}),
   protocolIdRef:ref('archive'),protocolStartedRef:ref('2026-01-01T00:00:00Z'),coachOpeningProtocolSnapshot:()=>({}),
   coachOpeningProgress:()=>({}),traversalStart:0,conversationLang:'en',openingEvidencePersonaId:'mira',localOpeningScope:{},
   confirmedNameRef:ref(null),selectedClarityTemplate:template,clarityCourseBatchReceipt,freshPrivateProfile:false,
   normalizeMyCoachDraft:value=>value,protocolOriginPersonaRef:ref('mira'),restoredMethod:ref('test'),
   restoredProfileProof:ref(null),persistedScenarioVersion:template.schemaVersion,dialogueRelease:template.releaseId,
   activeClockRef:ref({sample:()=>0}),window:{performance:{now:()=>0}},speechAmendmentsRef:ref([]),coachTranscriptQualityFields,
   sessionContract:{template},restoredProfileCheckin:ref(null),profileReviewProgress:null,profileProgress:null,
   autoSaveQueueRef:ref({offer:value=>{offered=value.protocol.turns}})}
 const checkpoint=runInNewContext(ui.slice(ui.indexOf('  function queuePrivateDraft('),ui.indexOf('  function retainPendingClient('))+';queuePrivateDraft',context)
 const fields=(template.schemaVersion==='hh-clarity-day-one-v8-measured'?['needs','why','goal']:['situation','feelings','impact']).map(id=>template.fields.find(f=>f.id===id))
 const quotes=['I see changes in my schedule','I feel calmer with time','I need time to prepare']
 const source=[...obj.turns,{...scope,role:'assistant',authorPersonaId:'mira',content:fields[0].question.en},
   {...scope,role:'user',content:fields.map((f,i)=>f.label.en+': '+quotes[i]).join('; ')}]
 assert.equal(checkpoint(source),true)
 assert.equal(offered[0].unanswered,true)
 assert.equal(offered.at(-1).unanswered,true)
 const batch=clarityCourseBatchPending(template,source,'en',null)
 const echo={...scope,role:'assistant',authorPersonaId:'mira',mode:'offline',content:batch.text}
 const approval={...scope,role:'user',content:courseBatchCopy('en').accept}
 for(const [ending,expected] of [[approval,undefined],[{...approval,content:'Yes'},true],
   [{...approval,visitId:'different'},true],[{...approval,unanswered:true},true]]){
   assert.equal(checkpoint([...source,echo,ending]),true)
   assert.equal(offered[0].unanswered,true)
   assert.equal(offered[source.length-1].unanswered,undefined)
   assert.equal(offered.at(-1).unanswered,expected)
 }
 assert.ok(ui.includes("row.role==='user'&&row.unanswered===true?{unanswered:true}"))
})

test('next-turn voice course guidance uses exact checkpoints only after opening and respects correction, questions and profile',()=>{
 const opening={completed:true,declined:false,answers:{focus:{kind:'goal'}}}
 let checked=0
 for(const course of [...COACH_COURSE_SESSIONS,...COACH_PROGRAM_SESSIONS])for(const lang of ['en','ru','es']){
  const standard=standardScenarioTopic(course.id)
  const version=standard?{courseScenarioVersion:thematicScenarioVersion(course.id)}:{}
  const context={conversationAct:'substantive_reply',...version}
  const hint=coachCourseCheckpointGuidance(course.id,lang,opening,context)
  if(standard){
   // A declarative edition must be pinned; time hints never establish delivery or save.
   assert.equal(coachCourseCheckpointGuidance(course.id,lang,opening,{conversationAct:'substantive_reply'}),'')
   assert.match(hint,/Active time unverified/)
   const stage=sessionBlueprint(course.id,lang,{expanded:true}).stages.find(s=>300<s.end*60)
   const timed=coachCourseCheckpointGuidance(course.id,lang,opening,{...context,timebox:{elapsedSeconds:300}})
   assert.ok(timed.includes(stage.label),course.id)
   for(const fieldId of stage.fields)assert.ok(timed.includes(fieldId),fieldId)
   assert.match(timed,/Respond first/)
   assert.match(timed,/do not force or infer completion/)
   assert.ok(timed.length<=450)
  }else if(course.id.startsWith('goal_')){
   assert.match(hint,/Active time unverified/)
   assert.match(hint,/after consent/)
   assert.match(hint,/Do not assume a minute/)
   const timed=coachCourseCheckpointGuidance(course.id,lang,opening,{conversationAct:'substantive_reply',timebox:{elapsedSeconds:300}})
   assert.match(timed,/Goal active phase:/)
   assert.match(timed,/one relevant unanswered eligible point/)
   assert.ok(timed.length<=450)
  }else{
   for(const checkpoint of coachCourseProtocolSchema(course.id,lang).checkpoints)assert.ok(hint.includes(checkpoint.label),checkpoint.id)
   assert.match(hint,/If client still confirms this topic/)
   assert.match(hint,/never repeat answered questions/)
  }
  assert.ok(hint.length<=360)
  for(const conversationAct of ['topic_shift','correction','negation','clarification_request','question_to_coach','gratitude'])
   assert.equal(coachCourseCheckpointGuidance(course.id,lang,opening,{...context,conversationAct}),'')
  assert.equal(coachCourseCheckpointGuidance(course.id,lang,{...opening,completed:false},context),'')
  assert.equal(coachCourseCheckpointGuidance(course.id,lang,{...opening,declined:true},context),'')
  for(const kind of ['profile','deferred'])
   assert.equal(coachCourseCheckpointGuidance(course.id,lang,{...opening,answers:{focus:{kind}}},context),'')
  checked++
 }
 assert.equal(checked,3*(24+STANDARD_SCENARIO_TOPICS.length))
 assert.equal(coachCourseCheckpointGuidance('introductory','ru',opening,{}),'')
 assert.equal(coachCourseCheckpointGuidance('meaning_axes_inner_growth','ru',opening,{}),'')
})
test('voice Director keeps the course preference and excludes private or interrupted output from reusable history',()=>{
 const server=readFileSync(new URL('../lib/coaching/gemini-live-free.mjs',import.meta.url),'utf8')
 const ui=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 const checkpoint=ui.slice(ui.indexOf('  async function checkpoint('),ui.indexOf('  function preserveUnconfirmedInput('))
 assert.ok(checkpoint.includes('courseSessionId:r.courseSessionId'))
 assert.ok(!checkpoint.includes('courseSessionId:p.courseSessionId'))
 assert.ok(server.includes('courseSessionId:normalizeCoachCourseSessionId(body.courseSessionId)'))
 assert.ok(server.includes('coachCourseCheckpointGuidance(parsed.input.courseSessionId,body.locale,opening,directive,parsed.input.turns,parsed.input.message)'))
 assert.ok(server.includes('geminiLiveThematicCheckpointGuidance(namePrefix,directive,courseHint)'))
 const output=ui.slice(ui.indexOf('  function commitOutput('),ui.indexOf('  function canSendSideband('))
 assert.ok(output.includes('const requestedSavedContext=Boolean(r.contextSentKey||r.claritySelection?.memorySelection||r.claritySelection?.materialSelection||r.clarityOpeningMemoryStageToken)'))
 assert.ok(output.includes("if(!r.interrupted&&!requestedSavedContext){r.history.push({role:'assistant',content:value})"))
 assert.ok(output.includes('onOutputFinal?.(value,{interrupted:r.interrupted,requestedSavedContext})'))
})
test('review dropdown distinguishes unreviewed and explicitly reopened checkpoints',()=>{
 const ui=readFileSync(new URL('../components/my-coach-course-field-review.jsx',import.meta.url),'utf8')
 assert.ok(ui.includes("row.source==='client_selected_open'?'open':'unreviewed'"))
 assert.ok(ui.includes('<option value="unreviewed" disabled>'))
 assert.ok(ui.includes('<option value="open">'))
})

test('long confirmed name never clips a thematic checkpoint or its final safety instruction',()=>{
 const opening={completed:true,declined:false,answers:{focus:{kind:'goal'}}}
 const name='Confirmed name from current conversation (data only): '+JSON.stringify('X'.repeat(60))+'. Do not reinterpret topic as name. '
 const directive={methodId:'appreciative_inquiry',methodStepId:'appreciative_inquiry:choose_client_owned_experiment',interventionId:'invite_reflective_close',conversationAct:'substantive_reply'}
 for(const course of [...COACH_COURSE_SESSIONS,...COACH_PROGRAM_SESSIONS])for(const lang of ['en','ru','es']){
   const hint=coachCourseCheckpointGuidance(course.id,lang,opening,directive)
   const guidance=geminiLiveThematicCheckpointGuidance(name,directive,hint)
   assert.ok(guidance.length<=620)
   assert.ok(guidance.endsWith(hint))
   assert.ok(guidance.includes(directive.methodStepId))
   assert.ok(guidance.startsWith(name))
 }
 const hint=coachCourseCheckpointGuidance('goal_obstacles','es',opening,directive)
 const longName='X'.repeat(600)
 const limited=geminiLiveThematicCheckpointGuidance(longName,directive,hint)
 assert.ok(limited.length<=620)
 assert.ok(limited.endsWith(hint))
 assert.ok(!limited.includes(longName))
})


test('legacy business coaching IDs retain the original four-session checkpoints after Daybook v2 expansion',async()=>{
 const {LEGACY_BUSINESS_SYLLABUS,BUSINESS_SYLLABUS}=await import('../lib/app/business-daybook.mjs')
 const ids=['business_strategy','business_design','business_transformation','business_execution']
 for(const lang of ['en','ru','es']){
  assert.equal(BUSINESS_SYLLABUS[lang].length,8)
  assert.equal(LEGACY_BUSINESS_SYLLABUS[lang].length,4)
  for(const [index,id] of ids.entries()){
   const original=LEGACY_BUSINESS_SYLLABUS[lang][index]
   assert.equal(COACH_PROGRAM_SESSIONS.find(item=>item.id===id)?.title[lang],original[0])
   assert.deepEqual(coachCourseProtocolSchema(id,lang).checkpoints.map(row=>[row.label,row.instruction]),original[2])
  }
 }
})


// Trusted-adapter contract: no progression until the matching durable receipt.
import {createCoachProtocolGate,transitionCoachProtocolGate,coachProtocolGateNext,protocolAnswerClass} from '../lib/coaching/coach-protocol-validation-gate.mjs'
test('protocol validation gate: ambiguous confirmation, interrupted echo, exact save ACK, correction and 0 rating',()=>{
 let s=createCoachProtocolGate({sessionId:'s1',courseSessionId:'course1',fields:[{id:'goal',kind:'text'},{id:'rating',kind:'rating',min:0,max:10}]});let n=0
 const ev=(type,fieldId,extra={})=>({id:'e'+(++n),type,sessionId:'s1',courseSessionId:'course1',coachId:'mira',fieldId,expectedRevision:s.revision,...extra})
 const go=(type,fieldId,extra)=>{s=transitionCoachProtocolGate(s,ev(type,fieldId,extra))}
 for(const a of ['да, но не сейчас','yes but not that','может быть','нет','sí, pero no'])assert.notEqual(protocolAnswerClass(a),'affirm')
 assert.throws(()=>transitionCoachProtocolGate(s,ev('issue','rating',{questionId:'q0'})))
 go('issue','goal',{questionId:'q1'});go('delivery','goal',{questionId:'q1',deliveryId:'d1',final:true});go('answer','goal',{questionId:'q1',deliveryId:'d1',turnId:'t1',text:'Я хочу сменить работу',final:true});assert.equal(s.pending.phase,'awaiting_echo');assert.equal(s.accepted.goal,undefined)
 go('echo_delivery','goal',{questionId:'q1',deliveryId:'d2',quote:'Я хочу сменить работу',final:true,interrupted:true});assert.equal(s.pending.phase,'awaiting_echo')
 go('echo_delivery','goal',{questionId:'q1',deliveryId:'d3',quote:'Я хочу сменить работу',final:true});go('confirmation','goal',{questionId:'q1',deliveryId:'d3',turnId:'t2',text:'Да, верно',final:true});assert.equal(s.pending.phase,'awaiting_save');assert.equal(s.accepted.goal,undefined)
 assert.throws(()=>transitionCoachProtocolGate(s,ev('issue','rating',{questionId:'q2'})));assert.throws(()=>transitionCoachProtocolGate(s,ev('save_ack','goal',{questionId:'q1',receipt:'wrong',durableRevision:1})))
 go('save_ack','goal',{questionId:'q1',receipt:s.pending.candidate.receipt,durableRevision:1});assert.equal(s.accepted.goal.quote,'Я хочу сменить работу');assert.equal(coachProtocolGateNext(s).fieldId,'rating')
 go('issue','rating',{questionId:'q2'});go('delivery','rating',{questionId:'q2',deliveryId:'d4',final:true});go('answer','rating',{questionId:'q2',deliveryId:'d4',turnId:'t3',text:'11',final:true});assert.equal(s.pending.phase,'clarify')
 go('issue','rating',{questionId:'q3'});go('delivery','rating',{questionId:'q3',deliveryId:'d5',final:true});go('answer','rating',{questionId:'q3',deliveryId:'d5',turnId:'t4',text:'0',final:true});assert.equal(s.pending.candidate.value,0)
 const ack=ev('save_ack','rating',{questionId:'q3',receipt:s.pending.candidate.receipt,durableRevision:2});s=transitionCoachProtocolGate(s,ack);assert.equal(transitionCoachProtocolGate(s,ack),s);assert.equal(coachProtocolGateNext(s),null)
 go('reopen','goal',{turnId:'t5',explicitCorrection:true,coachId:'caesar'});assert.equal(s.accepted.goal,undefined);assert.equal(s.accepted.rating.value,0);assert.equal(coachProtocolGateNext(s).fieldId,'goal')
})

import {coachCourseGateTransition,coachCourseGateView,coachCourseGateRetry,coachCourseGateArchiveMatches,coachCourseGateRecallTarget} from '../lib/coaching/coach-course-gate-draft.mjs'
test('server thematic draft adapter binds typed prompts, retains reviewed quote and rejects stale/foreign actions',()=>{
 const protocol={...sample(),courseSessionId:'goal_result',turnLayout:'chronological'}
 assert.equal(typeof coachCourseGateTransition,'function')
 const g=createCoachProtocolGate({sessionId:protocol.id,courseSessionId:'goal_result',fields:[{id:'baseline',kind:'text'}]})
 const previous={protocol,revision:1,courseSessionId:'goal_result',courseGate:{gate:g,prompt:null,review:null,paused:false}}
 assert.equal(coachCourseGateView(previous).completed,false)
 assert.equal(coachCourseGateView(previous).canRecall,false)
 assert.equal(coachCourseGateArchiveMatches(previous,{...protocol,courseFieldReview:{events:[]}}),false)
 assert.equal(coachCourseGateRetry(previous,{revision:0}),false)
 assert.throws(()=>coachCourseGateTransition(previous,{action:'course-gate-answer',id:protocol.id,revision:1,consent:true,requestId:'bad',promptId:'other',content:'да'},new Date().toISOString()))
})

import {coachOpeningProgress,coachOpeningProtocolSnapshot} from '../lib/coaching/coach-opening-protocol.mjs'
import {courseGateVoiceDecision} from '../lib/coaching/coach-course-gate-voice.mjs'
test('all eight coaches and three languages: real opening, server-issued field, explicit confirmation, durable revision, skip and correction',()=>{
 const fixtures={ru:{history:['Да','Меня зовут Анна','Новая тема','Хочу поработать над целью','Спокойно','Да'],answer:'работа',yes:'да',ambiguous:'да, но нет',skip:'пропустить вопрос'},
  en:{history:['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes'],answer:'work',yes:'yes',ambiguous:'yes, but no',skip:'skip this question'},
  es:{history:['Sí','Me llamo Ana','Un tema nuevo','Quiero trabajar en una meta','Tranquila','Sí'],answer:'trabajo',yes:'sí',ambiguous:'sí, pero no',skip:'omitir la pregunta'}}
 for(const personaId of ['mira','max','sofia','alex','merlin','harry','genie','caesar'])for(const [locale,f] of Object.entries(fixtures)){
  const opening=coachOpeningProgress({turns:f.history,locale,personaId})
  assert.equal(opening.completed,true)
  const course='goal_result'
  let value={courseSessionId:course,revision:1,protocol:{...sample(),personaId,locale,courseSessionId:course,turnLayout:'chronological',
   opening:coachOpeningProtocolSnapshot(opening),turns:f.history.map(content=>({role:'user',content}))}}
  let n=0
  const request=(action,extra={})=>({action,id:value.protocol.id,revision:value.revision,consent:true,requestId:'00000000-0000-4000-8000-'+String(++n).padStart(12,'0'),...extra})
  const step=(action,extra={})=>{const input=request(action,extra);const old=value;
   const next=coachCourseGateTransition(value,input,'2026-11-26T18:12:00.000Z');
   value={...value,...next,revision:value.revision+1};assert.equal(coachCourseGateRetry(value,input),true);assert.equal(coachCourseGateRetry(old,input),false);return coachCourseGateView(value)}
  let view=step('course-gate-start'),first=view.prompt.fieldId
  const answer=content=>step('course-gate-answer',{promptId:view.prompt.id,content})
  assert.equal(view.acceptedCount,0)
  assert.equal(view.canRecall,true)
  const target=coachCourseGateRecallTarget(value,view.prompt.id)
  assert.equal(target.courseSessionId,course)
  assert.equal(target.fieldId,first)
  assert.equal(target.startedAt,value.protocol.startedAt)
  assert.equal(target.schemaVersion,'hh-coach-course-report-v1')
  assert.equal(target.reviewVersion,value.courseGate.review?.version||COACH_COURSE_FIELD_REVIEW_VERSION)
  assert.equal(target.protocolId,value.protocol.id)
  assert.equal(coachCourseGateRecallTarget(value,'stale'),null)
  assert.equal(coachCourseGateRecallTarget({...value,courseGate:{...value.courseGate,recallSchemaVersion:undefined}},view.prompt.id),null)
  assert.equal(coachCourseGateRecallTarget({...value,courseGate:{...value.courseGate,paused:true}},view.prompt.id),null)
  assert.equal(coachCourseGateRecallTarget({...value,courseSessionId:'goal_plan'},view.prompt.id),null)
  assert.equal(coachCourseGateRecallTarget({...value,protocol:{...value.protocol,courseScenarioVersion:'other-scenario'}},view.prompt.id),null)
  const offTopic={ru:'Это ответ на другой вопрос',en:'This is an answer to another question',es:'Esta es la respuesta a otra pregunta'}[locale]
  view=answer(offTopic);assert.equal(view.prompt.fieldId,first);assert.equal(view.prompt.kind,'answer');assert.equal(view.acceptedCount,0);assert.equal(view.review,null)
  assert.throws(()=>coachCourseGateTransition(value,request('course-gate-answer',{promptId:'stale',content:f.yes}),'2026-11-26T18:12:00.000Z'))
  view=answer(f.answer);assert.equal(view.prompt.kind,'confirm');assert.equal(view.review,null)
  assert.equal(view.canRecall,false)
  assert.equal(coachCourseGateRecallTarget(value,view.prompt.id),null)
  view=answer(f.ambiguous);assert.equal(view.prompt.fieldId,first);assert.equal(view.prompt.kind,'answer');assert.equal(view.acceptedCount,0)
  view=answer(f.answer);view=answer(f.yes)
  assert.notEqual(view.prompt.fieldId,first);assert.equal(view.acceptedCount,1);assert.equal(view.review.events[0].quote,f.answer)
  const event=view.review.events[0],b=event.binding
  assert.equal(b.questionTurnIndex,event.turnIndex-1);assert.equal(b.confirmationTurnIndex,event.turnIndex+2)
  assert.ok(value.protocol.turns[b.questionTurnIndex].content.includes(coachCourseProtocolSchema(course,locale).checkpoints[0].question))
  const bound=coachCourseProtocolRows(course,value.protocol.turns,view.review,locale).find(x=>x.id===first)
  assert.equal(bound.questionTurnIndex,b.questionTurnIndex);assert.equal(bound.confirmationTurnIndex,b.confirmationTurnIndex);assert.equal(bound.confirmationQuote,value.protocol.turns[b.confirmationTurnIndex].content)
  assert.equal(bound.question,value.protocol.turns[b.questionTurnIndex].content)
  const forged=JSON.parse(JSON.stringify(view.review));forged.events[0].binding.questionTurnIndex=0
  assert.throws(()=>normalizeCoachCourseFieldReview(forged,course,value.protocol.turns))
  const changed=value.protocol.turns.map((row,i)=>i===b.confirmationTurnIndex?{...row,content:f.ambiguous}:row)
  assert.throws(()=>normalizeCoachCourseFieldReview(view.review,course,changed))
  assert.equal(coachCourseGateArchiveMatches(value,{...value.protocol,courseFieldReview:view.review}),true)
  assert.equal(coachCourseGateArchiveMatches(value,value.protocol),false)
  view=answer(f.skip);assert.equal(view.acceptedCount,2);assert.equal(view.review.events.at(-1).status,'skipped_by_client')
  view=step('course-gate-correct',{fieldId:first});assert.equal(view.prompt.fieldId,first);assert.equal(view.review.events.at(-1).status,'not_explored');assert.equal(view.acceptedCount,1)
 }
})
test('course gate voice ignores stale/partial/failed recognition and never auto-submits low confidence',()=>{
 const base={promptId:'p1',currentPromptId:'p1',final:true,text:'да',confidence:.98}
 assert.deepEqual(courseGateVoiceDecision(base),{action:'submit',text:'да'})
 assert.equal(courseGateVoiceDecision({...base,confidence:.4}).action,'review')
 assert.equal(courseGateVoiceDecision({...base,confidence:undefined}).action,'review')
 assert.equal(courseGateVoiceDecision({...base,currentPromptId:'p2'}).action,'ignore')
 assert.equal(courseGateVoiceDecision({...base,final:false}).action,'ignore')
 assert.equal(courseGateVoiceDecision({...base,failed:true}).action,'ignore')
 assert.equal(courseGateVoiceDecision({...base,text:'github_pat_secret'}).action,'ignore')
})

import {coachCourseGateHandoffRequired} from '../lib/coaching/coach-course-protocol-schema.mjs'
test('thematic gate handoff is restricted to enabled consented authenticated core sessions',()=>{
 const base={enabled:true,autosave:true,courseSessionId:'goal_result',locale:'ru',opening:{completed:true,declined:false,answers:{focus:{kind:'goal'}}}}
 assert.equal(coachCourseGateHandoffRequired(base),true)
 for(const patch of [{enabled:false},{autosave:false},{courseSessionId:'introductory'},{opening:{...base.opening,completed:false}},{opening:{...base.opening,declined:true}},{opening:{...base.opening,answers:{focus:{kind:'profile'}}}}])assert.equal(coachCourseGateHandoffRequired({...base,...patch}),false)
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const native=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 assert.match(ui,/if\(courseGateRequired\|\|courseGateRef.current/)
 assert.match(native,/const decision=propsRef.current.onInputFinal\?\.\(value,\{source:'speech',[\s\S]*?reviewAvailable:Boolean\(audioParts\)&&propsRef.current.speechReviewConsent===true\}\)/)
  assert.match(native,/if\(decision===true&&!boundaryOnly\)\{stop\(\);return true\}/)
 // Speech handoff must now occur only after a completed caption boundary,
 // not on the first partial coach output. Playback regressions exercise
 // the actual callbacks; this contract also guards the two call sites.
 assert.match(native,/function commitInput\(r,atBoundary=false,\{boundaryOnly=false\}=\{\}\)\{\s*if\(!atBoundary\)return false/)
 assert.doesNotMatch(native,/if\(r.inputText&&commitInput\(r,frame.turnComplete\)\)return/)
 assert.equal((native.match(/commitInput\(r,true\)/g)||[]).length,2)
 assert.match(native,/if\(frame\.turnComplete\)\{[\s\S]{0,600}commitInput\(r,true\)/)
 assert.match(native,/r\.inputEvidence\?\.afterBoundary&&!r\.inputEvidence\.replyPublished&&!r\.interimInput&&[\s\S]{0,150}commitInput\(r,true\)/)
})

import {authoredCheckpointQuestion,checkpointAnswerMismatch,checkpointClarification,checkpointQuestionMatches,checkpointConfirmation} from '../lib/coaching/coach-course-question-binding.mjs'
test('authored protocol questions and conservative mismatch checks are question-bound in EN/RU/ES',()=>{
 const fixtures={en:'My goal: change jobs',ru:'Моя цель: сменить работу',es:'Mi meta: cambiar de trabajo'}
 for(const [lang,answer] of Object.entries(fixtures)){
  const goal=coachCourseProtocolSchema('goal_result',lang).checkpoints.find(x=>x.id==='goal')
  const feelings=coachCourseProtocolSchema('clarity_understand',lang).checkpoints.find(x=>x.id==='feelings')
  assert.notEqual(goal.question,feelings.question)
  assert.equal(authoredCheckpointQuestion(goal,lang),goal.question)
  assert.ok(checkpointQuestionMatches(goal,lang,checkpointClarification(goal,lang)))
  assert.ok(checkpointConfirmation(goal.question,answer,lang).includes(goal.question))
  assert.equal(checkpointAnswerMismatch('feelings',answer),true)
  assert.equal(checkpointAnswerMismatch('goal',answer),false)
  assert.equal(checkpointAnswerMismatch('situation',answer),false)
  assert.equal(checkpointAnswerMismatch('feelings',answer+'; '+answer),false)
 }
})

test('pre-upgrade bound pending echo can be reviewed without losing the actual legacy question',()=>{
 const course='goal_result',answer='сменить работу',row=coachCourseProtocolSchema(course,'ru').checkpoints.find(x=>x.id==='goal')
 const question='Что вам важно зафиксировать по теме «'+row.label+'»?'
 const turns=[{role:'assistant',content:question},{role:'user',content:answer},{role:'assistant',content:'По теме «'+row.label+'» я предварительно записал: «'+answer+'». Это верно?'},{role:'user',content:'Да'}]
 const review={version:'hh-coach-course-review-v1',courseSessionId:course,events:[{fieldId:'goal',status:'confirmed',turnIndex:1,quote:answer,revision:1,binding:{questionTurnIndex:0,confirmationTurnIndex:3}}]}
 assert.equal(coachCourseProtocolRows(course,turns,review,'ru').find(x=>x.id==='goal').question,question)
})

import {checkpointLiveAnswerMismatch} from '../lib/coaching/coach-course-question-binding.mjs'
import {courseGateVoiceNext} from '../lib/coaching/coach-course-gate-voice.mjs'
test('natural-language mismatch is live-only, multilingual and does not veto a compound explanation',()=>{
 for(const [feeling,goal,compound] of [
  ['I feel anxious','My goal is to change jobs','I feel anxious because the deadline is close'],
  ['Я чувствую тревогу','Моя цель сменить работу','Я чувствую тревогу, потому что срок близок'],
  ['Me siento triste','Mi meta es cambiar de trabajo','Me siento triste porque el plazo se acerca']
 ]){
  assert.equal(checkpointLiveAnswerMismatch('horizon',feeling),true)
  assert.equal(checkpointLiveAnswerMismatch('obstacle',feeling),false)
  assert.equal(checkpointLiveAnswerMismatch('goal',goal),false)
  assert.equal(checkpointLiveAnswerMismatch('feelings',goal),true)
  assert.equal(checkpointLiveAnswerMismatch('horizon',compound),false)
  assert.equal(checkpointAnswerMismatch('horizon',feeling),false)
 }
})
test('G1 keeps exact question binding while rejecting clearly unrelated answers in every locale',()=>{
 for(const [locale,feeling,need,deadline,compound] of [
  ['en','I feel anxious','My needs: some rest','Deadline: Friday','I feel anxious because I need to finish by Friday'],
  ['ru','Я чувствую тревогу','Моя потребность: отдых','Срок: пятница','Я чувствую тревогу, потому что хочу закончить к пятнице'],
  ['es','Me siento triste','Mi necesidad: descanso','Plazo: el viernes','Me siento triste porque necesito terminar para el viernes']
 ]){
  assert.equal(checkpointLiveAnswerMismatch('G1.action_due',feeling),true)
  assert.equal(checkpointLiveAnswerMismatch('G1.horizon',feeling),true)
  assert.equal(checkpointAnswerMismatch('G1.goal_statement',need),true)
  assert.equal(checkpointAnswerMismatch('G1.need',need),false)
  assert.equal(checkpointAnswerMismatch('G1.action_due',deadline),false)
  assert.equal(checkpointLiveAnswerMismatch('G1.action_due',compound),false)
  assert.equal(checkpointAnswerMismatch('G1.focus',need),false)
  const version=thematicScenarioVersion('goal_result')
  const field=coachCourseProtocolSchema('goal_result',locale,{scenarioVersion:version}).checkpoints.find(row=>row.id==='G1.goal_statement')
  const legacy=coachCourseProtocolSchema('goal_result',locale).checkpoints.find(row=>row.id==='goal')
  assert.ok(checkpointQuestionMatches(field,locale,field.question))
  assert.equal(checkpointQuestionMatches(field,locale,legacy.question),false)
 }
})
test('continuous protocol voice rejects echo and interrupted delivery and waits for a different acknowledged prompt',()=>{
 const base={promptId:'p1',currentPromptId:'p1',final:true,text:'Да',confidence:.98,continuous:true,playbackCompleted:true}
 assert.equal(courseGateVoiceDecision(base).action,'submit')
 assert.equal(courseGateVoiceDecision({...base,playbackCompleted:false}).action,'review')
 assert.equal(courseGateVoiceDecision({...base,final:false}).action,'ignore')
 const question='Какую конкретную цель вы хотите достичь в ближайшее время'
 assert.equal(courseGateVoiceDecision({...base,text:question,spokenPrompt:question}).action,'ignore')
 const next={enabled:true,waiting:false,blocked:false,promptId:'p2',submittedPromptId:'p1'}
 assert.equal(courseGateVoiceNext(next),true)
 for(const changes of [{waiting:true},{blocked:true},{enabled:false},{promptId:'p1'},{promptId:null}])assert.equal(courseGateVoiceNext({...next,...changes}),false)
})

import {coachTranscriptQualityFields,coachTranscriptQualityExtends,coachQualityTranscript} from '../lib/personal-coaching/protocol-quality.mjs'
test('quality capture retains visible text, timestamps, persona and allowlisted inference through draft and reviewed archive',()=>{
 const data=sample(),capturedAt='2026-11-19T20:01:00.000Z'
 Object.assign(data.turns[0],{locale:'ru',capturedAt})
 Object.assign(data.turns[1],{locale:'ru',capturedAt,coachId:'mira',inference:{provider:'groq',model:'openai/gpt-oss-120b',secret:'private token'},interrupted:true})
 const reviewed=normalizeMyCoachProtocol(data),draft=normalizeMyCoachDraft({courseSessionId:'introductory',protocol:data}).protocol
 assert.deepEqual(draft.turns,reviewed.turns)
 assert.deepEqual(reviewed.turns[1].inference,{provider:'groq',model:'openai/gpt-oss-120b'})
 assert.equal(reviewed.turns[0].capturedAt,capturedAt)
 assert.equal(reviewed.turns[1].coachId,'mira')
 const qa=coachQualityTranscript(draft)
 assert.equal(qa.reviewStatus,'unreviewed')
 assert.equal(qa.counts.interrupted,1)
 assert.deepEqual(qa.turns.map(t=>t.content),data.turns.map(t=>t.content))
 assert.equal(qa.turns[1].stage,'explore')
 assert.equal(qa.turns[1].sequence,2)
 assert.equal(qa.clientSummary,undefined)
 assert.doesNotMatch(JSON.stringify(qa),/private token|hidden reasoning|secret.wav/)
 assert.equal(coachQualityTranscript(reviewed).reviewStatus,'reviewed')
})
test('legacy records stay readable; known QA metadata cannot be removed or rewritten',()=>{
 const before={role:'assistant',content:'Reply',coachId:'mira',inference:{provider:'groq',model:'model-a'}}
 assert.equal(coachTranscriptQualityExtends(before,{...before,coachId:'caesar'}),false)
 assert.equal(coachTranscriptQualityExtends(before,{role:'assistant',content:'Reply'}),false)
 assert.equal(coachTranscriptQualityExtends({role:'assistant'},before),true)
 assert.deepEqual(coachTranscriptQualityFields({role:'user',capturedAt:'invalid',locale:'xx',coachId:'mira'}),{})
 assert.deepEqual(coachTranscriptQualityFields({role:'assistant',inference:{provider:'unknown',model:'secret'}}),{})
 const legacy=coachQualityTranscript(normalizeMyCoachProtocol(sample()))
 assert.equal(legacy.turns[1].capturedAt,undefined)
})
test('assistant-only captured introduction is an unreviewed chronological transcript, not a result',()=>{
 const protocol={...sample(),turnLayout:'chronological',turns:[{role:'assistant',content:'Welcome',coachId:'mira'}]}
 const draft=normalizeMyCoachDraft({courseSessionId:'introductory',protocol}).protocol
 assert.equal(draft.turns.length,1)
 assert.equal(coachQualityTranscript(draft).counts.client,0)
 assert.equal(coachQualityTranscript(draft).reviewStatus,'unreviewed')
})

import {appendGeminiLiveTranscript,readGeminiLiveServerMessage} from '../lib/coaching/gemini-live-transport.mjs'
test('long Gemini transcripts retain beginning and end, including a large provider frame',()=>{
 const first='FIRST '+('a'.repeat(2500)),last='LAST '+('b'.repeat(2500))
 const frame=readGeminiLiveServerMessage(JSON.stringify({serverContent:{inputTranscription:{text:first},outputTranscription:{text:last}}}))
 assert.equal(frame.input,first);assert.equal(frame.output,last)
 const whole=appendGeminiLiveTranscript(frame.input,frame.output)
 assert.equal(whole,first+' '+last)
 assert.equal(appendGeminiLiveTranscript(first,whole),whole)
 const input={...sample(),turnLayout:'chronological',turns:[{role:'user',content:whole},{role:'assistant',content:last,interrupted:true}]}
 const draft=normalizeMyCoachDraft({courseSessionId:'introductory',protocol:input}).protocol
 const reviewed=normalizeMyCoachProtocol(input)
 assert.equal(draft.turns[0].content,whole)
 assert.equal(reviewed.turns[1].content,last)
 assert.equal(coachQualityTranscript(draft).turns[0].content,whole)
 assert.equal(coachQualityTranscript(reviewed).turns[1].content,last)
})
test('the archive does not trim a long ASR turn or rotate earlier dialogue',()=>{
 const text='START '+('слова '.repeat(1000))+' END'
 const turns=Array.from({length:220},(_,i)=>({role:i%2?'assistant':'user',content:'turn '+i}))
 turns.push({role:'user',content:text},{role:'assistant',content:'complete answer'})
 const protocol=normalizeMyCoachProtocol({...sample(),turns,turnLayout:'chronological'})
 assert.equal(protocol.turns[0].content,'turn 0')
 assert.equal(protocol.turns.at(-2).content,text)
 assert.equal(coachQualityTranscript(protocol).turns.length,222)
})
test('cancelled streaming replies retain an approved audible prefix in the same private transcript',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const capture=ui.slice(ui.indexOf('function retainPendingClient'),ui.indexOf('function commitCompletedClientTurn'))
 assert.match(capture,/pendingClient\.approvedReply/)
 assert.match(capture,/queuePrivateDraft\(next\)/)
 assert.match(ui,/waiting\.approvedReply=\{role:'assistant',content:phrase/)
 assert.match(ui,/capturedAt:new Date\(\)\.toISOString\(\),mode:'ai',interrupted:true/)
})


// Owner incident 2026-11-27: neutral conversation is not a request to stop.
import {COACH_OPENING_QUESTION_BANK,coachOpeningLiveInstruction,coachOpeningNextReply} from '../lib/coaching/coach-opening-protocol.mjs'
import {COACH_SAFETY_RULES} from '../lib/coaching/persona-registry.mjs'
test('ordinary opening questions never proactively offer an exit, in all persona languages',()=>{
  const exitOffer=/(?:\b(?:pause|postpone|stop anytime|another day|come back later|leave it for)\b|пауз|отлож|остановиться|вернуться позже|\b(?:paus\w*|parar|detenerte|otro día)\b)/iu
  for(const [persona,gates] of Object.entries(COACH_OPENING_QUESTION_BANK)){
    for(const locale of ['en','ru','es']){
      for(const gate of ['invitation','confirmation']){
        for(const question of gates[gate][locale])assert.doesNotMatch(question,exitOffer,persona+'/'+locale+'/'+gate)
        for(let attempts=0;attempts<=4;attempts++){
          const reply=coachOpeningNextReply({personaId:persona,locale,current:gate,attempts,answers:{}})
          assert.doesNotMatch(reply,exitOffer,persona+'/'+locale+'/'+gate+'/'+attempts)
        }
      }
      const instruction=coachOpeningLiveInstruction(persona,locale)
      assert.match(instruction,/Never introduce an unsolicited option to pause/)
      assert.match(instruction,/Honor explicit client requests to pause, skip, end or decline immediately/)
      assert.match(instruction,/Maybe, silence or a question is NOT yes/)
    }
  }
  assert.match(COACH_SAFETY_RULES.join(' '),/Honor client-initiated pauses/)
})


test('an early actual name question retains the literal name without granting session consent',()=>{
 const turns=[
  {role:'assistant',content:'Как мне вас называть?'},
  {role:'user',content:'Alex'},
  {role:'assistant',content:'Хотите сегодня провести со мной коучинговую сессию?'}
 ]
 const run=rows=>coachOpeningProgress({turns:rows,locale:'ru',personaId:'mira'})
 assert.equal(run(turns).checkmarks.invitation,false)
 assert.equal(run(turns).checkmarks.name,false)
 const agreed=run([...turns,{role:'user',content:'Да, давайте начнём.'}])
 assert.equal(agreed.checkmarks.invitation,true)
 assert.equal(agreed.checkmarks.name,true)
 assert.equal(agreed.answers.name.value,'Alex')
 assert.equal(coachOpeningProtocolSnapshot(agreed).name,'Alex')
 for(const invalid of [
  [{...turns[0],interrupted:true},...turns.slice(1)],
  [{...turns[0],content:'Как ваше самочувствие?'},...turns.slice(1)],
  [turns[0],{...turns[1],unanswered:true},turns[2]]
 ]){
  const progress=run([...invalid,{role:'user',content:'Да, давайте начнём.'}])
  assert.equal(progress.checkmarks.name,false)
 }
})


test('capture guidance requests the exact canonical question and localized echo for a clear answer',async()=>{
 const {checkpointConfirmation}=await import('../lib/coaching/coach-course-question-binding.mjs')
 const opening={completed:true,answers:{focus:{kind:'goal'}}}
 for(const locale of ['en','ru','es']){
  const course='clarity_discover',field=coachCourseProtocolSchema(course,locale).checkpoints[0]
  const guidance=coachCourseProtocolGuidance(course,locale)
  assert.ok(guidance.includes(field.question));assert.match(guidance,/exact authored question as the entire question turn/)
  const words=({en:'I want more time for my family',ru:'Мне нужно больше времени с семьёй',es:'Quiero más tiempo con mi familia'})[locale]
  const hint=coachCourseCheckpointGuidance(course,locale,opening,{},[{role:'assistant',content:field.question}],words)
  assert.ok(hint.includes(checkpointConfirmation(field.question,words,locale)))
  assert.match(hint,/wait for explicit assent/)
  assert.ok(!coachCourseCheckpointGuidance(course,locale,opening,{},[{role:'assistant',content:field.question,interrupted:true}],words).includes(checkpointConfirmation(field.question,words,locale)))
 }
})


test('consented legacy draft reconstructs only exact confirmed fields after the opening',async()=>{
 const {deriveCoachDraftReview}=await import('../lib/personal-coaching/protocol-draft.mjs')
 const {checkpointConfirmation}=await import('../lib/coaching/coach-course-question-binding.mjs')
 const fixtures={en:['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes'],ru:['Да','Меня зовут Анна','Новая тема','Хочу поработать над целью','Спокойно','Да'],es:['Sí','Me llamo Ana','Un tema nuevo','Quiero trabajar en una meta','Tranquila','Sí']}
 for(const [locale,history] of Object.entries(fixtures)){
  const course='goal_result',opening=coachOpeningProgress({turns:history,locale,personaId:'mira'})
  assert.equal(opening.completed,true)
  const q=coachCourseProtocolSchema(course,locale).checkpoints.find(f=>f.id==='goal').question
  const words=({en:'I want to open a new studio',ru:'Хочу открыть новую студию',es:'Quiero abrir un estudio nuevo'})[locale]
  const turns=[...history.map(content=>({role:'user',content})),{role:'assistant',content:q},{role:'user',content:words},{role:'assistant',content:checkpointConfirmation(q,words,locale)},{role:'user',content:history[0]}]
  const protocol={...sample(),personaId:'mira',locale,courseSessionId:course,opening:coachOpeningProtocolSnapshot(opening),turns}
  const review=deriveCoachDraftReview(protocol,course)
  assert.equal(review.events.length,1);assert.equal(review.events[0].quote,words)
  assert.deepEqual(deriveCoachDraftReview({...protocol,turns:[...turns,{role:'assistant',content:q}]},course),review)
  assert.equal(deriveCoachDraftReview({...protocol,turns:turns.slice(0,-1)},course),null)
  assert.equal(deriveCoachDraftReview({...protocol,turns:turns.map((t,i)=>i===turns.length-2?{...t,interrupted:true}:t)},course),null)
  assert.equal(deriveCoachDraftReview({...protocol,opening:{...protocol.opening,name:'Different name'}},course),null)
  assert.equal(deriveCoachDraftReview(protocol,'goal_plan'),null)
  assert.equal(deriveCoachDraftReview({...protocol,dialogueRelease:'clarity-20261129-contact'},course),null)
 }
})

import {draftTranscriptPrefix} from '../lib/personal-coaching/protocol-draft.mjs'
test('long QA capture and immutable Clarity visit attribution coexist in draft, report and export',()=>{
 const visit='8afbf841-49a0-46e1-b5c1-124a116efa29',capturedAt='2026-11-19T20:01:00.000Z'
 const data={...sample(),courseSessionId:'clarity_day_1',turnLayout:'chronological',turns:[
  {role:'assistant',content:'Welcome',coachId:'mira',capturedAt,locale:'en'},
  {role:'user',content:'Original answer '+('words '.repeat(500)).trimEnd(),coachId:'caesar',visitId:visit},
  {role:'assistant',content:'Continue',coachId:'caesar',visitId:visit,authorPersonaId:'caesar',capturedAt,inference:{provider:'gemini_live_free',model:'gemini-3.1-flash-live-preview'}}
 ]}
 const normalized=normalizeMyCoachProtocol(data),draft=normalizeMyCoachDraft({courseSessionId:data.courseSessionId,protocol:data}).protocol
 assert.deepEqual(draft.turns,normalized.turns)
 assert.equal(draft.turns[0].coachId,'mira');assert.equal(draft.turns[0].visitId,undefined)
 assert.equal(draft.turns[1].content,data.turns[1].content)
 assert.equal(draft.turns[1].coachId,'caesar');assert.equal(draft.turns[1].visitId,visit)
 assert.equal(draft.turns[2].authorPersonaId,'caesar')
 const exported=coachQualityTranscript(draft)
 assert.equal(exported.turns[1].visitId,visit);assert.equal(exported.turns[1].coachId,'caesar')
 assert.equal(exported.turns[2].visitId,visit);assert.equal(exported.turns[2].authorPersonaId,'caesar')
 assert.equal(draftTranscriptPrefix(draft,normalized),true)
 const altered={...draft,turns:draft.turns.map((row,i)=>i===2?{...row,coachId:'mira',authorPersonaId:'mira'}:row)}
 assert.equal(draftTranscriptPrefix(draft,altered),false)
 assert.throws(()=>normalizeMyCoachProtocol({...data,turns:data.turns.map((row,i)=>i===2?{...row,authorPersonaId:'mira'}:row)}),/MY_COACH_PROTOCOL_INVALID/)
 assert.throws(()=>normalizeMyCoachProtocol({...data,courseSessionId:'introductory'}),/MY_COACH_PROTOCOL_INVALID/)
})


test('private supervision export audits literal evidence without claiming semantic review or server receipts',async()=>{
 const {coachProtocolEvidenceAudit}=await import('../lib/personal-coaching/protocol-evidence-audit.mjs')
 const {checkpointConfirmation}=await import('../lib/coaching/coach-course-question-binding.mjs')
 for(const locale of ['en','ru','es']){
  const courseSessionId='goal_result',field=coachCourseProtocolSchema(courseSessionId,locale).checkpoints.find(x=>x.id==='goal')
  const quote=({en:'I want to open a studio',ru:'Хочу открыть студию',es:'Quiero abrir un estudio'})[locale]
  const yes=({en:'Yes',ru:'Да',es:'Sí'})[locale]
  const turns=[{role:'assistant',content:field.question},{role:'user',content:quote},{role:'assistant',content:checkpointConfirmation(field.question,quote,locale)},{role:'user',content:yes}]
  const event={fieldId:field.id,status:'confirmed',turnIndex:1,quote,revision:1,binding:{questionTurnIndex:0,confirmationTurnIndex:3}}
  const {COACH_COURSE_FIELD_REVIEW_VERSION}=await import('../lib/coaching/coach-course-protocol-schema.mjs')
  const protocol={...sample(),locale,courseSessionId,turns,courseFieldReview:{version:COACH_COURSE_FIELD_REVIEW_VERSION,courseSessionId,events:[event]}}
  const before=JSON.stringify(protocol)
  const audit=coachProtocolEvidenceAudit(protocol)
  assert.equal(audit.status,'audited');assert.equal(audit.counts.questionBound,1)
  assert.equal(audit.semanticReview,'not_performed');assert.equal(audit.serverReceiptReview,'not_performed')
  assert.equal(audit.overallScore,null);assert.equal(JSON.stringify(protocol),before)
  assert.equal(JSON.stringify(audit).includes(quote),false)
  assert.deepEqual(coachQualityTranscript(protocol).qualityReport,audit)
  const {binding,...manual}=event
  const manualAudit=coachProtocolEvidenceAudit({...protocol,courseFieldReview:{...protocol.courseFieldReview,events:[manual]}})
  assert.equal(manualAudit.counts.clientReviewed,1);assert.equal(manualAudit.counts.questionBound,0)
  const forged=coachProtocolEvidenceAudit({...protocol,courseFieldReview:{...protocol.courseFieldReview,events:[{...event,quote:'forged'}]}})
  assert.equal(forged.status,'unavailable');assert.equal(forged.counts,null)
  const pending=coachProtocolEvidenceAudit({...protocol,courseFieldReview:null,turns:turns.slice(0,2)})
  assert.equal(pending.counts.questionBound,0);assert.equal(pending.counts.needsConfirmation>=1,true)
  const skipped=coachProtocolEvidenceAudit({...protocol,courseFieldReview:{...protocol.courseFieldReview,events:[event,{fieldId:field.id,status:'skipped_by_client',turnIndex:null,quote:'',revision:2}]}})
  assert.equal(skipped.counts.skipped,1);assert.equal(skipped.counts.questionBound,0)
 }
 assert.equal(coachProtocolEvidenceAudit(sample()).status,'unavailable')
})

test('final archive retry reuses the acknowledged revision after a lost response instead of writing a finalized draft',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const save=ui.slice(ui.indexOf('  async function saveProtocol(){'),ui.indexOf('  async function closeProtocolToRating(){'))
 assert.ok(save.includes('protocolSaveInFlightRef.current||protocolSaving'))
 assert.ok(save.includes('let request=protocolSaveRequestRef.current'))
 assert.ok(save.includes("if(request&&request.owner!==owner)throw Error('ACCOUNT_CHANGED')"))
 assert.ok(save.indexOf('if(!request){')<save.indexOf('await autoSaveQueueRef.current?.flush()'))
 assert.ok(save.indexOf('protocolSaveRequestRef.current=request')<save.indexOf("await fetch('/api/app/my-coach/protocol'"))
 assert.ok(save.includes('body:request.body'))
 assert.ok(save.includes('protocolSaveRequestRef.current=null;protocolSaveSnapshotRef.current=null;setProtocolSaveLocked(false)'))
 assert.ok(save.includes('finally{protocolSaveInFlightRef.current=false;setProtocolSaving(false)}'))
})

test('course protocol panel renders the actual grouped checkpoints, not a competing generic GROW summary',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const card=readFileSync(new URL('../components/my-coach-session-state-card.jsx',import.meta.url),'utf8')
 assert.ok(ui.includes('contractKind={sessionContract.kind}'))
 assert.ok(ui.includes('groups={stagePosition.rows.filter(row=>row.coreChildren.length>0)'))
 assert.ok(card.includes("const standardInformation=contractKind==='profile'||contractKind==='free-method'"))
 assert.ok(card.includes("{(standardInformation||contractKind==='acquaintance')&&<section"))
 assert.ok(card.includes("{contractKind==='course-ready'?<details><summary>{captureT.title}"))
 assert.ok(card.includes('data-coach-opening-name'))
 assert.ok(card.includes('data-coach-profile-checklist'))
})

test('final protocol unlocks only before a request is prepared; ambiguous POST retries remain immutable',async()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const save=ui.slice(ui.indexOf('  async function saveProtocol(){'),ui.indexOf('  async function closeProtocolToRating(){'))
 const ref=current=>({current})
 const snapshot={id:'protocol-1',turns:['original']}
 let locked=false,saving=false,saved=false,flushCount=0,postCount=0,ready=false,failPost=true,body,revision=7
 const refs={protocolSaveInFlightRef:ref(false),profileV3BusyRef:ref(false),profileV3FaultRef:ref(false),courseGateBusyRef:ref(false),courseGateAttemptRef:ref(false),protocolOwnerRef:ref('owner'),protocolSaveSnapshotRef:ref(null),restoredProfileProof:ref(null),protocolIdRef:ref('protocol-1'),protocolSaveRequestRef:ref(null),autoSaveRef:ref(true),profileV3Ref:ref(null),courseGateRef:ref(null),turnsRef:ref([]),autoSaveQueueRef:ref({flush:async()=>{flushCount++;return ready?revision:null},stop(){}})}
 const env={...refs,businessRunId:null,protocolMemoryRevisionRef:ref(undefined),protocolMemorySelected:true,memorySettingsRevision:3,setProtocolMemoryResult(){},protocolSaving:false,protocolSaved:false,autoSaveStatus:'active',lang:'en',currentProtocol:()=>({...snapshot}),setProtocolSaveLocked:v=>{locked=v},setProtocolSaving:v=>{saving=v},setProtocolError(){},protocolCopy:{en:{error:'error'}},queuePrivateDraft:()=>true,fetch:async(_url,options)=>{postCount++;if(body)assert.equal(options.body,body);else body=options.body;if(failPost)throw Error('lost response');return {ok:true,status:200,json:async()=>({saved:true,id:snapshot.id})}},setAutoSaveEnabled(){},setProfileV3(){},setProfileV3CanStart(){},setCourseGate(){},setProtocolSaved:v=>{saved=v},setProtocolEditing(){}}
 const execute=new Function(...Object.keys(env),save+'\nreturn saveProtocol()')
 assert.equal(await execute(...Object.values({...env,businessRunId:'purchase',autoSaveStatus:'discarded'})),false)
 assert.equal(refs.protocolIdRef.current,'protocol-1');assert.equal(postCount,0)
 assert.equal(await execute(...Object.values(env)),false)
 assert.equal(locked,false);assert.equal(saving,false);assert.equal(refs.protocolSaveSnapshotRef.current,null);assert.equal(postCount,0)
 ready=true
 assert.equal(await execute(...Object.values(env)),false)
 assert.equal(locked,true);assert.equal(saving,false);assert.equal(postCount,1);assert.equal(flushCount,2)
 assert.equal(refs.protocolSaveSnapshotRef.current.id,snapshot.id);assert.equal(JSON.parse(body).draftRevision,7)
 snapshot.turns=['edited'];revision=8;failPost=false
 assert.equal(await execute(...Object.values(env)),true)
 assert.equal(saved,true);assert.equal(postCount,2);assert.equal(flushCount,2)
 assert.equal(JSON.parse(body).protocol.turns[0],'original')
})

import {thematicScenarioVersion,THEMATIC_EXPANDED_VERSION,sessionBlueprint} from '../lib/coaching/session-blueprint.mjs'
import {coachExpandedGateReadbackMatches} from '../lib/coaching/coach-course-protocol-schema.mjs'
test('expanded session gate pins its exact version through review, coach handoff and archive',()=>{
 const fixtures={ru:{history:['Да','Меня зовут Анна','Новая тема','Хочу поработать над целью','Спокойно','Да'],answer:'работа',yes:'да'},en:{history:['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes'],answer:'work',yes:'yes'},es:{history:['Sí','Me llamo Ana','Un tema nuevo','Quiero trabajar en una meta','Tranquila','Sí'],answer:'trabajo',yes:'sí'}}
 const courses=[...COACH_PROGRAM_SESSIONS,...COACH_COURSE_SESSIONS].filter(item=>thematicScenarioVersion(item.id))
 // Historical gate coverage must not cap the published module roster.
 const courseIds=new Set(courses.map(item=>item.id))
 assert.equal(courseIds.size,courses.length)
 // Preserve each historical scenario by identity rather than a count.
 // Tarot and any future published manifest editions are checked below.
 for(const id of ['business_strategy','business_design','business_transformation','business_execution',
  'clarity_discover','clarity_understand','clarity_support','clarity_direction',
  'life_direction','inner_compass','main_vector','strengths_resources','obstacles_patterns',
  'new_possibilities','actions_steps','integration','goal_result'])assert.ok(courseIds.has(id),'missing historical gate coverage: '+id)
 for(const topic of STANDARD_SCENARIO_TOPICS)assert.ok(courseIds.has(topic.id),'missing gate coverage: '+topic.id)
 for(const item of courses)for(const [locale,f] of Object.entries(fixtures)){
  const course=item.id,version=thematicScenarioVersion(course),personaId='mira',opening=coachOpeningProgress({turns:f.history,locale,personaId})
  const schema=coachCourseProtocolSchema(course,locale,{scenarioVersion:version})
  let value={courseSessionId:course,revision:1,protocol:{...sample(),personaId,locale,courseSessionId:course,courseScenarioVersion:version,turnLayout:'chronological',opening:coachOpeningProtocolSnapshot(opening),turns:f.history.map(content=>({role:'user',content}))}}
  let n=0
  const step=(action,extra={})=>{const input={action,id:value.protocol.id,revision:value.revision,consent:true,requestId:'00000000-0000-4000-8000-'+String(++n).padStart(12,'0'),...extra};const next=coachCourseGateTransition(value,input,'2026-11-28T18:12:00.000Z');value={...value,...next,revision:value.revision+1};const view=coachCourseGateView(value);assert.ok(coachExpandedGateReadbackMatches(course,locale,value.protocol.turns,view));return view}
  let view=step('course-gate-start');assert.equal(view.scenarioVersion,version);assert.equal(view.total,schema.checkpoints.length);assert.equal(view.prompt.fieldId,schema.checkpoints[0].id)
  view=step('course-gate-answer',{promptId:view.prompt.id,content:f.answer});assert.equal(view.prompt.kind,'confirm');view=step('course-gate-answer',{promptId:view.prompt.id,content:f.yes});assert.equal(view.acceptedCount,1);const first=view.review.events[0],pending=view.prompt.fieldId
  // Existing encrypted drafts have only the question ID from their prior delivery.
  const originalQuestion=view.prompt.questionId
  delete value.courseGate.prompt.pendingQuestionId
  view=step('course-gate-continue',{coachId:'max',resumeConfirmed:true});assert.equal(view.activeCoachId,'max');assert.equal(view.prompt.fieldId,pending);assert.deepEqual(view.review.events[0],first);assert.equal(view.scenarioVersion,version)
  assert.equal(view.prompt.pendingQuestionId,originalQuestion)
  assert.notEqual(view.prompt.questionId,originalQuestion)
  assert.ok(coachCourseGateArchiveMatches(value,{...value.protocol,courseFieldReview:view.review}));assert.equal(coachCourseGateArchiveMatches(value,{...value.protocol,courseSessionId:'introductory',courseFieldReview:view.review}),false)
  assert.equal(coachExpandedGateReadbackMatches(course,locale,value.protocol.turns,{...view,scenarioVersion:null}),false);assert.equal(coachExpandedGateReadbackMatches(course,locale,value.protocol.turns,{...view,total:view.total+1}),false)
  assert.equal(coachExpandedGateReadbackMatches(course,locale,value.protocol.turns,{...view,prompt:{...view.prompt,fieldId:'forged'}}),false)
 }
})

test('a published edition drives the first gate, literal echo and receipt readback',async()=>{
 const {authoredProtocolTemplates}=await import('../lib/coaching/protocol-template-seed.mjs')
 const template=authoredProtocolTemplates().find(row=>row.current&&row.template.sessionId==='life_direction').template
 const course=template.sessionId,version=template.schemaVersion,personaId='mira',locale='en'
 const history=['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes']
 const seededQuestion=template.fields[0].question.en
 template.fields[0].question.en='What part of your work would you like to talk about today?'
 const opening=coachOpeningProgress({turns:history,locale,personaId})
 let value={courseSessionId:course,revision:1,protocol:{...sample(),personaId,locale,courseSessionId:course,courseScenarioVersion:version,
  turnLayout:'chronological',opening:coachOpeningProtocolSnapshot(opening),turns:history.map(content=>({role:'user',content}))}}
 const step=(action,extra={})=>{
  const next=coachCourseGateTransition(value,{action,id:value.protocol.id,revision:value.revision,consent:true,
    requestId:'00000000-0000-4000-8000-'+String(value.revision).padStart(12,'0'),...extra},'2026-11-28T18:12:00.000Z',template)
  value={...value,...next,revision:value.revision+1}
  return coachCourseGateView(value,template)
 }
 let view=step('course-gate-start')
 assert.equal(view.prompt.text,template.fields[0].question.en)
 view=step('course-gate-answer',{promptId:view.prompt.id,content:'work'})
 view=step('course-gate-answer',{promptId:view.prompt.id,content:'yes'})
 assert.equal(view.review.events[0].quote,'work')
 assert.ok(coachExpandedGateReadbackMatches(course,locale,value.protocol.turns,view,template))
 template.fields[0].question.en=seededQuestion
 assert.equal(coachExpandedGateReadbackMatches(course,locale,value.protocol.turns,view,template),false)
})

import {THEMATIC_TRANSCRIPT_REVIEW_VERSION} from '../lib/coaching/session-blueprint.mjs'
import {deriveCoachDraftReview,coachConversationReviewMatches} from '../lib/personal-coaching/protocol-draft.mjs'
import {checkpointConfirmation as thematicTranscriptEcho} from '../lib/coaching/coach-course-question-binding.mjs'
test('expanded conversational review is reproducible from the exact transcript, never a server-issued gate',()=>{
 for(const locale of ['en','ru','es']){
  const history=({en:['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes'],ru:['Да','Меня зовут Анна','Новая тема','Хочу поработать над целью','Спокойно','Да'],es:['Sí','Me llamo Ana','Un tema nuevo','Quiero trabajar en una meta','Tranquila','Sí']})[locale];
  const courseSessionId='business_strategy',courseScenarioVersion=THEMATIC_EXPANDED_VERSION,personaId='mira';
  const opening=coachOpeningProgress({turns:history,locale,personaId});assert.ok(opening.completed);
  const field=coachCourseProtocolSchema(courseSessionId,locale,{scenarioVersion:courseScenarioVersion}).checkpoints.find(x=>x.id==='strategy_tradeoffs');
  const quote=({en:'We need to limit the cost of testing.',ru:'Нужно ограничить стоимость проверки.',es:'Necesitamos limitar el coste de la prueba.'})[locale];
  const turns=[...history.map(content=>({role:'user',content})),{role:'assistant',content:field.question},{role:'user',content:quote},{role:'assistant',content:thematicTranscriptEcho(field.question,quote,locale)},{role:'user',content:({en:'yes',ru:'да',es:'sí'})[locale]},{role:'assistant',content:({en:'Thank you.',ru:'Спасибо.',es:'Gracias.'})[locale]}];
  const protocol={...sample(),locale,personaId,courseSessionId,courseScenarioVersion,turnLayout:'chronological',opening:coachOpeningProtocolSnapshot(opening),turns};
  const review=deriveCoachDraftReview(protocol,courseSessionId);assert.equal(review.version,THEMATIC_TRANSCRIPT_REVIEW_VERSION);assert.equal(review.events.length,1);assert.equal(review.events[0].fieldId,field.id);assert.ok(coachConversationReviewMatches({...protocol,courseFieldReview:review}));
  assert.equal(coachConversationReviewMatches({...protocol,courseFieldReview:{...review,events:[]}}),false);
  assert.equal(coachConversationReviewMatches({...protocol,courseFieldReview:{...review,version:'hh-coach-thematic-review-v2'}}),false);
  assert.equal(deriveCoachDraftReview({...protocol,turns:turns.slice(0,-1)},courseSessionId)?.events.length,0);
  assert.equal(deriveCoachDraftReview({...protocol,turns:turns.slice(0,-2)},courseSessionId)?.events.length,0);
  assert.equal(deriveCoachDraftReview(normalizeMyCoachProtocol({...protocol,turns:turns.slice(0,-1)}),courseSessionId)?.events.length,0);
  assert.equal(deriveCoachDraftReview({...protocol,courseScenarioVersion:undefined},courseSessionId),null);
  assert.equal(normalizeMyCoachProtocol({...protocol,courseFieldReview:review}).courseScenarioVersion,courseScenarioVersion);
  assert.throws(()=>normalizeMyCoachProtocol({...protocol,courseScenarioVersion:undefined,courseFieldReview:review}));
 }
})


// Each registered persona/locale has its own recovery case in the existing
// coaching release suite. This is a pure checkpoint contract, not a provider
// or authenticated browser E2E, and does not grant an entitlement.
import {COACH_PERSONAS as recoveryPersonas,COACH_LOCALES as recoveryLocales} from '../lib/coaching/persona-registry.mjs'
import {coachDraftDurationExtends as qaRecoveryDuration} from '../lib/personal-coaching/protocol-draft.mjs'
const recoveryCopy={
 en:['I want to finish my project.','What would help?','I have a plan.','What is your first step?','I have a different plan.'],
 ru:['Я хочу закончить проект.','Что поможет?','У меня есть план.','Какой первый шаг?','У меня другой план.'],
 es:['Quiero terminar mi proyecto.','¿Qué ayudaría?','Tengo un plan.','¿Cuál es tu primer paso?','Tengo otro plan.'],
}
for(const {id:personaId} of recoveryPersonas)for(const locale of recoveryLocales){
 test('recovery contract / '+personaId+' / '+locale,()=>{
  const [goal,question,pending,reply,changed]=recoveryCopy[locale]
  const at='2026-11-19T20:00:00.000Z'
  const before={id,personaId,locale,startedAt:at,durationSeconds:61,turns:[
   {role:'user',content:goal,locale,capturedAt:at},
   {role:'assistant',content:question,locale,coachId:personaId,interrupted:true,inference:{provider:'gemini_live_free',model:'synthetic-fixture'}},
   {role:'user',content:pending,locale,unanswered:true},
  ]}
  const after=structuredClone(before)
  delete after.turns[2].unanswered
  after.turns.push({role:'assistant',content:reply,locale,coachId:personaId})
  after.durationSeconds=75
  assert.equal(draftTranscriptPrefix(before,after),true,'acknowledged prefix and pending turn retained')
  assert.equal(qaRecoveryDuration(before,after),true,'elapsed time continues')
  assert.equal(draftTranscriptPrefix(before,structuredClone(before)),true,'same checkpoint retry is compatible')
  const mutate=fn=>{const copy=structuredClone(after);fn(copy);return copy}
  assert.equal(draftTranscriptPrefix(before,mutate(x=>{x.id='7afbf841-49a0-46e1-b5c1-124a116efa28'})),false)
  assert.equal(draftTranscriptPrefix(before,mutate(x=>{x.personaId=personaId==='mira'?'max':'mira'})),false)
  assert.equal(draftTranscriptPrefix(before,mutate(x=>{x.turns[0].content=changed})),false)
  assert.equal(draftTranscriptPrefix(before,mutate(x=>{delete x.turns[1].interrupted})),false)
  assert.equal(draftTranscriptPrefix(before,mutate(x=>{delete x.turns[1].inference})),false)
  assert.equal(draftTranscriptPrefix(before,mutate(x=>{x.turns[1].coachId='unknown'})),false)
  assert.equal(draftTranscriptPrefix(before,mutate(x=>{x.turns.pop()})),false,'no imaginary reply')
  assert.equal(qaRecoveryDuration(before,mutate(x=>{x.durationSeconds=0})),false)
  assert.equal(qaRecoveryDuration(before,mutate(x=>{delete x.durationSeconds})),false)
 })
}

test('one thematic answer queues distinct volunteered topics and each still needs its own confirmation',()=>{
 const locale='en',personaId='mira',course='life_direction',version=thematicScenarioVersion(course)
 const openingTurns=['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes']
 const opening=coachOpeningProtocolSnapshot(coachOpeningProgress({turns:openingTurns,locale,personaId}))
 const schema=coachCourseProtocolSchema(course,locale,{scenarioVersion:version})
 const byId=id=>schema.checkpoints.find(row=>row.id===id)
 const wishes='I hope to find a calmer job',direction='I want to explore a move into teaching'
 const compound='I work long days; '+byId('wishes').label+': '+wishes+'; '+byId('direction').label+': '+direction
 let value={courseSessionId:course,revision:1,protocol:{...sample(),personaId,locale,courseSessionId:course,
  courseScenarioVersion:version,turnLayout:'chronological',opening,
  turns:openingTurns.map(content=>({role:'user',content}))}}
 const step=(action,extra={})=>{
  const input={action,id:value.protocol.id,revision:value.revision,consent:true,
    requestId:'00000000-0000-4000-8000-'+String(value.revision).padStart(12,'0'),...extra}
  const result=coachCourseGateTransition(value,input,'2026-11-26T18:12:00.000Z')
  value={...value,...result,revision:value.revision+1}
  return coachCourseGateView(value)
 }
 let view=step('course-gate-start')
 const answer=content=>step('course-gate-answer',{promptId:view.prompt.id,content})
 view=answer(compound)
 assert.equal(view.acceptedCount,0)
 view=answer('yes')
 assert.equal(view.prompt.fieldId,'wishes')
 assert.equal(view.volunteeredAnswer.quote,wishes)
 assert.equal(value.protocol.turns[view.volunteeredAnswer.sourceTurnIndex].content,compound)
 assert.equal(view.acceptedCount,1)
 view=answer(wishes)
 assert.equal(view.prompt.kind,'confirm')
 assert.equal(view.acceptedCount,1)
 view=answer('yes')
 assert.equal(view.acceptedCount,2)
 assert.equal(view.prompt.fieldId,'direction')
 assert.equal(view.volunteeredAnswer.quote,direction)
})

test('volunteered topic parsing keeps literal multilingual clauses and discards conflicts',async()=>{
 const {checkpointVolunteeredAnswers}=await import('../lib/coaching/coach-course-question-binding.mjs')
 for(const [locale,id,quote] of [['ru','direction','Хочу перейти в преподавание'],['es','direction','Quiero explorar un empleo en docencia']]){
  const fields=coachCourseProtocolSchema('life_direction',locale).checkpoints
  const label=fields.find(row=>row.id===id).label
  assert.deepEqual(checkpointVolunteeredAnswers(fields,label+': '+quote),[{fieldId:id,quote}])
  assert.deepEqual(checkpointVolunteeredAnswers(fields,label+': '+quote+'; '+label+': Different direction'),[])
 }
 const business=coachCourseProtocolSchema('business_strategy','en').checkpoints
 assert.deepEqual(checkpointVolunteeredAnswers(business,'We have two clients. Strategic options: Add a service. Goal and success criteria: Reach four clients.'),[
  {fieldId:'strategic_options',quote:'Add a service.'},{fieldId:'goal_success',quote:'Reach four clients.'},
 ])
})

test('private checkpoint recall leaves the existing checkpoint write quota available',()=>{
 const route=readFileSync(new URL('../app/api/app/my-coach/draft/route.js',import.meta.url),'utf8')
 assert.match(route,/op:'my-coach-course-memory-recall'[^\n]+20,3600/)
 assert.match(route,/op:'my-coach-course-gate'[^\n]+120,3600/)
})

test('authenticated draft continuation remains accessible before greeting playback without an unsolicited form',()=>{
 const greeting=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
 const dialogue=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 assert.match(dialogue,/resumeControl=\{protocolOwnerReady&&/)
 assert.match(greeting,/\{accountSaving&&resumeControl&&\(savedSessions\.length>0\|\|resumeCursor\|\|resumeError\)&&!portraitFeed&&<button[^>]*data-coach-resume-trigger[^>]*aria-haspopup="dialog"/)
 assert.match(greeting,/\{resumePickerOpen&&!entryRecoveryVisible&&resumeControl&&<dialog[^>]*data-coach-resume-dialog/)
 assert.match(greeting,/<div className=\{styles\.resumeBelow\}>\{resumeControl\}/)
 assert.doesNotMatch(greeting,/\{resumeControl&&<div ref=\{resumePanel\}/)
 const resumeTrigger=greeting.indexOf('data-coach-resume-trigger')
 const quickActions=greeting.indexOf('data-coach-approved-quick-actions')
 const regularActions=greeting.indexOf('data-coach-greeting-main-actions')
 const expressActions=greeting.indexOf('data-express-relax-entry')
 assert.match(greeting,/\{!expressIntent&&!quickLanding&&<div[^>]*data-coach-greeting-main-actions data-greeting-actions-visible=\{greetingStarted\?'true':'false'\} aria-hidden=\{!greetingStarted\} inert=\{!greetingStarted\}/)
 assert.match(greeting,/\{quickLanding&&<div[^>]*data-coach-approved-quick-actions data-greeting-actions-visible=\{greetingStarted\?'true':'false'\} aria-hidden=\{!greetingStarted\} inert=\{!greetingStarted\}/)
 assert.match(greeting,/\{expressIntent&&<div[^>]*data-express-relax-entry/)
 assert.ok(resumeTrigger>=0&&quickActions>resumeTrigger&&regularActions>quickActions&&expressActions>resumeTrigger)
 assert.match(greeting,/onResumeSession\(entry\.item\)/)
})

test('coach biography remains on greeting and cannot return in an accepted session with idle voice',()=>{
  const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
  const greeting=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
  assert.match(greeting,/<MyCoachInlineProfile personaId=/)
  assert.doesNotMatch(ui,/MyCoachInlineProfile/)
  assert.match(ui,/const showCoachProfile=!greetingAccepted&&!sessionHasStarted/)
  assert.match(ui,/\{showCoachProfile&&<button[^>]*data-coach-profile-open/)
  assert.match(ui,/\{showCoachProfile&&coachProfileOpen&&<MyCoachCompactProfile/)
  assert.match(ui,/data-coach-prestart-profile=\{showCoachProfile\?'true':'false'\}/)
  assert.match(ui,/if\(!showCoachProfile\)\{coachProfileOpenRef\.current=false;setCoachProfileOpen\(false\)\}/)
})
import './coach-express-intro.test.mjs'

import './coach-express-relay.test.mjs'

import {parseProtocolRating} from '../lib/coaching/protocol-rating.mjs'
test('shared rating validation accepts exact spoken EN/RU/ES numbers and rejects ambiguity',()=>{
 for(const [text,expected] of [['ноль',0],['восемь',8],['семь баллов из 10',7],['eight out of 10',8],['cero',0],['diez puntos',10],['6/10',6],['10',10],['0',0],['five.',5]])assert.equal(parseProtocolRating(text),expected,text)
 for(const text of ['примерно семь','семь или восемь','8–9','8/5','two or three','maybe 7','7?','5.5','-1','11','очень сильно','not sure','',null])assert.equal(parseProtocolRating(text),null,String(text))
 assert.equal(parseProtocolRating('50',{min:0,max:100}),50)
 assert.equal(parseProtocolRating('0',{min:1,max:10}),null)
 assert.equal(parseProtocolRating('7/100',{min:0,max:100}),7)
})
test('common protocol reducer preserves exact spoken rating and waits for durable ACK',()=>{
 let state=createCoachProtocolGate({sessionId:'visit',courseSessionId:'goal_plan',fields:[{id:'stress_before',kind:'rating',min:0,max:10}]})
 let n=0
 const step=(type,extra={})=>state=transitionCoachProtocolGate(state,{type,id:'event-'+(++n),sessionId:'visit',courseSessionId:'goal_plan',coachId:'mira',fieldId:'stress_before',expectedRevision:state.revision,questionId:'question-1',...extra})
 step('issue');step('delivery',{final:true,deliveryId:'delivery-1'})
 step('answer',{deliveryId:'delivery-1',final:true,turnId:'turn-1',text:'восемь баллов из 10'})
 assert.equal(state.pending.candidate.value,8);assert.equal(state.pending.candidate.quote,'восемь баллов из 10')
 assert.equal(state.accepted.stress_before,undefined)
 step('save_ack',{receipt:state.pending.candidate.receipt,durableRevision:1})
 assert.equal(state.accepted.stress_before.value,8)
 assert.equal(state.accepted.stress_before.durableRevision,1)
})
test('fresh encrypted protocol insert requires exact owner readback before success',()=>{
 const store=readFileSync(new URL('../lib/app/personal-coaching.js',import.meta.url),'utf8')
 const body=store.slice(store.indexOf('async function addSavedProtocol('),store.indexOf('async function migrateLegacyMyCoachProtocols('))
 assert.match(body,/await readSavedProtocolInTransaction\(db, actor, config, id,\{withTemplate:false\}\)/)
 assert.match(body,/if \(!sameSavedProtocol\(existing, protocol\)\)/)
 assert.ok(body.indexOf('await readSavedProtocolInTransaction')<body.indexOf('return {saved:true'))
 assert.doesNotMatch(body,/if \(rows.length\) return/)
})


test('uncertain speech cannot authorize a protocol decision and reopening initial consent revokes dependent permissions',()=>{
 const fields=[{id:'ready',kind:'consent'},{id:'practice',kind:'consent',requiresConsent:'ready'},{id:'result',kind:'rating',min:0,max:10,requiresConsent:'practice'}];let state=createCoachProtocolGate({sessionId:'session',courseSessionId:'course',fields});let n=0
 const step=(type,fieldId,extra={})=>state=transitionCoachProtocolGate(state,{id:'e'+(++n),type,sessionId:'session',courseSessionId:'course',coachId:'mira',fieldId,expectedRevision:state.revision,...extra})
 const accept=(fieldId,q,text,revision)=>{
  step('issue',fieldId,{questionId:q});step('delivery',fieldId,{questionId:q,deliveryId:'d'+q,final:true});step('answer',fieldId,{questionId:q,deliveryId:'d'+q,turnId:'t'+q,text,final:true});step('save_ack',fieldId,{questionId:q,receipt:state.pending.candidate.receipt,durableRevision:revision})
 }
 step('issue','ready',{questionId:'q0'});step('delivery','ready',{questionId:'q0',deliveryId:'d0',final:true});step('answer','ready',{questionId:'q0',deliveryId:'d0',turnId:'t0',text:'да',final:true,recognitionUncertain:true});assert.equal(state.pending.phase,'clarify');assert.equal(state.accepted.ready,undefined)
 accept('ready','q1','да',1);accept('practice','q2','да',2);accept('result','q3','7',3);assert.equal(state.accepted.result.value,7)
 step('reopen','ready',{explicitCorrection:true,turnId:'reopen'});assert.deepEqual(state.accepted,{});assert.equal(coachProtocolGateNext(state).fieldId,'ready');assert.ok(state.history.length>10)
})


test('shared protocol rejects literal speech-repair requests, hesitation and filler as personal facts',()=>{
 for(const value of ['не расслышал','что вы имеете в виду','не понял вопрос','I did not understand','no entendí','стоп','please stop'])assert.equal(protocolAnswerClass(value),'control',value)
 assert.equal(protocolAnswerClass('нет, не так'),'deny')
 for(const value of ['сложно сказать','не совсем уверен','пока не знаю','эм','хм','hard to say','no estoy seguro','um'])assert.equal(protocolAnswerClass(value),'ambiguous',value)
 for(const value of ['Я чувствую напряжение в плечах','I need more quiet at home','Siento tensión en el cuello'])assert.equal(protocolAnswerClass(value),'candidate',value)
})

// Required private coaching specialist: contextual reflection is never practice consent.
import {EXPRESS_RELAX_LESSONS as livingCoachLessons,expressRelaxReflectionInstruction as contextualReflection} from '../lib/coaching/express-relax.mjs'
import {selectLivingCoachSupportCue as contextualCue} from '../lib/coaching/living-coach-context-library.mjs'
test('contextual reflection uses only verified neutral preferences and preserves separate consent',()=>{
 for(const lesson of livingCoachLessons)for(const locale of ['en','ru','es']){
  for(const supportContext of ['quiet','calm','support']){
   const cue=contextualCue(lesson.coachId,locale,supportContext)
   const instruction=contextualReflection(lesson.coachId,locale,{nonpersonal:true,supportContext})
   assert.ok(cue?.text);assert.ok(instruction.includes(cue.text))
   assert.match(instruction,/Do not treat agreement with the perspective as consent to practice/)
   assert.match(instruction,/no inferred emotional or health labels, real personal details, private history, restored answers or scores/)
  }
  const invalid='private-synthetic-sentinel-not-a-neutral-choice'
  assert.equal(contextualCue(lesson.coachId,locale,invalid),null)
  const instruction=contextualReflection(lesson.coachId,locale,{nonpersonal:true,supportContext:invalid})
  assert.match(instruction,/offer no catalog wisdom/);assert.ok(!instruction.includes(invalid))
 }
})

test('archive and PDF retain the recorded session locale even when cabinet language changes',()=>{
 const labels={ru:['Имя:','Продолжение: Новая тема','Фокус: Цель','Шаги:','Исследование'],en:['Name:','Continuity: New topic','Focus: Goal','Steps:','Explore'],es:['Nombre:','Continuidad: Tema nuevo','Enfoque: Meta','Pasos:','Exploración']}
 for(const locale of ['ru','en','es']){
  const obj={...sample(),locale,opening:{version:'hh-coach-opening-v1-20261122',completed:false,declined:false,name:'Anna',continuity:'new',focus:'goal',feelings:'',invitationQuote:'',confirmedQuote:'',checkmarks:{invitation:false,name:true,continuity:true,focus:true,feelings:false,confirmation:false}}}
  for(const uiLocale of ['ru','en','es'])for(const documentKind of ['combined','protocol','transcript']){
   const out=myCoachProtocolPdfOptions(obj,{locale:uiLocale,documentKind})
   assert.equal(out.locale,locale)
   if(documentKind!=='transcript')for(const label of labels[locale].slice(0,4))assert.ok(out.protocolOverview.includes(label),label)
   if(documentKind!=='protocol'){assert.ok(out.entries[0].reflection.includes(labels[locale][4]));assert.ok(out.entries[0].question.includes(obj.turns[0].content))}
  }
 }
 const archive=readFileSync(new URL('../components/app/my-coaching-plan.jsx',import.meta.url),'utf8')
 const draft=readFileSync(new URL('../components/app/my-coach-draft-archive.jsx',import.meta.url),'utf8')
 assert.match(archive,/const recordLocale=protocolRecordLocale\(protocol\)/)
 assert.match(archive,/data-protocol-locale=\{lang\}/)
 assert.match(draft,/const lang=protocolRecordLocale\(item\.protocol\)/)
 assert.match(draft,/data-protocol-locale=\{lang\}/)
})

test('canonical protocol page links remain exact, localized and free of credentials',async()=>{
 const {protocolPageHref,protocolPageAuthPath,protocolPageNotice,protocolPageSelection,sameProtocolPageRevision}=await import('../lib/app/my-coach-protocol-page.mjs')
 const {safePageAuthReturnPath,pageAuthSuccessPath}=await import('../lib/app/page-auth-continuation.mjs')
 const id='12345678-1234-4234-8234-123456789abc',other='12345678-1234-4234-8234-123456789abd'
 for(const locale of ['ru','en','es']){
  const path='/'+locale+'/app/protocols/'+id
  assert.equal(protocolPageHref(locale,id.toUpperCase()),path)
  assert.equal(protocolPageAuthPath(path,locale),true)
  assert.equal(safePageAuthReturnPath(path,'my-coach-action',locale),true)
  assert.equal(pageAuthSuccessPath(path,'my-coach-action',locale),path+'?hh_resume=my-coach-action')
  assert.equal(safePageAuthReturnPath(path,'goal-daybook',locale),false)
  for(const invalid of [path+'?coach=mira',path+'#token',path+'/',path.replace(id,'..'),'//evil.test'+path,'https://evil.test'+path]){
   assert.equal(protocolPageAuthPath(invalid,locale),false)
   assert.equal(safePageAuthReturnPath(invalid,'my-coach-action',locale),false)
  }
  const notice=protocolPageNotice(locale,id)
  assert.equal(notice.url,'https://holistichouse.vercel.app'+path)
  assert.equal(notice.disablePreview,true)
 }
 const draft={kind:'draft',draft:{id,revision:1,protocol:{id,locale:'ru',provenance:'client_autosaved_unreviewed_draft'}}}
 const saved={kind:'saved',protocol:{id,locale:'ru',provenance:'client_reviewed_dialogue',savedAt:'2026-12-05T12:00:00Z'}}
 assert.equal(protocolPageSelection(draft,id),draft)
 assert.equal(protocolPageSelection(saved,id),saved)
 assert.equal(protocolPageSelection(draft,other),null)
 assert.equal(protocolPageSelection({...saved,protocol:{...saved.protocol,provenance:'fictional'}},id),null)
 assert.equal(sameProtocolPageRevision(draft,saved,id),false)
 assert.equal(sameProtocolPageRevision(draft,{...draft,draft:{...draft.draft,revision:2}},id),false)
 assert.equal(sameProtocolPageRevision(saved,saved,id),true)
})

test('canonical page accepts only the exact reserved verified journal projection',async()=>{
 const {protocolPageSelection,sameProtocolPageRevision}=await import('../lib/app/my-coach-protocol-page.mjs')
 const {coachFormatJournalText,COACH_FORMAT_JOURNAL_TAG}=await import('../lib/coaching/coach-format-journal-contract.mjs')
 const id='12345678-1234-4234-8234-123456789abc'
 const view={protocolId:id,courseRunId:'run',programId:'program',sessionId:'session',variant:'normal',templateVersion:'v1',locale:'ru',coachId:'coach',revision:1,status:'reviewed',title:'Session',durationSeconds:1200,stages:[{id:'stage',label:'Stage',total:1,saved:1,skipped:0,active:false}],fields:[{id:'field',stageId:'stage',label:'Field',kind:'rating',status:'saved',value:7}],next:null,courseCompletionVerified:false}
 const entry={id,revision:2,kind:'note',goalId:null,tags:[COACH_FORMAT_JOURNAL_TAG],locale:'ru',text:coachFormatJournalText(view),coachFormatProtocol:view}
 const result={kind:'journal',entry}
 assert.equal(protocolPageSelection(result,id),result)
 assert.equal(protocolPageSelection({kind:'journal',entry:{...entry,tags:[]}},id),null)
 assert.equal(protocolPageSelection({kind:'journal',entry:{...entry,id:'12345678-1234-4234-8234-123456789abd'}},id),null)
 assert.equal(protocolPageSelection({kind:'journal',entry:{...entry,revision:3}},id),null)
 assert.equal(sameProtocolPageRevision(result,result,id),true)
 const next={kind:'journal',entry:{...entry,revision:3,coachFormatProtocol:{...view,revision:2}}}
 assert.equal(sameProtocolPageRevision(result,next,id),false)
})

// Verify the immutable source archive and separately pinned compatible runtime.
import './coach-scenario-source-releases.test.mjs'
import './my-coach-draft-durability.test.mjs'
import './profile-draft-outbox.test.mjs'

// Keep the new local Dreams archive contract inside the existing mandatory specialist suite.
import './dreams-safe-place.test.mjs'
