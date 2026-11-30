import {waveNativeTurn} from '../holistic-support/wave-native-router.mjs'
import {waveDialogueEntryTurn} from '../holistic-support/wave-dialogue-entry.mjs'
import {threeJourneyLabel,threeJourneyOpening,waveGoalFollowupSlot} from '../holistic-support/three-journeys.mjs'
import {buildWaveGoalMenu,isWaveGoalCheckpoint,readWaveGoalMenu,readWaveGoalStage,
 rememberWaveGoalQuestion,waveDialoguePreferences,waveGoalCheckpointForReply,waveGoalStageFromHistory,waveGoalTopic} from '../holistic-support/wave-goal-dialogue.mjs'
import {validChatTurnId} from '../holistic-support/agent-chat-history-policy.mjs'
import {SECRETARY_MODES,SECRETARY_PSYCHOLOGIST_COPY} from '../assist/secretary-modes.mjs'
import {wavePsychologistPendingQuestion} from '../assist/wave-psychologist-native.mjs'
import {telegramSupportNeedTitle} from './telegram-support-quiz.mjs'
import {aliFreeDiagnosticFirst,aliFreeDiagnosticResumeQuestion,FREE_DIAGNOSTIC_MODE} from '../assist/ali-free-diagnostic.mjs'
import {freeMissingCoreAnswers} from './ali-free-package-receipts.mjs'

const lanes=['therapy','consultation','goal']
const generalLane='chat'
const psychologistLane='psychologist'
const freeLane='free'
const isPsychologist=context=>context?.mode===SECRETARY_MODES.PSYCHOLOGIST
export const isTelegramFreeDiagnostic=context=>context?.mode===FREE_DIAGNOSTIC_MODE&&!context.serviceRequest
export const canRecoverTelegramFreeIntake=context=>isTelegramFreeDiagnostic(context)&&
 !context.mediaStep&&!context.mediaPending&&!context.formReceipt&&!context.linkedBusinessReference&&
 Object.keys(context.mediaReceipts??{}).length===0
const languages=['en','ru','es']
const token=/^[a-f0-9]{8}$/u
const offerMs=5*60000
const sessionMs=2*60*60000
const copy={
 en:{heading:'Before the conversation',chat:'Chat with Ali',psychologist:'Preliminary conversation',free:'Free diagnostic',review:'You can review the summary when you are ready.',pending:'Last question',start:'Start without history',continue:'Continue',
  restart:'Start over',resumed:'We can continue where we left off. You can send your last message again.',expired:'This choice is no longer current. Ask to start the conversation again.'},
 ru:{heading:'Перед началом разговора',chat:'Разговор с Ali',psychologist:'Предварительная беседа',free:'Бесплатная диагностика',review:'Вы можете проверить резюме, когда будете готовы.',pending:'Последний вопрос',start:'Начать без истории',continue:'Продолжить',
  restart:'Начать заново',resumed:'Продолжим с того места, где остановились. Можете отправить последнее сообщение ещё раз.',expired:'Этот выбор уже недействителен. Попросите снова начать разговор.'},
 es:{heading:'Antes de la conversación',chat:'Conversación con Ali',psychologist:'Conversación preliminar',free:'Diagnóstico gratuito',review:'Puedes revisar el resumen cuando quieras.',pending:'Última pregunta',start:'Empezar sin historial',continue:'Continuar',
  restart:'Empezar de nuevo',resumed:'Podemos continuar donde lo dejamos. Puedes enviar de nuevo tu último mensaje.',expired:'Esta opción ya no está vigente. Pide iniciar la conversación otra vez.'},
}
const words=locale=>copy[locale]??copy.en
const fresh=(at,now,limit)=>Number.isSafeInteger(at)&&at<=now&&now-at<limit
const uuidOk=value=>validChatTurnId(value)
const modes=['start','restart','continue']
const command=/^\/wave_(start|continue|restart)_([a-f0-9]{8})(?:@[A-Za-z0-9_]{5,32})?$/u

