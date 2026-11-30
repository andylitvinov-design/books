import {waveNativeTurn} from '../holistic-support/wave-native-router.mjs'
import {waveDialogueEntryTurn} from '../holistic-support/wave-dialogue-entry.mjs'
import {threeJourneyLabel,threeJourneyOpening,waveGoalFollowupSlot} from '../holistic-support/three-journeys.mjs'
import {buildWaveGoalMenu,isWaveGoalCheckpoint,readWaveGoalMenu,readWaveGoalStage,
 rememberWaveGoalQuestion,waveDialoguePreferences,waveGoalCheckpointForReply,waveGoalStageFromHistory,waveGoalTopic} from '../holistic-support/wave-goal-dialogue.mjs'
import {validChatTurnId} from '../holistic-support/agent-chat-history-policy.mjs'

const lanes=['therapy','consultation','goal']
const languages=['en','ru','es']
const token=/^[a-f0-9]{8}$/u
const offerMs=5*60000
const sessionMs=2*60*60000
const copy={
 en:{heading:'Before the conversation',pending:'Last question',start:'Start without history',continue:'Continue',
  restart:'Start over',resumed:'We can continue where we left off. You can send your last message again.',expired:'This choice is no longer current. Ask to start the conversation again.'},
 ru:{heading:'Перед началом разговора',pending:'Последний вопрос',start:'Начать без истории',continue:'Продолжить',
  restart:'Начать заново',resumed:'Продолжим с того места, где остановились. Можете отправить последнее сообщение ещё раз.',expired:'Этот выбор уже недействителен. Попросите снова начать разговор.'},
 es:{heading:'Antes de la conversación',pending:'Última pregunta',start:'Empezar sin historial',continue:'Continuar',
  restart:'Empezar de nuevo',resumed:'Podemos continuar donde lo dejamos. Puedes enviar de nuevo tu último mensaje.',expired:'Esta opción ya no está vigente. Pide iniciar la conversación otra vez.'},
}
const words=locale=>copy[locale]??copy.en
const fresh=(at,now,limit)=>Number.isSafeInteger(at)&&at<=now&&now-at<limit
const uuidOk=value=>validChatTurnId(value)
const modes=['start','restart','continue']
const command=/^\/wave_(start|continue|restart)_([a-f0-9]{8})(?:@[A-Za-z0-9_]{5,32})?$/u

export function telegramWaveStateFields(context){
 if(context?.conversationKind!=='general')return {}
 const journey=context.waveJourney,offer=context.waveOffer
 const state={}
 if(lanes.includes(journey?.lane)&&uuidOk(journey.protocolId)&&modes.includes(journey.mode)&&Number.isSafeInteger(journey.choiceAt)){
  state.waveJourney={lane:journey.lane,protocolId:journey.protocolId,mode:journey.mode,choiceAt:journey.choiceAt,
   ...(journey.paused===true?{paused:true}:{}),
   ...(isWaveGoalCheckpoint(journey.goalCheckpoint)&&journey.lane==='goal'?{goalCheckpoint:journey.goalCheckpoint}:{}),
   ...(typeof journey.preferences?.noAdvice==='boolean'&&typeof journey.preferences?.noQuestions==='boolean'?
    {preferences:{noAdvice:journey.preferences.noAdvice,noQuestions:journey.preferences.noQuestions}}:{})}
 }
 if(lanes.includes(offer?.lane)&&typeof offer.nonce==='string'&&token.test(offer.nonce)&&Number.isSafeInteger(offer.at)){
  state.waveOffer={lane:offer.lane,nonce:offer.nonce,at:offer.at,canContinue:offer.canContinue===true,
   ...(typeof offer.draft==='string'&&offer.draft.trim()?{draft:offer.draft.trim().slice(0,1200),
    ...(offer.voice===true?{voice:true}:{})}:{}),
   ...(typeof offer.topic==='string'&&isWaveGoalCheckpoint({stage:1,topic:offer.topic})?{topic:offer.topic}:{})}
 }
 return state
}

export function telegramWaveHistory(context,now){
 const journey=context.waveJourney
 const protocol=now===undefined||(!journey?.paused&&fresh(journey?.choiceAt,now,sessionMs))?journey?.protocolId:null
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
function offerText(offer,history,locale){
 const c=words(locale)
 const last=offer.canContinue?history.at(-1):null
 const pending=last?.role==='assistant'&&last.text.length<=280&&/[?？]$/u.test(last.text)?
  '\n'+c.pending+' — '+last.text:''
 const choices=(offer.canContinue?['continue','restart']:['start'])
  .map(mode=>c[mode]+' — /wave_'+mode+'_'+offer.nonce).join('\n')
 return c.heading+' · '+threeJourneyLabel(offer.lane,locale)+pending+'\n\n'+choices
}
export const isTelegramWaveChoice=value=>command.test(value)
export const telegramWaveExpired=locale=>words(locale).expired
export const telegramWaveOfferCurrent=(offer,now)=>fresh(offer?.at,now,offerMs)

export function confirmTelegramWave(context,value,locale,now,protocolId,{voiceAllowed=false}={}){
 const match=command.exec(value),offer=context.waveOffer
 if(!match||!offer||match[2]!==offer.nonce||!telegramWaveOfferCurrent(offer,now)||!uuidOk(protocolId)||
    (offer.voice===true&&!voiceAllowed))return null
 const mode=match[1],history=continueHistory(context,offer.lane)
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
  return {offer,text:offerText(offer,previous,locale)}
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
