import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {threeJourneyOpening} from '../lib/holistic-support/three-journeys.mjs'
import {readWaveGoalMenu} from '../lib/holistic-support/wave-goal-dialogue.mjs'
import {v3Context,v3FreeDiagnosticStart} from '../lib/crm/telegram-ai-diagnostic-v3.mjs'
import {SECRETARY_MODES} from '../lib/assist/secretary-modes.mjs'
import {telegramSupportFirstQuestion} from '../lib/crm/telegram-support-quiz.mjs'
import {aliFreeDiagnosticFirst,FREE_DIAGNOSTIC_MODE} from '../lib/assist/ali-free-diagnostic.mjs'
import * as recovery from '../lib/crm/telegram-wave-recovery.mjs'

const first='01000000-0000-4000-8000-000000000001'
const next='01000000-0000-4000-8000-000000000002'
const older='01000000-0000-4000-8000-000000000003'
const now=100000
const tail=[{role:'assistant',text:threeJourneyOpening('therapy','en')}]
const session={conversationKind:'general',turns:tail,pending:null,summary:null}
const psychologist={mode:SECRETARY_MODES.PSYCHOLOGIST,intakeStage:'situation',intakeSlots:{},turns:[],pending:null,summary:null}
const free={mode:FREE_DIAGNOSTIC_MODE,intakeStage:'goal',intakeSlots:{},turns:[],pending:null,summary:null,
 verifiedTelegramUserId:'10001234'};

test('free diagnostic S00 opens the questionnaire only after Start and can resume its exact draft progress',()=>{
 const opening=recovery.telegramFreeWaveOffer(free,'en',now,'deadbeef')
 assert.match(opening.text,/\/wave_start_deadbeef/)
 assert.doesNotMatch(opening.text,new RegExp(aliFreeDiagnosticFirst('en').slice(0,18),'u'))
 const waiting=v3Context({...free,waveOffer:opening.offer})
 assert.equal(recovery.telegramFreeWaveNeeded(waiting,now),true)
 const started=recovery.confirmTelegramWave(waiting,'/wave_start_deadbeef','en',now,first)
 assert.equal(started.text,aliFreeDiagnosticFirst('en'))
 assert.equal(started.context.waveJourney.protocolId,first)
 assert.equal(recovery.telegramFreeWaveNeeded(v3Context(started.context),now),false)
 const draft={...started.context,intakeStage:'ready',intakeSlots:{goal:'Private goal',challenge:'Private challenge'},
  ownerNotices:{goal:36,challenge:37},freeRetryStage:'situation',
  turns:[{role:'user',text:'Private goal and challenge'}]}
 const offered=recovery.telegramFreeWaveOffer(draft,'en',now,'abcd0123')
 assert.match(offered.text,/\/wave_continue_abcd0123/)
 assert.match(offered.text,/\/wave_restart_abcd0123/)
 assert.doesNotMatch(offered.text,/Private goal|Private challenge/)
 const sealed=v3Context({...draft,waveOffer:offered.offer})
 assert.equal(recovery.confirmTelegramWave(sealed,'/wave_continue_abcd0123','en',now+300000,next),null)
 const kept=recovery.confirmTelegramWave(sealed,'/wave_continue_abcd0123','en',now,next)
 assert.equal(kept.context.intakeStage,'situation')
 assert.equal(kept.context.waveJourney.protocolId,first)
 assert.deepEqual(kept.context.intakeSlots,draft.intakeSlots)
 assert.equal(kept.context.freeRetryStage,'situation')
 assert.equal(kept.context.verifiedTelegramUserId,free.verifiedTelegramUserId)
 const reset=recovery.confirmTelegramWave(sealed,'/wave_restart_abcd0123','en',now,next)
 assert.equal(reset.context.waveJourney.protocolId,next)
 assert.equal(reset.context.intakeStage,'goal')
 assert.deepEqual(reset.context.intakeSlots,{})
 assert.deepEqual(reset.context.ownerNotices,draft.ownerNotices)
 assert.doesNotMatch(JSON.stringify(reset.context.turns),/Private goal and challenge/)
})