export function telegramWaveStateFields(context){
 const psychologist=isPsychologist(context),free=isTelegramFreeDiagnostic(context)
 if(!psychologist&&!free&&context?.conversationKind!=='general')return {}
 const eligible=psychologist?[psychologistLane]:free?[freeLane]:[generalLane,...lanes]
 const journey=context.waveJourney,offer=context.waveOffer
 const state={}
 if(eligible.includes(journey?.lane)&&uuidOk(journey.protocolId)&&modes.includes(journey.mode)&&Number.isSafeInteger(journey.choiceAt)){
  state.waveJourney={lane:journey.lane,protocolId:journey.protocolId,mode:journey.mode,choiceAt:journey.choiceAt,
   ...(journey.paused===true?{paused:true}:{}),
   ...(isWaveGoalCheckpoint(journey.goalCheckpoint)&&journey.lane==='goal'?{goalCheckpoint:journey.goalCheckpoint}:{}),
   ...(typeof journey.preferences?.noAdvice==='boolean'&&typeof journey.preferences?.noQuestions==='boolean'?
    {preferences:{noAdvice:journey.preferences.noAdvice,noQuestions:journey.preferences.noQuestions}}:{})}
 }
 if(eligible.includes(offer?.lane)&&(!free||canRecoverTelegramFreeIntake(context))&&
  typeof offer.nonce==='string'&&token.test(offer.nonce)&&Number.isSafeInteger(offer.at)){
  state.waveOffer={lane:offer.lane,nonce:offer.nonce,at:offer.at,canContinue:offer.canContinue===true,
   ...(lanes.includes(offer.lane)&&typeof offer.draft==='string'&&offer.draft.trim()?{draft:offer.draft.trim().slice(0,1200),
    ...(offer.voice===true?{voice:true}:{})}:{}),
   ...(typeof offer.topic==='string'&&isWaveGoalCheckpoint({stage:1,topic:offer.topic})?{topic:offer.topic}:{})}
 }
 return state
}

export function telegramWaveHistory(context,now){
 const journey=context.waveJourney
 if(journey&&now!==undefined&&(journey.paused||!fresh(journey.choiceAt,now,sessionMs)))return []
 const protocol=journey?.protocolId
 return context.turns.filter(turn=>protocol?turn.waveProtocolId===protocol:!turn.waveProtocolId)
}
function legacyTail(context,lane){
 const turn=context.turns.at(-1)
 if(turn?.role!=='assistant'||turn.waveProtocolId)return []
 const matches=languages.some(locale=>turn.text===threeJourneyOpening(lane,locale))||
  (lane==='goal'&&Boolean(readWaveGoalMenu(turn.text)||readWaveGoalStage(turn.text)))
 return matches?[turn]:[]
}
function continueHistory(context,lane){
 return context.waveJourney?.lane===lane?telegramWaveHistory(context):legacyTail(context,lane)
}
function offerText(offer,last,locale,label){
 const c=words(locale)
 const pending=offer.canContinue&&last?.role==='assistant'&&last.text.length<=280&&/[?？]$/u.test(last.text)?
  '\n'+c.pending+' — '+last.text:''
 const choices=(offer.canContinue?['continue','restart']:['start'])
  .map(mode=>c[mode]+' — /wave_'+mode+'_'+offer.nonce).join('\n')
 return c.heading+' · '+(label??c[offer.lane]??threeJourneyLabel(offer.lane,locale))+pending+'\n\n'+choices
}
export const isTelegramWaveChoice=value=>command.test(value)
export const telegramWaveExpired=locale=>words(locale).expired
export const telegramWaveOfferCurrent=(offer,now)=>fresh(offer?.at,now,offerMs)
function currentOrNewOffer(context,lane,now,nonce,canContinue){
 const offered=context.waveOffer;
 return offered?.lane===lane&&offered.canContinue===canContinue&&telegramWaveOfferCurrent(offered,now)?
  offered:{lane,nonce,at:now,canContinue};
}

export function telegramGeneralWaveNeeded(context,now){
 if(context.conversationKind!=='general')return false;
 return Boolean(context.waveOffer||context.waveJourney?.paused||
  !fresh(context.waveJourney?.choiceAt,now,sessionMs));
}
export function telegramGeneralWaveOffer(context,locale,now,nonce){
 const offered=context.waveOffer;
 if(lanes.includes(offered?.lane)&&telegramWaveOfferCurrent(offered,now))
  return {offer:offered,text:offerText(offered,continueHistory(context,offered.lane).at(-1),locale)};
 const history=telegramWaveHistory(context),canContinue=history.some(turn=>turn.role==='user');
 const offer=currentOrNewOffer(context,generalLane,now,nonce,canContinue);
 const label=telegramSupportNeedTitle(locale,context.supportSelection);
 return {offer,text:offerText(offer,history.at(-1),locale,label)};
}

