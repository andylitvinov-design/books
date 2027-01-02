// A first-party, fixed-introduction MP3 starts inside the original user Play
// gesture. Browsers can then stream audio as bytes arrive, rather than waiting
// for an asynchronous fetch + full Blob + decodeAudioData (slow on iOS).
// This helper never touches the microphone or stores recorded audio.
import {resolveClarityDialogueRelease} from '../coaching/clarity-scenario-releases.mjs'
import {coachOpeningPolicy} from '../coaching/coach-opening-revisions.mjs'
import {getCoachModulePackage} from '../coaching/coach-modules/public-index.mjs'
import {moduleIntroPath,isModuleIntroPath} from '../coaching/coach-modules/recorded-greeting.mjs'

const PUBLIC_INTRO=/^\/api\/coaching\/intro\/(?:(?:en|ru|es)\/(?:mira|max|sofia|alex|merlin|harry|genie|caesar|lea|noah|iris|ray)\?v=2|(?:en|ru)\/genie\?v=3|en\/(?:mira|max|sofia|alex|merlin|harry|genie)\?v=4|ru\/(?:alex|max)\?v=4|(?:en|ru)\/caesar\?v=5|(?:en|ru|es)\/harry\?v=6|(?:en|ru|es)\/(?:mira|max|sofia|alex|merlin|harry|genie|caesar|lea|noah|iris|ray)\?v=[789]|ru\/merlin\?v=1[0-3]|(?:en|ru|es)\/(?:mira|max|sofia|alex|merlin|harry|genie|caesar|lea|noah|iris|ray)\?v=14)$/

export function coachIntroAudioPath(coach,locale){
  const c=String(coach||''),l=String(locale||'')
  if(getCoachModulePackage(c)?.kind==='new')return moduleIntroPath(c,l)
  const version=c==='merlin'&&l==='ru'?10:c==='harry'&&['en','ru','es'].includes(l)?6:c==='caesar'&&['ru','en'].includes(l)?5:(l==='en'&&/^(?:mira|max|sofia|alex|merlin|harry|genie)$/.test(c)||l==='ru'&&/^(?:alex|max)$/.test(c))?4:c==='genie'&&l==='ru'?3:2
  const url=`/api/coaching/intro/${l}/${c}?v=${version}`
  return PUBLIC_INTRO.test(url)?url:null
}

// v7 is the short session opening; v6 remains the protected original Harry greeting.
export function coachSessionOpeningAudioPath(coach,locale,scope){
  // The old v7 cache may contain recordings from either side of #5912.
  const priorVersion=resolveClarityDialogueRelease(scope?.courseSessionId)?(coachOpeningPolicy(scope)==='contact-first'?8:9):7
  const goalOpening=scope?.courseSessionId==='clarity_day_1'&&['clarity-20261204-goal','clarity-20261205-measured-goal'].includes(resolveClarityDialogueRelease(scope.courseSessionId,scope.dialogueRelease)?.id)
  const version=goalOpening?14:coach==='merlin'&&locale==='ru'?priorVersion+4:priorVersion
  const url='/api/coaching/intro/'+String(locale||'')+'/'+String(coach||'')+'?v='+version
  return PUBLIC_INTRO.test(url)?url:null
}

