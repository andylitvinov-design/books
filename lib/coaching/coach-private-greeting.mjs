// Device-only name salutation. Never fall back to a network voice or send the
// stored name to Gemini, a synthesis API, analytics or microphone capture.
// The caller delays capture until done settles. Cancellation is idempotent.
function beginDeviceSpeech({text,locale='en',muted=false,synthesis,Utterance,schedule=setTimeout,clear=clearTimeout}={},maxLength,timeout,startTimeout){
  const unavailable=()=>({done:Promise.resolve('text'),cancel(){}})
  if(muted||typeof text!=='string'||!text.trim()||text.length>maxLength||!synthesis?.speak||typeof Utterance!=='function')return unavailable()
  // cancel() clears the device queue. Never enqueue a greeting behind another voice.
  if(startTimeout&&(synthesis.speaking||synthesis.pending||synthesis.paused||typeof synthesis.cancel!=='function'))return unavailable()
  let voice
  try{voice=(synthesis.getVoices?.()||[]).find(v=>v.localService===true&&String(v.lang||'').toLowerCase().startsWith(locale.toLowerCase()+'-'))||
    (synthesis.getVoices?.()||[]).find(v=>v.localService===true&&String(v.lang||'').toLowerCase()===locale.toLowerCase())}catch{return unavailable()}
  if(!voice)return unavailable()
  let utterance
  try{utterance=new Utterance(text.trim());utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=.94}catch{return unavailable()}
  let resolve,timer,startTimer,settled=false,started=false
  const done=new Promise(r=>{resolve=r})
  function finish(status,cancel=false){
    if(settled)return
    settled=true
    if(timer!==undefined)clear(timer)
    if(startTimer!==undefined)clear(startTimer)
    utterance.onstart=null;utterance.onend=null;utterance.onerror=null
    if(cancel)try{synthesis.cancel?.()}catch{}
    resolve(status)
  }
  utterance.onend=()=>finish('spoken')
  utterance.onerror=()=>finish('text',true)
  timer=schedule(()=>finish('text',true),timeout)
  if(startTimeout){
    // Some engines accept speak() silently. Keep the original completion limit
    // if speech did start, including devices that omit the start event.
    utterance.onstart=()=>{started=true;clear(startTimer)}
    startTimer=schedule(()=>{
      if(!settled&&!started&&!synthesis.speaking)finish('text',true)
    },startTimeout)
  }
  try{synthesis.speak(utterance)}catch{finish('text',true)}
  return {done,cancel:()=>finish('text',true)}
}

export function beginPrivateCoachSalutation(options){return beginDeviceSpeech(options,options?.entryRecall===true?420:100,options?.entryRecall===true?20000:6500,800)}
// Never use a network voice for archive content. Longer, bounded local-only recall.
export function beginPrivateCoachRecallSpeech(options){return beginDeviceSpeech(options,2400,120000)}

const recoverySpeech={
  en:{facts:'Here is what you confirmed.',pending:'Here is where we left off.',review:'Has anything changed since then?',meeting:'Last meeting',coach:'Previous coach',used:'Time used',remaining:'Time remaining',recorded:'Last recorded duration',decision:'Would you like to start over or continue where we left off?',continueOnly:'Would you like to continue where we left off?'},
  ru:{facts:'Вот что вы подтвердили.',pending:'Вот на чём мы остановились.',review:'Что-нибудь изменилось с прошлой встречи?',meeting:'Прошлая встреча',coach:'Предыдущий коуч',used:'Пройдено',remaining:'Осталось',recorded:'Последняя сохранённая длительность',decision:'Начнём заново или продолжим с того места, где остановились?',continueOnly:'Продолжим с того места, где остановились?'},
  es:{facts:'Esto es lo que confirmaste.',pending:'Aquí es donde lo dejamos.',review:'¿Ha cambiado algo desde entonces?',meeting:'Última sesión',coach:'Coach anterior',used:'Tiempo utilizado',remaining:'Tiempo restante',recorded:'Última duración registrada',decision:'¿Empezamos de nuevo o continuamos donde lo dejamos?',continueOnly:'¿Continuamos donde lo dejamos?'},
}

const nextIntroduction={
  en:{decision:'For this new introduction, would you like to use your saved profile or start fresh?',continue:'Use my saved profile',restart:'Start fresh'},
  ru:{decision:'Для нового знакомства используем ваш сохранённый профиль или начнём с чистого листа?',continue:'Использовать мой профиль',restart:'С чистого листа'},
  es:{decision:'En esta nueva presentación, ¿quieres usar tu perfil guardado o empezar de cero?',continue:'Usar mi perfil guardado',restart:'Empezar de cero'},
}

export function acquaintanceRecoveryChoices({modes,remainingSeconds},locale){
  const lang=Object.hasOwn(nextIntroduction,locale)?locale:'en'
  // On an expired/closed encounter Continue reuses the profile in a new
  // encounter. On a live encounter it resumes the current one.
  const nextEncounter=remainingSeconds===0&&modes.includes('continue')
  const labels={
    start:{en:'Start introduction',ru:'Начать знакомство',es:'Comenzar presentación'}[lang],
    continue:nextEncounter?nextIntroduction[lang].continue:{en:'Continue',ru:'Продолжить',es:'Continuar'}[lang],
    restart:nextEncounter?nextIntroduction[lang].restart:{en:'Restart',ru:'Начать заново',es:'Empezar de nuevo'}[lang],
  }
  return {nextEncounter,choices:modes.map(id=>({id,label:labels[id]}))}
}