function confirmGeneralWave(context,mode,locale,now,protocolId,firstQuestion){
 if(context.conversationKind!=='general')return null;
 const history=telegramWaveHistory(context),canContinue=history.some(turn=>turn.role==='user');
 if(context.waveOffer.canContinue!==canContinue||canContinue!==(mode!=='start'))return null;
 const continuing=mode==='continue',existing=continuing?context.waveJourney:null;
 const waveJourney={...existing,lane:existing?.lane??generalLane,protocolId:existing?.protocolId??protocolId,
  mode,choiceAt:now,paused:false};
 if(continuing){
  const last=history.at(-1);
  const text=last?.role==='assistant'&&last.text.length<=280&&/[?？]$/u.test(last.text)?last.text:words(locale).resumed;
  const turns=existing?context.turns:context.turns.map(turn=>history.includes(turn)?
   {...turn,waveProtocolId:waveJourney.protocolId}:turn);
  return {text,context:{...context,waveOffer:null,pending:null,waveJourney,turns}};
 }
 if(typeof firstQuestion!=='string'||!firstQuestion.trim())return null;
 const turns=[...context.turns,{role:'assistant',text:firstQuestion,waveProtocolId:waveJourney.protocolId}].slice(-20);
 return {text:firstQuestion,context:{...context,waveOffer:null,pending:null,waveJourney,turns,summary:null,
  voiceDeliveryPendingId:null,voiceOfferUpdateId:null,voiceOfferAt:null,voiceOfferMessageId:null}};
}
const hasIntakeProgress=(context,opening)=>Object.keys(context.intakeSlots??{}).length>0||
 context.turns.some(turn=>turn.role==='user')||Boolean(context.intakeStage&&context.intakeStage!==opening)
export const telegramPsychologistWaveNeeded=(context,now)=>isPsychologist(context)&&
 (context.waveOffer?.lane===psychologistLane||context.waveJourney?.lane!==psychologistLane||
  !fresh(context.waveJourney.choiceAt,now,sessionMs))
export function telegramPsychologistWaveOffer(context,locale,now,nonce){
 const canContinue=hasIntakeProgress(context,'situation');
 const offer=currentOrNewOffer(context,psychologistLane,now,nonce,canContinue);
 const question=canContinue?wavePsychologistPendingQuestion(context.intakeStage??'situation',locale,context.turns):null;
 return {offer,text:offerText(offer,question?{role:'assistant',text:question}:null,locale)};
}

function confirmPsychologistWave(context,mode,locale,now,protocolId){
 if(!isPsychologist(context))return null;
 const canContinue=hasIntakeProgress(context,'situation');
 if(context.waveOffer.canContinue!==canContinue||canContinue!==(mode!=='start'))return null;
 const continuing=mode==='continue';
 const choice={waveOffer:null,pending:null,waveJourney:{lane:psychologistLane,
  protocolId:continuing?context.waveJourney?.protocolId??protocolId:protocolId,mode,choiceAt:now}};
 if(continuing)return {text:wavePsychologistPendingQuestion(context.intakeStage??'situation',locale,context.turns)??words(locale).review,
  context:{...context,...choice}};
 const text=(SECRETARY_PSYCHOLOGIST_COPY[locale]??SECRETARY_PSYCHOLOGIST_COPY.en).first;
 return {text,context:{...context,...choice,turns:[{role:'assistant',text}],summary:null,
  intakeStage:'situation',intakeSlots:{},voiceDeliveryPendingId:null,
  voiceOfferUpdateId:null,voiceOfferAt:null,voiceOfferMessageId:null}};
}

export const telegramFreeWaveNeeded=(context,now)=>canRecoverTelegramFreeIntake(context)&&
 (context.waveOffer?.lane===freeLane||context.waveJourney?.lane!==freeLane||
  !fresh(context.waveJourney.choiceAt,now,sessionMs))

function freeIntakeResume(context,locale){
 const current=context.intakeStage??'goal';
 const stage=current==='ready'?freeMissingCoreAnswers(context)[0]??current:current;
 return {stage,text:aliFreeDiagnosticResumeQuestion({stage,locale,turns:context.turns,
  retryStage:context.freeRetryStage})};
}
export function telegramFreeWaveOffer(context,locale,now,nonce){
 const canContinue=hasIntakeProgress(context,'goal');
 const offer=currentOrNewOffer(context,freeLane,now,nonce,canContinue);
 const text=canContinue?freeIntakeResume(context,locale).text:null;
 return {offer,text:offerText(offer,text?{role:'assistant',text}:null,locale)};
}
function confirmFreeWave(context,mode,locale,now,protocolId){
 if(!canRecoverTelegramFreeIntake(context))return null;
 const canContinue=hasIntakeProgress(context,'goal');
 if(context.waveOffer.canContinue!==canContinue||canContinue!==(mode!=='start'))return null;
 const previous=mode==='continue'&&context.waveJourney?.lane===freeLane?context.waveJourney:null;
 const choice={waveOffer:null,pending:null,waveJourney:{lane:freeLane,
  protocolId:previous?.protocolId??protocolId,mode,choiceAt:now}};
 if(mode==='continue'){
  const {stage,text}=freeIntakeResume(context,locale);
  return {text,context:{...context,...choice,intakeStage:stage}};
 }
 const text=aliFreeDiagnosticFirst(locale);
 return {text,context:{...context,...choice,turns:[{role:'assistant',text}],summary:null,
  intakeStage:'goal',intakeSlots:{},freeRetryStage:null,voiceDeliveryPendingId:null,
  voiceOfferUpdateId:null,voiceOfferAt:null,voiceOfferMessageId:null}};
}

