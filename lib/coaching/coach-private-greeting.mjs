// Device-only name salutation. Never fall back to a network voice or send the
// stored name to Gemini, a synthesis API, analytics or microphone capture.
// The caller delays capture until done settles. Cancellation is idempotent.
function beginDeviceSpeech({text,locale='en',muted=false,synthesis,Utterance,schedule=setTimeout,clear=clearTimeout}={},maxLength,timeout){
  const unavailable=()=>({done:Promise.resolve('text'),cancel(){}})
  if(muted||typeof text!=='string'||!text.trim()||text.length>maxLength||!synthesis?.speak||typeof Utterance!=='function')return unavailable()
  let voice
  try{voice=(synthesis.getVoices?.()||[]).find(v=>v.localService===true&&String(v.lang||'').toLowerCase().startsWith(locale.toLowerCase()+'-'))||
    (synthesis.getVoices?.()||[]).find(v=>v.localService===true&&String(v.lang||'').toLowerCase()===locale.toLowerCase())}catch{return unavailable()}
  if(!voice)return unavailable()
  let utterance
  try{utterance=new Utterance(text.trim());utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=.94}catch{return unavailable()}
  let resolve,timer,settled=false
  const done=new Promise(r=>{resolve=r})
  function finish(status,cancel=false){
    if(settled)return
    settled=true
    if(timer!==undefined)clear(timer)
    utterance.onend=null;utterance.onerror=null
    if(cancel)try{synthesis.cancel?.()}catch{}
    resolve(status)
  }
  utterance.onend=()=>finish('spoken')
  utterance.onerror=()=>finish('text',true)
  timer=schedule(()=>finish('text',true),timeout)
  try{synthesis.speak(utterance)}catch{finish('text',true)}
  return {done,cancel:()=>finish('text',true)}
}

export function beginPrivateCoachSalutation(options){return beginDeviceSpeech(options,options?.entryRecall===true?420:100,options?.entryRecall===true?20000:6500)}
// Never use a network voice for archive content. Longer, bounded local-only recall.
export function beginPrivateCoachRecallSpeech(options){return beginDeviceSpeech(options,2400,120000)}

const recoverySpeech={
  en:{facts:'Here is what you confirmed.',pending:'Here is where we left off.',review:'Please check what we saved.',decision:'Would you like to start over or continue where we left off?',continueOnly:'Would you like to continue where we left off?'},
  ru:{facts:'Вот что вы подтвердили.',pending:'Вот на чём мы остановились.',review:'Проверьте сохранённые сведения.',decision:'Начнём заново или продолжим с того места, где остановились?',continueOnly:'Продолжим с того места, где остановились?'},
  es:{facts:'Esto es lo que confirmaste.',pending:'Aquí es donde lo dejamos.',review:'Revisa lo que guardamos.',decision:'¿Empezamos de nuevo o continuamos donde lo dejamos?',continueOnly:'¿Continuamos donde lo dejamos?'},
}

export function privateCoachRecoveryText({locale='en',facts=[],pendingQuestion,canRestart=true}={}){
  const {facts:confirmed,pending,review,decision:restartOrContinue,continueOnly}=recoverySpeech[locale]||recoverySpeech.en
  const decision=canRestart?restartOrContinue:continueOnly
  const fragments=[
    ...(facts.length?[confirmed,...facts.map(fact=>/[.!?…]$/u.test(fact)?fact:fact+'.')]:[]),
    ...(pendingQuestion?[pending,pendingQuestion]:[]),
    ...(facts.length?[review]:[]),
    decision,
  ]
  return {decision,speech:fragments.join(' ')}
}
