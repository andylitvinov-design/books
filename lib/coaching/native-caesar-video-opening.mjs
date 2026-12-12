import {hasLukasVideoTrack} from './lukas-video-evidence.mjs'

// Bound background video startup independently of voice. No new provider connection, token, or extra voice budget.
export const CAESAR_VIDEO_OPENING_BUDGET_MS=12000
const TERMINAL=new Set(['failed','ended','unavailable','unconfirmed','rate','window','voice-only'])
export function nativeCaesarVideoOpeningStatus(portrait){
  // This is the existing pilot's frame-verified status, scoped to its own portal.
  // A still image or a merely attached track is not sufficient evidence.
  const status=portrait?.querySelector?.('[data-owner-simli-dialogue="coach"][data-caesar-video-status]')?.getAttribute('data-caesar-video-status')
  if(status==='live'&&!hasLukasVideoTrack(portrait?.querySelector?.('video')))return 'connecting'
  return status||'connecting'
}

export function waitForNativeCaesarVideoOpening({readStatus,isCurrent,deadline,signal,now=()=>performance.now(),scheduleTimer=setTimeout,cancelTimer=clearTimeout}){
  return new Promise(resolve=>{
    let done=false,timer=null
    const finish=result=>{
      if(done)return
      done=true
      if(timer!==null)cancelTimer(timer)
      signal?.removeEventListener('abort',abort)
      resolve(result)
    }
    const abort=()=>finish('cancelled')
    function check(){
      timer=null
      if(done)return
      try{
        if(signal?.aborted||!isCurrent()){finish('cancelled');return}
        const time=now()
        if(!Number.isFinite(deadline)||!Number.isFinite(time)||time>=deadline){finish('timeout');return}
        const status=readStatus()
        if(status==='live'){finish('ready');return}
        if(TERMINAL.has(status)){finish('voice-only');return}
        timer=scheduleTimer(check,Math.min(80,deadline-time))
      }catch{finish('voice-only')}
    }
    if(signal?.aborted){abort();return}
    signal?.addEventListener('abort',abort,{once:true})
    check()
  })
}