export function confirmTelegramWave(context,value,locale,now,protocolId,{voiceAllowed=false,firstQuestion}={}){
 const match=command.exec(value),offer=context.waveOffer
 if(!match||!offer||match[2]!==offer.nonce||!telegramWaveOfferCurrent(offer,now)||!uuidOk(protocolId)||
    (offer.voice===true&&!voiceAllowed))return null
 const mode=match[1]
 if(offer.lane===psychologistLane)return confirmPsychologistWave(context,mode,locale,now,protocolId)
 if(offer.lane===freeLane)return confirmFreeWave(context,mode,locale,now,protocolId)
 if(offer.lane===generalLane)return confirmGeneralWave(context,mode,locale,now,protocolId,firstQuestion)
 const history=continueHistory(context,offer.lane)
 if(offer.canContinue?(!['continue','restart'].includes(mode)||!history.length):mode!=='start')return null
 const continuing=mode==='continue',existing=continuing&&context.waveJourney?.lane===offer.lane?context.waveJourney:null
 const waveJourney={lane:offer.lane,protocolId:existing?.protocolId??protocolId,mode,choiceAt:now}
 if(continuing){
  waveJourney.preferences=existing?.preferences??waveDialoguePreferences(history)
  if(offer.lane==='goal')waveJourney.goalCheckpoint=existing?.goalCheckpoint??waveGoalStageFromHistory(history)
 }
 const planned=offer.draft?planConfirmedWave(waveJourney,offer.draft,locale,continuing?history:[]):null
 const reply=planned?.text??(continuing?words(locale).resumed:offer.lane==='goal'?
  buildWaveGoalMenu(offer.topic??'goals',locale).reply:threeJourneyOpening(offer.lane,locale))
 const preserve=continuing&&!existing?context.turns.map(turn=>history.includes(turn)?
  {...turn,waveProtocolId:waveJourney.protocolId}:turn):context.turns
 const attribution={waveProtocolId:waveJourney.protocolId}
 const appended=planned?[{role:'user',text:offer.draft,...attribution},{role:'assistant',text:reply,...attribution}]:
  continuing?[]:[{role:'assistant',text:reply,...attribution}]
 return {text:reply,context:{...context,pending:null,waveOffer:null,waveJourney:planned?.journey??waveJourney,
  turns:[...preserve,...appended].slice(-20)}}
}

export function planTelegramWaveTurn(context,message,locale,now,nonce,{voice=false}={}){
 const history=telegramWaveHistory(context),journey=context.waveJourney;
 const native=waveNativeTurn({message,locale,history})
 if(native?.intent?.startsWith('faq.'))return {text:native.reply}
 if(native?.journey?.path===null)return {text:native.reply,
  ...(journey?{journey:{...journey,paused:true}}:{})}
 const lane=native?.journey?.path??(journey?.paused?null:journey?.lane)
 if(!lanes.includes(lane))return native?{text:native.reply}:null
 if(journey?.lane!==lane||journey.paused||!fresh(journey.choiceAt,now,sessionMs)){
  const previous=continueHistory(context,lane)
  const topic=lane==='goal'?waveGoalTopic(message):null
  const draft=typeof message==='string'&&message.trim()&&!['journey.menu','journey.stage'].includes(native?.intent)&&
   !languages.some(lang=>message.trim()===threeJourneyLabel(lane,lang))?message.trim().slice(0,1200):null
  const offer={lane,nonce,at:now,canContinue:previous.length>0,...(topic?{topic}:{}),
   ...(draft?{draft,...(voice?{voice:true}:{})}:{})}
  return {offer,text:offerText(offer,previous.at(-1),locale)}
 }
 return planConfirmedWave(journey,message,locale,history)??(native&&!native.journey?{text:native.reply}:null)
}

function planConfirmedWave(journey,message,locale,history){
 const {lane}=journey
 const preferences=waveDialoguePreferences([{role:'user',text:message}],journey.preferences??waveDialoguePreferences(history))
 const planned=waveDialogueEntryTurn({message,locale,history,path:lane,continueJourney:true,
  goalCheckpoint:journey.goalCheckpoint,verifiedPreferences:preferences})
 if(!planned||planned.path!==lane)return null
 const next={...journey,preferences}
 if(lane==='goal'){
  const checkpoint=waveGoalCheckpointForReply({...planned,message},journey.goalCheckpoint,history)
  next.goalCheckpoint=rememberWaveGoalQuestion(checkpoint,waveGoalFollowupSlot(checkpoint,planned.reply,locale))
 }
 return {text:planned.reply,journey:next,protocolId:journey.protocolId}
}