export function startDirectCoachIntroAudio(url,{environment,onStart,onEnd,onError,onBlocked,fallbackText,locale,muted=false,probeMuted:initialProbeMuted=false,archiveOnly=false}={}){
  const w=environment||(typeof window!=='undefined'?window:null)
  if((!PUBLIC_INTRO.test(url)&&!isModuleIntroPath(url))||!w?.Audio)throw new Error('COACH_INTRO_AUDIO_INVALID')
  const audio=new w.Audio()
  let cancelled=false,finished=false,started=false,timer=null,attemptId=0,retries=0,utterance=null
  let userMuted=Boolean(muted),probeMuted=Boolean(initialProbeMuted)
  const setProbeMuted=value=>{
    if(cancelled||finished)return
    probeMuted=Boolean(value);audio.muted=userMuted||probeMuted
    if(utterance)try{if(probeMuted)w.speechSynthesis?.pause?.();else if(!userMuted)w.speechSynthesis?.resume?.()}catch{}
  }
  const setMuted=value=>{
    userMuted=Boolean(value);audio.muted=userMuted||probeMuted
    if(userMuted&&utterance){
      const voice=utterance,finish=voice.onend
      voice.onend=null;voice.onerror=null
      try{w.speechSynthesis?.cancel()}catch{}
      finish?.()
    }
  }
  const clear=()=>{if(timer!==null){(w.clearTimeout||clearTimeout)(timer);timer=null}}
  const detach=()=>{audio.onplaying=null;audio.onended=null;audio.onerror=null;audio.onstalled=null}
  const cancel=()=>{
    if(cancelled)return
    cancelled=true;clear();detach();attemptId++
    if(utterance){utterance.onstart=null;utterance.onend=null;utterance.onerror=null;utterance=null;try{w.speechSynthesis?.cancel()}catch{}}
    try{audio.pause()}catch{}
    try{audio.removeAttribute('src');audio.load()}catch{}
  }
  const terminal=error=>{
    if(cancelled||finished)return
    finished=true;clear()
    if(error?.name==='NotAllowedError')onBlocked?.()
    else onError?.(error)
    cancel()
  }
  const deviceFallback=error=>{
    if(userMuted){finished=true;clear();onEnd?.();cancel();return}
    if(isModuleIntroPath(url)||/\/ru\/merlin\?v=1[0-3]$/.test(url)||/\?v=[457]$/.test(url)||/\/(?:en|ru)\/harry\?v=6$/.test(url)||/\/(?:ru|en)\/(?:mira|max|sofia|alex|merlin|harry|genie|caesar)\?v=[23]$/.test(url)||!fallbackText||!w.speechSynthesis?.speak||!w.SpeechSynthesisUtterance){terminal(error);return}
    try{
      const speech=w.speechSynthesis
      const voice=new w.SpeechSynthesisUtterance(fallbackText)
      utterance=voice
      voice.lang={en:'en-US',ru:'ru-RU',es:'es-ES'}[locale]||'en-US'
      const voices=(speech.getVoices?.()||[]).filter(item=>String(item.lang||'').toLowerCase().split(/[-_]/)[0]===(locale||'en'))
      const localVoice=voices.find(item=>item.localService===true)
      if((archiveOnly||/\?v=[89]$/.test(url))&&!localVoice){utterance=null;terminal(error);return}
      if(voices.length)voice.voice=localVoice||voices[0]
      voice.onstart=()=>{
        if(cancelled||finished||started)return
        started=true;clear();onStart?.('device')
      }
      voice.onend=()=>{
        if(cancelled||finished)return
        finished=true;clear();utterance=null;onEnd?.();cancel()
      }
      voice.onerror=()=>terminal(error)
      timer=(w.setTimeout||setTimeout)(()=>{if(!started)terminal(error)},5000)
      if(speech.speaking||speech.pending)speech.cancel()
      speech.speak(voice)
      if(probeMuted)speech.pause?.()
      else if(speech.paused)speech.resume()
    }catch{terminal(error)}
  }
  const fail=error=>{
    if(cancelled||finished)return
    clear();detach();attemptId++
    try{audio.pause();audio.removeAttribute('src');audio.load()}catch{}
    if(started){terminal(error);return}
    if(retries===0){retries++;play();return}
    deviceFallback(error)
  }
  audio.preload='auto'
  audio.playsInline=true
  audio.muted=userMuted||probeMuted
  audio.volume=1
  const play=()=>{
    const id=++attemptId
    const failure=error=>{if(!cancelled&&!finished&&id===attemptId)fail(error)}
    audio.onplaying=()=>{
      if(cancelled||finished||started||id!==attemptId||audio.paused===true||audio.ended===true)return
      started=true;clear();onStart?.('recording')
    }
    audio.onended=()=>{
      if(cancelled||finished||id!==attemptId||!started||audio.ended!==true)return
      finished=true;clear();onEnd?.();cancel()
    }
    audio.onerror=()=>failure(new Error('COACH_INTRO_AUDIO_ERROR'))
    // First play stays synchronous in the original user gesture.
    const setTimeoutFn=w.setTimeout||setTimeout
    timer=setTimeoutFn(()=>{if(!started)failure(new Error('COACH_INTRO_AUDIO_TIMEOUT'))},(isModuleIntroPath(url)||/\?v=(?:[34567]|1[0-36])$/.test(url))?60000:30000)
    try{
      audio.src=archiveOnly?url+'&archive=1':url
      const result=audio.play()
      if(result?.catch)void result.catch(failure)
    }catch(error){failure(error)}
  }
  play()
  return {audio,cancel,setMuted,setProbeMuted}
}

// A missing recording must never trigger synthesis or switch the coach's language.
export async function findAcquaintanceGreeting(coach, locale, signal, fetcher = globalThis.fetch) {
  const presentation = coachIntroAudioPath(coach, locale)
  if (!presentation) return null
  const greeting = '/api/coaching/intro/' + locale + '/' + coach + (coach==='merlin'&&locale==='ru'?'?v=12':'?v=8')
  // New module IDs have their own pinned presentation version, not a legacy
  // v8 greeting. Never spend a request on a known-invalid archive route.
  const candidates = [...new Set([greeting, presentation])].filter(path => PUBLIC_INTRO.test(path) || isModuleIntroPath(path))
  for (const path of candidates) {
    if (signal.aborted) return null
    try {
      const response = await fetcher(path + '&archive=1', {
        method: 'HEAD', credentials: 'same-origin', cache: 'no-store',
        signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
      })
      const length = response.headers.get('content-length')
      const validLength = length === null || (/^\d+$/.test(length) && Number.isSafeInteger(Number(length)) && Number(length) > 0)
      // A no-content or partial response is not proof that the complete fixed
      // recording is available. Streaming storage may omit Content-Length.
      if (!signal.aborted && response.status === 200 && /^audio\/mpeg(?:\s*;|$)/i.test(response.headers.get('content-type') || '') &&
          validLength) return path
    } catch {
      if (signal.aborted) return null
    }
  }
  return null
}
