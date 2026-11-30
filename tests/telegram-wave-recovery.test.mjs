import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {threeJourneyOpening} from '../lib/holistic-support/three-journeys.mjs'
import {readWaveGoalMenu} from '../lib/holistic-support/wave-goal-dialogue.mjs'
import {v3Context} from '../lib/crm/telegram-ai-diagnostic-v3.mjs'
import {SECRETARY_MODES} from '../lib/assist/secretary-modes.mjs'
import * as recovery from '../lib/crm/telegram-wave-recovery.mjs'

const first='01000000-0000-4000-8000-000000000001'
const next='01000000-0000-4000-8000-000000000002'
const now=100000
const tail=[{role:'assistant',text:threeJourneyOpening('therapy','en')}]
const session={conversationKind:'general',turns:tail,pending:null,summary:null}
const psychologist={mode:SECRETARY_MODES.PSYCHOLOGIST,intakeStage:'situation',intakeSlots:{},turns:[],pending:null,summary:null}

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
 const from=source.indexOf('    // S00 for the separately consented preliminary interview.')
 const to=source.indexOf('    // Booking remains',from)
 assert.ok(from>0&&to>from)
 const updates=[]
 const context={
  ctx:psychologist,row:{stage:'interview',ai_consent_at:'consented'},current:{},serviceAllowed:true,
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
 assert.match(source,/if\(entryStart&&!psychologistReentry\)/)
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
 assert.match(source,/encryptContext\(current,waveChoice\.context,config\)/)
})