test('free diagnostic restart cannot replace a linked case or any verified package phase',()=>{
 const draft={...free,intakeSlots:{goal:'Current draft'},turns:[{role:'user',text:'Current draft'}]}
 const offer=recovery.telegramFreeWaveOffer(draft,'en',now,'deadbeef').offer
 for(const fields of [
  {mediaStep:'drawing'},{mediaStep:'review',mediaReceipts:{drawing:{status:'skipped'}}},
  {formReceipt:{status:'received',referenceCode:'HH-0123456789AB'}},
  {linkedBusinessReference:'HH-0123456789AB'},{serviceRequest:'personal_review'},
 ]){
  const context={...draft,...fields,waveOffer:offer}
  assert.equal(recovery.telegramFreeWaveNeeded(context,now),false)
  assert.equal(v3Context(context).waveOffer,undefined)
  assert.equal(recovery.confirmTelegramWave(context,'/wave_restart_deadbeef','en',now,next),null)
 }
})

test('the free diagnostic transaction offers S00 only for the consented conversation before media',async()=>{
 const source=readFileSync(new URL('../lib/crm/telegram-ai-diagnostic-v3-service.js',import.meta.url),'utf8')
 const from=source.indexOf('    // S00 for the consented Telegram conversations.')
 const to=source.indexOf('    // Booking remains',from)
 const updates=[]
 const context={
  ctx:free,row:{stage:'interview',ai_consent_at:'consented'},current:{},serviceAllowed:true,chatAllowed:true,
  event:{},action:null,raw:'Private first reply',lang:'en',canReply:true,updateId:42,nextCount:3,
  db:{},keys:{business:'business',user:'user'},config:{},copy:{busy:'Busy'},chat:{},
  generalReentry:false,psychologistReentry:false,freeReentry:false,Date:{now:()=>now},randomUUID:()=>first,today:()=>1,
  SECRETARY_MODES,FREE_DIAGNOSTIC_MODE,telegramSupportFirstQuestion,voiceConsentValid:()=>false,
  freePackageStatusIntent:()=>false,freeCoreAnswersReady:()=>false,...recovery,
  updateRow:async(_db,_business,_user,_sql,args)=>updates.push(args),encryptContext:(_row,state)=>state,
  v3ChatPreConsentSafetyReply:raw=>raw==='URGENT'?'Urgent reply':null,
  v3ButtonsFor:(_locale,phase)=>[phase],response:(_event,_lang,text,buttons)=>({text,buttons}),
 }
 const run=runInNewContext('(async()=>{'+source.slice(from,to)+'\nreturn "existing route"})',context)
 const offer=await run()
 assert.match(offer.text,/\/wave_start_/)
 const stored=updates.pop()[1]
 assert.doesNotMatch(JSON.stringify(stored),/Private first reply/)
 context.ctx=stored;
 context.raw='URGENT';
 assert.equal((await run()).text,'Urgent reply')
 context.raw='/wave_start_'+stored.waveOffer.nonce;
 const firstResponse=await run()
 assert.equal(firstResponse.text,aliFreeDiagnosticFirst('en'))
 assert.equal(firstResponse.buttons[0],'free_interview')
 context.ctx={...updates.pop()[1],mediaStep:'drawing'}
 context.freeReentry=true;
 context.raw='/start hhreview_en';
 assert.equal(v3FreeDiagnosticStart(context.raw).mode,FREE_DIAGNOSTIC_MODE)
 assert.equal(await run(),'existing route')
 const mediaFrom=source.indexOf('      const pack=freePackageCopy(lang);\n      const media=ctx.mediaStep;')
 const mediaTo=source.indexOf("      if(media==='portrait'||media==='drawing')",mediaFrom)
 const prompt=runInNewContext('(async()=>{'+source.slice(mediaFrom,mediaTo)+'})',{
  ...context,freePackageCopy:()=>({drawing:'Existing drawing prompt'}),
 })
 const drawing=await prompt()
 assert.equal(drawing.text,'Existing drawing prompt')
 assert.equal(drawing.buttons[0],'free_drawing')
 assert.equal(updates.pop().includes(context.ctx),false)
 assert.equal(context.ctx.mediaStep,'drawing')
 assert.match(source,/if\(entryStart&&!psychologistReentry&&!generalReentry&&!freeReentry\)/)
 const consent=source.slice(source.indexOf('if(!agrees||!purposeReady)'),source.indexOf('// "Start booking" already expresses interest.'))
 assert.match(consent,/telegramFreeWaveOffer\(ctx,/)
 assert.doesNotMatch(consent,/aliFreeDiagnosticFirst/)
})

test('ordinary Telegram and quiz chat need S00 before starting and preserve only the selected protocol on resume',()=>{
 for(const supportSelection of [undefined,'10002']){
  const chat={...session,turns:[],supportSelection}
  const opened=recovery.telegramGeneralWaveOffer(chat,'en',now,'deadbeef')
  const firstQuestion=supportSelection?'What would you like to change or understand first?':'What is on your mind?'
  assert.match(opened.text,/\/wave_start_deadbeef/)
  assert.equal(opened.text.includes(firstQuestion),false)
  const waiting=v3Context({...chat,waveOffer:opened.offer})
  assert.equal(recovery.telegramGeneralWaveNeeded(waiting,now),true)
  assert.equal(recovery.confirmTelegramWave(waiting,'/wave_continue_deadbeef','en',now,first,{firstQuestion}),null)
  const confirmed=recovery.confirmTelegramWave(waiting,'/wave_start_deadbeef','en',now,first,{firstQuestion})
  assert.equal(confirmed.text,firstQuestion)
  assert.equal(confirmed.context.waveOffer,null)
  assert.equal(confirmed.context.waveJourney.protocolId,first)
  assert.equal(recovery.telegramGeneralWaveNeeded(v3Context(confirmed.context),now),false)
  const inSession={...confirmed.context,turns:[
   {role:'user',text:'Other protocol',waveProtocolId:older},
   ...confirmed.context.turns,
   {role:'user',text:'Earlier private answer',waveProtocolId:first},
   {role:'assistant',text:'Which part was hardest?',waveProtocolId:first},
  ]}
  const returning=recovery.telegramGeneralWaveOffer(inSession,'en',now+1,'abcd0123')
  assert.match(returning.text,/\/wave_continue_abcd0123/)
  assert.doesNotMatch(returning.text,/Earlier private answer|Other protocol/)
  const saved=v3Context({...inSession,waveOffer:returning.offer})
  const continued=recovery.confirmTelegramWave(saved,'/wave_continue_abcd0123','en',now+1,next,{firstQuestion})
  assert.equal(continued.text,'Which part was hardest?')
  assert.equal(continued.context.waveJourney.protocolId,first)
  assert.ok(recovery.telegramWaveHistory(continued.context).some(turn=>turn.text==='Earlier private answer'))
  assert.doesNotMatch(JSON.stringify(recovery.telegramWaveHistory(continued.context)),/Other protocol/)
  const restarted=recovery.confirmTelegramWave(saved,'/wave_restart_abcd0123','en',now+1,next,{firstQuestion})
  assert.doesNotMatch(JSON.stringify(recovery.telegramWaveHistory(restarted.context)),/Earlier private answer|Other protocol/)
  const pastExpiry={...restarted.context,turns:[...restarted.context.turns,{role:'user',text:'Unscoped legacy text'}]}
  assert.deepEqual(recovery.telegramWaveHistory(pastExpiry,now+3*60*60000),[])
 }
})

test('a pre-upgrade ordinary Telegram chat can be accepted without reviving another scenario',()=>{
 const legacy={...session,turns:[{role:'user',text:'My working day'},{role:'assistant',text:'What would you change?'}]}
 const offer=recovery.telegramGeneralWaveOffer(legacy,'en',now,'deadbeef').offer
 const continued=recovery.confirmTelegramWave({...legacy,waveOffer:offer},'/wave_continue_deadbeef','en',now,first)
 assert.equal(continued.context.waveJourney.protocolId,first)
 assert.ok(recovery.telegramWaveHistory(continued.context).every(turn=>turn.waveProtocolId===first))
 const other={...psychologist,waveOffer:offer}
 assert.equal(recovery.confirmTelegramWave(other,'/wave_continue_deadbeef','en',now,first),null)
})

test('the Telegram chat transaction blocks a first reply and input collection until S00',async()=>{
 const source=readFileSync(new URL('../lib/crm/telegram-ai-diagnostic-v3-service.js',import.meta.url),'utf8')
 const from=source.indexOf('    // S00 for the consented Telegram conversations.')
 const to=source.indexOf('    // Booking remains',from)
 assert.ok(from>0&&to>from)
 const updates=[],chat={first:'What is on your mind?'};
 const context={
  ctx:{...session,supportSelection:'10002'},row:{stage:'interview',ai_consent_at:'consented'},current:{},
  serviceAllowed:true,chatAllowed:true,event:{},action:null,raw:'A private first answer',lang:'en',
  canReply:true,updateId:42,nextCount:3,db:{},keys:{business:'business',user:'user'},config:{},chat,
  copy:{busy:'Busy'},generalReentry:false,psychologistReentry:false,Date:{now:()=>now},
  randomUUID:()=>first,today:()=>1,SECRETARY_MODES,telegramSupportFirstQuestion,voiceConsentValid:()=>false,
  ...recovery,updateRow:async(_db,_business,_user,_sql,args)=>updates.push(args),
  encryptContext:(_row,state)=>state,v3ChatPreConsentSafetyReply:raw=>raw==='URGENT'?'Urgent reply':null,
  v3ButtonsFor:(_locale,phase)=>[phase],response:(_event,_lang,text,buttons)=>({text,buttons}),
 }
 const run=runInNewContext('(async()=>{'+source.slice(from,to)+'\nreturn "normal flow"})',context)
 const offered=await run()
 assert.match(offered.text,/\/wave_start_/)
 const stored=updates.pop()[1]
 assert.doesNotMatch(JSON.stringify(stored),/A private first answer/)
 context.ctx=stored
 context.raw='URGENT'
 assert.equal((await run()).text,'Urgent reply')
 context.raw='/wave_start_'+stored.waveOffer.nonce
 const confirmed=await run()
 assert.equal(confirmed.text,telegramSupportFirstQuestion('en','10002'))
 context.ctx=updates.pop()[1]
 context.raw='An authorized answer'
 assert.equal(await run(),'normal flow')
 context.generalReentry=true
 assert.match((await run()).text,/\/wave_start_/)
 context.raw='/voice_off'
 assert.equal(await run(),'normal flow')
 context.raw='Finish';
 context.action='finish';
 assert.equal(await run(),'normal flow')

 const worker=source.slice(source.indexOf('    const nextTurns=[...ctx.turns];'),source.indexOf('    // A selected consultation moves straight'))
 const replay=runInNewContext('(function(ctx,result,kind,error){'+worker+'\nreturn nextTurns})',{})
 const tagged=replay({...context.ctx,pending:{text:'Authorized fallback answer'}},{text:'A fallback reply'},'question',false)
 assert.equal(tagged.at(-2).waveProtocolId,first)
 assert.equal(tagged.at(-1).waveProtocolId,first)
 const consent=source.slice(source.indexOf('if(!agrees||!purposeReady)'),source.indexOf('// "Start booking" already expresses interest.'))
 assert.match(consent,/telegramGeneralWaveOffer\(ctx,/)
 assert.doesNotMatch(consent,/telegramSupportFirstQuestion/)
 const reentrySource=source.slice(source.indexOf('    const generalReentry='),source.indexOf('    const freeReentry='))
 const reentry=runInNewContext('(function(previousChat,supportChatStart,supportStart){'+reentrySource+'\nreturn generalReentry})',{})
 assert.equal(reentry({conversationKind:'general',supportSelection:'10002'},true,{selection:{digits:'10002'}}),true)
 assert.equal(reentry({conversationKind:'general',supportSelection:'10002'},true,{selection:{digits:'10012'}}),false)
 assert.equal(reentry({conversationKind:'general',supportSelection:'10002'},false,null),false)
})

test('Telegram preliminary interview asks for S00 Start before showing the first question',()=>{
 const opened=recovery.telegramPsychologistWaveOffer(psychologist,'en',now,'deadbeef')
 assert.match(opened.text,/\/wave_start_deadbeef/)
 assert.doesNotMatch(opened.text,/what situation matters most/i)
 const waiting=v3Context({...psychologist,waveOffer:opened.offer})
 assert.ok(recovery.telegramPsychologistWaveNeeded(waiting,now))
 assert.equal(recovery.confirmTelegramWave(waiting,'/wave_continue_deadbeef','en',now,first),null)
 assert.equal(recovery.confirmTelegramWave(waiting,'/wave_start_deadbeef','en',now+300000,first),null)
 const started=recovery.confirmTelegramWave(waiting,'/wave_start_deadbeef','en',now,first)
 assert.match(started.text,/what situation matters most/i)
 assert.equal(started.context.waveOffer,null)
 assert.equal(v3Context(started.context).waveJourney.protocolId,first)
 assert.equal(recovery.telegramPsychologistWaveNeeded(v3Context(started.context),now),false)
 assert.equal(recovery.confirmTelegramWave(started.context,'/wave_start_deadbeef','en',now,first),null)
 const misplaced=v3Context({...psychologist,mode:null,conversationKind:'general',waveOffer:opened.offer})
 assert.equal(misplaced.waveOffer,undefined)
})

test('a re-entering Telegram preliminary interview keeps its exact pending question and scoped progress until choice',()=>{
 const pending={...psychologist,intakeStage:'goal',intakeSlots:{situation:'Earlier private content'},
  waveJourney:{lane:'psychologist',protocolId:first,mode:'start',choiceAt:now-1000},
  voiceConsentAt:'2026-10-01T10:11:12.000Z',
  voiceOfferUpdateId:10,voiceOfferMessageId:20,voiceOfferAt:'2026-10-01T10:11:12.000Z',
  turns:[{role:'user',text:'Earlier private content'},{role:'assistant',text:'Thanks. What are you hoping for from a session?'}]}
 const opened=recovery.telegramPsychologistWaveOffer(pending,'en',now,'deadbeef')
 assert.match(opened.text,/\/wave_continue_deadbeef/)
 assert.match(opened.text,/\/wave_restart_deadbeef/)
 assert.match(opened.text,/What are you hoping for from a session\?/)
 assert.doesNotMatch(opened.text,/Earlier private content/)
 const waiting=v3Context({...pending,waveOffer:opened.offer})
 assert.ok(recovery.telegramPsychologistWaveNeeded(waiting,now+300000))
 assert.equal(recovery.confirmTelegramWave(waiting,'/wave_start_deadbeef','en',now,next),null)
 const continued=recovery.confirmTelegramWave(waiting,'/wave_continue_deadbeef','en',now,next)
 assert.equal(continued.context.waveJourney.protocolId,first)
 assert.equal(continued.context.intakeStage,'goal')
 assert.deepEqual(continued.context.intakeSlots,pending.intakeSlots)
 assert.equal(continued.text,'What are you hoping for from a session?')
 assert.equal(continued.context.voiceConsentAt,pending.voiceConsentAt)
 const restarted=recovery.confirmTelegramWave(waiting,'/wave_restart_deadbeef','en',now,next)
 assert.equal(restarted.context.waveJourney.protocolId,next)
 assert.equal(restarted.context.intakeStage,'situation')
 assert.deepEqual(restarted.context.intakeSlots,{})
 assert.equal(restarted.context.voiceOfferMessageId,null)
 assert.doesNotMatch(JSON.stringify(restarted.context.turns),/Earlier private content/)
 const legacy={...waiting,waveJourney:undefined}
 const migrated=recovery.confirmTelegramWave(legacy,'/wave_continue_deadbeef','en',now,next)
 assert.equal(migrated.context.waveJourney.protocolId,next)
 assert.deepEqual(migrated.context.intakeSlots,pending.intakeSlots)
})

test('the Telegram preliminary interview transaction gates questions, resume and safety before collecting input',async()=>{
 const source=readFileSync(new URL('../lib/crm/telegram-ai-diagnostic-v3-service.js',import.meta.url),'utf8')
 const from=source.indexOf('    // S00 for the consented Telegram conversations.')
 const to=source.indexOf('    // Booking remains',from)
 assert.ok(from>0&&to>from)
 const updates=[]
 const context={
  ctx:psychologist,row:{stage:'interview',ai_consent_at:'consented'},current:{},serviceAllowed:true,chatAllowed:true,
  generalReentry:false,chat:{first:'Generic question'},telegramSupportFirstQuestion,voiceConsentValid:()=>false,
  event:{},action:null,raw:'A private answer',lang:'en',canReply:true,updateId:42,nextCount:3,
  db:{},keys:{business:'business',user:'user'},config:{},copy:{busy:'Busy'},
  psychologistReentry:false,Date:{now:()=>now},randomUUID:()=>first,today:()=>1,SECRETARY_MODES,
  ...recovery,updateRow:async(_db,_business,_user,_sql,args)=>updates.push(args),
  encryptContext:(_row,state)=>state,
  v3ChatPreConsentSafetyReply:raw=>raw==='URGENT'?'Urgent safety answer':null,
  v3ButtonsFor:(_locale,phase)=>[phase],response:(_event,_lang,text,buttons)=>({text,buttons}),
 }
 const run=runInNewContext('(async()=>{'+source.slice(from,to)+'\nreturn "lawful normal flow"})',context)
 const offer=await run()
 assert.match(offer.text,/\/wave_start_/)
 const stored=updates.pop()[1]
 assert.ok(stored.waveOffer)
 assert.doesNotMatch(JSON.stringify(stored),/A private answer/)
 context.ctx=stored
 context.raw='URGENT'
 assert.equal((await run()).text,'Urgent safety answer')
 assert.equal(updates.pop().includes(stored),false)
 context.raw='/wave_start_deadbeef'
 assert.match((await run()).text,/no longer current/i)
 assert.equal(updates.pop().includes(stored),false)
 context.raw='/wave_start_'+stored.waveOffer.nonce
 const confirmed=await run()
 assert.match(confirmed.text,/what situation matters most/i)
 assert.equal(confirmed.buttons[0],'psych_interview')
 context.ctx=updates.pop()[1]
 assert.equal(context.ctx.waveJourney.protocolId,first)
 assert.equal(context.ctx.waveOffer,null)
 context.raw='A private answer'
 assert.equal(await run(),'lawful normal flow')
 context.psychologistReentry=true
 assert.match((await run()).text,/\/wave_start_/)
 context.ctx=updates.pop()[1]
 context.raw='/voice_off'
 assert.equal(await run(),'lawful normal flow')
 assert.match(source,/if\(entryStart&&!psychologistReentry&&!generalReentry&&!freeReentry\)/)
 assert.match(source,/psychStart&&active&&\['interview','review_confirm'\]\.includes\(row\.stage\)/)
 context.row={...context.row,stage:'review_confirm'}
 context.raw='/psychologist_en'
 assert.equal(await run(),'lawful normal flow')
 const consent=source.slice(source.indexOf('if(!agrees||!purposeReady)'),source.indexOf('// "Start booking" already expresses interest.'))
 assert.match(consent,/telegramPsychologistWaveOffer\(ctx,/)
 assert.doesNotMatch(consent,/SECRETARY_PSYCHOLOGIST_COPY\[lang\]\.first/)
})

test('an inferred Telegram continuation requires the exact, fresh choice for its offer',()=>{
 const result=recovery.planTelegramWaveTurn(session,'It was a hard morning.','en',now,'deadbeef')
 assert.equal(result.offer.lane,'therapy')
 assert.match(result.text,/\/wave_continue_deadbeef/)
 assert.doesNotMatch(result.text,/It was a hard morning/)
 const preparing=v3Context({...session,waveOffer:result.offer})
 assert.ok(preparing.waveOffer)
 assert.equal(recovery.telegramGeneralWaveNeeded(preparing,now),true)
 assert.deepEqual(recovery.telegramGeneralWaveOffer(preparing,'en',now,'abcd0123').offer,preparing.waveOffer)
 const apply=(value,at=now)=>recovery.confirmTelegramWave(preparing,value,'en',at,first)
 assert.equal(apply('/wave_continue_deadbea0'),null)
 assert.equal(apply('Yes'),null)
 assert.equal(apply('/wave_continue_deadbeef',now+300000),null)
 const continued=apply('/wave_continue_deadbeef')
 assert.equal(continued.context.waveJourney.protocolId,first)
 assert.equal(continued.context.waveJourney.mode,'continue')
 assert.equal(continued.context.waveOffer,null)
 assert.equal(continued.context.turns[0].waveProtocolId,first)
 assert.ok(continued.context.turns.some(turn=>turn.role==='user'&&turn.text==='It was a hard morning.'&&turn.waveProtocolId===first))
 assert.doesNotMatch(continued.text,/send your last message again/)
 assert.equal(recovery.confirmTelegramWave(continued.context,'/wave_continue_deadbeef','en',now,next),null)
})

test('Continue preserves the Telegram protocol and Restart keeps old text outside the new scope',()=>{
 const initial={...session,waveJourney:{lane:'therapy',protocolId:first,mode:'start',choiceAt:1},
  turns:[{...tail[0],waveProtocolId:first},{role:'user',text:'Old private entry',waveProtocolId:first}]}
 const later=now+2*60*60_000
 const planned=recovery.planTelegramWaveTurn(initial,'It was a difficult morning.','en',later,'10203040')
 const context=v3Context({...initial,waveOffer:planned.offer})
 const continued=recovery.confirmTelegramWave(context,'/wave_continue_10203040','en',later,next)
 assert.equal(continued.context.waveJourney.protocolId,first)
 const restarted=recovery.confirmTelegramWave(context,'/wave_restart_10203040','en',later,next)
 assert.equal(restarted.context.waveJourney.protocolId,next)
 assert.ok(restarted.context.turns.some(turn=>turn.waveProtocolId===first))
 assert.doesNotMatch(JSON.stringify(recovery.telegramWaveHistory(restarted.context)),/Old private entry/)
 assert.ok(recovery.telegramWaveHistory(restarted.context).some(turn=>turn.text==='It was a difficult morning.'))
 assert.equal(recovery.telegramWaveHistory(initial,later).length,0)
})

test('a transcribed offer cannot replay after voice consent is withdrawn',()=>{
 const planned=recovery.planTelegramWaveTurn(session,'It was a hard morning.','en',now,'deadbeef',{voice:true})
 assert.equal(planned.offer.voice,true)
 const preparing=v3Context({...session,waveOffer:planned.offer})
 const command='/wave_continue_deadbeef'
 assert.equal(recovery.confirmTelegramWave(preparing,command,'en',now,first),null)
 const consented=recovery.confirmTelegramWave(preparing,command,'en',now,first,{voiceAllowed:true})
 assert.equal(consented.context.waveJourney.protocolId,first)
 assert.equal(consented.context.turns.filter(turn=>turn.role==='user').length,1)
})

test('an older untagged opening never authorizes a newer ordinary archive',()=>{
 const context={...session,turns:[...tail,{role:'assistant',text:'An unrelated public answer.'}]}
 const result=recovery.planTelegramWaveTurn(context,'Talk and ease tension','en',now,'deadbeef')
 assert.equal(result.offer.canContinue,false)
 assert.match(result.text,/\/wave_start_deadbeef/)
 assert.equal(recovery.confirmTelegramWave({...context,waveOffer:result.offer},'/wave_continue_deadbeef','en',now,first),null)
})

test('a selected Telegram goal restores its authored stage and stays in the chosen protocol',()=>{
 const empty={...session,turns:[]}
 const proposed=recovery.planTelegramWaveTurn(empty,'I want to earn more','en',now,'deadbeef')
 const started=recovery.confirmTelegramWave({...empty,waveOffer:proposed.offer},'/wave_start_deadbeef','en',now,first)
 assert.equal(readWaveGoalMenu(started.text).topic,'money')
 const ask=recovery.planTelegramWaveTurn(started.context,'Step 4','en',now+500,'10203040')
 assert.equal(ask.protocolId,first)
 assert.deepEqual(ask.journey.goalCheckpoint,{stage:4,topic:'money'})
 const saved=v3Context({...started.context,waveJourney:ask.journey,turns:[...started.context.turns,
  {role:'user',text:'Step 4',waveProtocolId:first},{role:'assistant',text:ask.text,waveProtocolId:first}]})
 assert.deepEqual(saved.waveJourney.goalCheckpoint,{stage:4,topic:'money'})
 const message='My first step is to review my budget and my main obstacle is limited time.'
 const answer=recovery.planTelegramWaveTurn(saved,message,'en',now+600,'10203040')
 assert.doesNotMatch(answer.text,/\?/u)
 assert.ok(answer.journey.goalCheckpoint.evidence)
 const resumed=v3Context({...saved,waveJourney:answer.journey,turns:[...saved.turns,
  {role:'user',text:message,waveProtocolId:first},{role:'assistant',text:answer.text,waveProtocolId:first}]})
 assert.deepEqual(resumed.waveJourney.goalCheckpoint,answer.journey.goalCheckpoint)
 const afterWindow=v3Context({...resumed,turns:[{role:'assistant',text:answer.text,waveProtocolId:first}]})
 const obstacle=recovery.planTelegramWaveTurn(afterWindow,'Step 5','en',now+700,'10203040')
 assert.match(obstacle.text,/when does this obstacle/i)
})

test('the existing Telegram worker handles urgent content before recovery inference and persists choices only in context',()=>{
 const source=readFileSync(new URL('../lib/crm/telegram-ai-diagnostic-v3-service.js',import.meta.url),'utf8')
 const urgent=source.indexOf('const urgentDuringChat=')
 const offered=source.indexOf('planTelegramWaveTurn(')
 assert.ok(urgent>0&&offered>urgent)
 assert.match(source,/waveOffer:result\?\.wave\?\.offer\?result\.wave\.offer:null/)
 assert.match(source,/if\(ctx\.pending\?\.id!==job\.updateId\)return null/)
 assert.match(source,/const next=selection\?selection\.context:/)
 assert.match(source,/encryptContext\(current,next,config\)/)
})