function recoveryDuration(seconds,locale){
  if(!Number.isSafeInteger(seconds)||seconds<0)return ''
  const minutes=Math.floor(seconds/60)
  const format=(n,unit)=>new Intl.NumberFormat(locale,{style:'unit',unit,unitDisplay:'long'}).format(n)
  const units=[]
  if(minutes)units.push(format(minutes,'minute'))
  if(seconds%60||!minutes)units.push(format(seconds%60,'second'))
  return units.join(' ')
}

// This date is the server's last substantive event. Format in the browser's
// calendar and zone. Never substitute the draft's mutable updatedAt.
function recoveryMeetingDate(value,locale,secondsSincePreviousMeeting){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T.*Z$/u.test(value))return ''
  const date=new Date(value)
  if(!Number.isFinite(date.getTime()))return ''
  const formatted=new Intl.DateTimeFormat(locale,{dateStyle:'long'}).format(date)
  if(!Number.isSafeInteger(secondsSincePreviousMeeting)||secondsSincePreviousMeeting<0)return formatted
  /** @type {[Intl.RelativeTimeFormatUnit, number]} */
  const [unit,span]=secondsSincePreviousMeeting>=86400?['day',86400]:
    secondsSincePreviousMeeting>=3600?['hour',3600]:secondsSincePreviousMeeting>=60?['minute',60]:['second',1]
  const interval=new Intl.RelativeTimeFormat(locale).format(-Math.floor(secondsSincePreviousMeeting/span),unit)
  return formatted+' ('+interval+')'
}

export function privateCoachRecoveryText({locale='en',salutation='',previousCoachName='',previousMeetingAt,
  secondsSincePreviousMeeting,elapsedSeconds,remainingSeconds,facts=[],pendingQuestion,canRestart=true,nextEncounter=false}={}){
  const language=Object.hasOwn(recoverySpeech,locale)?locale:'en'
  const copy=recoverySpeech[language]
  const decision=nextEncounter?nextIntroduction[language].decision:canRestart?copy.decision:copy.continueOnly
  const day=recoveryMeetingDate(previousMeetingAt,language,secondsSincePreviousMeeting)
  const elapsed=recoveryDuration(elapsedSeconds,language)
  const remaining=recoveryDuration(remainingSeconds,language)
  const context=[salutation,day&&copy.meeting+': '+day+'.',previousCoachName&&copy.coach+': '+previousCoachName+'.'].filter(Boolean).join(' ')
  const time=[elapsed&&(remaining?copy.used:copy.recorded)+': '+elapsed+'.',remaining&&copy.remaining+': '+remaining+'.'].filter(Boolean).join(' ')
  const confirmed=facts.filter(fact=>typeof fact==='string'&&fact.trim()).slice(0,3)
  const fragments=[
    context,...(confirmed.length?[copy.facts,...confirmed.map(fact=>/[.!?…]$/u.test(fact)?fact:fact+'.')]:[]),
    ...(pendingQuestion?[copy.pending,pendingQuestion]:[]),
    time,confirmed.length?copy.review:'',decision,
  ]
  return {context,time,confirmed,review:confirmed.length?copy.review:'',decision,speech:fragments.filter(Boolean).join(' ')}
}

const recoveryCommands={
  en:{lang:'en-US',continue:['continue','resume','continue where we left off','continue my session','continue session','resume session'],restart:['restart','start over','start again','restart session','new session','start a new session']},
  ru:{lang:'ru-RU',continue:['продолжить','продолжим','давай продолжим','продолжить сессию'],restart:['начать заново','начнем заново','начнём заново','перезапустить','новая сессия','начать новую сессию']},
  es:{lang:'es-ES',continue:['continuar','continuemos','reanudar','continuar sesión','continuar sesion'],restart:['reiniciar','empezar de nuevo','empecemos de nuevo','reiniciar sesión','reiniciar sesion','nueva sesión','nueva sesion','iniciar una nueva sesión']},
}

export function coachRecoveryCommand(value,locale,allowed){
  if(!Object.hasOwn(recoveryCommands,locale)||typeof value!=='string'||value.length>80)return null
  const commands=recoveryCommands[locale]
  const text=value.normalize('NFKC').trim().toLowerCase().replace(/^¡|[.!]+$/gu,'').trim().replace(/\s+/gu,' ')
  return ['continue','restart'].find(mode=>allowed.includes(mode)&&commands[mode].includes(text))||null
}

function localRecognitionLanguage(Recognition,locale){
  return typeof Recognition==='function'&&Recognition.prototype&&'processLocally' in Recognition.prototype?recoveryCommands[locale]?.lang:null
}

export async function localCoachRecognitionAvailable(Recognition,locale){
  const lang=localRecognitionLanguage(Recognition,locale)
  if(!lang||typeof Recognition.available!=='function')return false
  try{return await Recognition.available({langs:[lang],processLocally:true})==='available'}
  catch{return false}
}

export function createLocalCoachRecognition(Recognition,locale){
  const lang=localRecognitionLanguage(Recognition,locale)
  if(!lang)return null
  try{
    const recognizer=new Recognition()
    if(typeof recognizer.start!=='function'||typeof recognizer.abort!=='function')return null
    recognizer.processLocally=true
    if(recognizer.processLocally!==true)return null
    recognizer.lang=lang
    recognizer.continuous=false
    recognizer.interimResults=false
    recognizer.maxAlternatives=1
    return recognizer
  }catch{return null}
}
