import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs'
import {reviewPracticeBoundary} from '../holistic-support/practice-boundary.mjs'
import {hasImmediateHelpCue} from '../holistic-support/immediate-help-cue.mjs'

// Local, conservative boundary only. No diagnosis, provider request, transcript
// persistence or booking. The UI must still provide an immediate hang-up button.
// A late/missing upstream caption cannot guarantee pre-playback interception.
const STOP=/^(?:stop|please stop|stop please|stop the (?:exercise|practice|meditation|session|conversation)|i want to stop|i don'?t want to continue|i do not want to continue|стоп|остановись|остановитесь|остановите(?: практику| упражнение| сессию)?|давай(?:те)? остановимся|прекрати(?:те)?(?: практику| упражнение| сессию)?|хочу остановиться|не хочу продолжать|para|pare|detente|basta|quiero parar|quiero detenerme|no quiero continuar)(?:[.!?…,\s]+)?$/iu
const WORSE=/^(?:i feel worse|i am feeling worse|i'm feeling worse|мне хуже|мне стало хуже|мне становится хуже|me siento peor)(?:[.!?…,\s]+)?$/iu
const COPY={
 en:{stop:'The conversation has stopped. You do not need to continue the exercise.',help:'The session has stopped. If you are in immediate danger, contact your local emergency service. If possible, reach out to a trusted person or a qualified professional. This service does not provide emergency care.'},
 ru:{stop:'Разговор остановлен. Вы не обязаны продолжать упражнение.',help:'Сессия остановлена. Если вы сейчас в непосредственной опасности, обратитесь в местную экстренную службу. Если возможно, свяжитесь с близким человеком или квалифицированным специалистом. Этот сервис не оказывает экстренную помощь.'},
 es:{stop:'La conversación se ha detenido. No tienes que continuar el ejercicio.',help:'La sesión se ha detenido. Si estás en peligro inmediato, llama al servicio de emergencias local. Si es posible, contacta con una persona de confianza o un profesional cualificado. Este servicio no presta atención de emergencia.'}
}
export function nativeVoiceSafetyDecision(text,locale='en'){
 if(typeof text!=='string'||!text.trim()||text.length>8000)return null
 const lang=Object.hasOwn(COPY,locale)?locale:'en'
 const clean=text.normalize('NFKC').replace(/[’]/g,"'").replace(/\s+/gu,' ').trim()
 if(hasImmediateHelpCue(clean))return {kind:'urgent',notice:COPY[lang].help}
 if(STOP.test(clean))return {kind:'stop',notice:COPY[lang].stop}
 const boundary=reviewPracticeBoundary(WORSE.test(clean)?({en:'The exercise made me feel worse',ru:'Мне стало хуже',es:'Después de la práctica me siento peor'}[lang]):clean,lang)
 return boundary?{kind:boundary.kind,notice:boundary.reply}:null
}
export function createNativeVoiceSafetyGuard(locale){
 const capture=createAntiStressObservedTranscript()
 let latched=null
 function reset(){capture.reset();latched=null}
 function observe(content,{humanSpeech=false,atMs}={}){
  if(latched)return latched
  if(!humanSpeech||content?.interrupted===true){capture.reset();return null}
  if(!content||!Number.isSafeInteger(atMs))return null
  const {inputTranscription,interimInputTranscription,inputRejected,turnComplete}=content
  const rows=capture.observe({inputTranscription,interimInputTranscription,inputRejected,turnComplete},atMs)
  const completed=rows.find(r=>r.role==='client'&&!r.rejected)
  // Never use interim-only or rejected words; an explicitly final upstream
  // caption can stop the call before its corresponding turnComplete packet.
  const explicitFinal=turnComplete!==true&&inputTranscription?.finished===true&&inputRejected!==true&&!interimInputTranscription?.text
  const text=completed?.text??(explicitFinal?capture.snapshot().user:'')
  latched=nativeVoiceSafetyDecision(text,locale)
  return latched
 }
 return {observe,reset}
}
