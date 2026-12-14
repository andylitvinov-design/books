import {hasLukasVideoTrack} from './lukas-video-evidence.mjs'

// Bound background video startup independently of voice. No new provider connection, token, or extra voice budget.
export const CAESAR_VIDEO_OPENING_BUDGET_MS=45000

// One fresh owner attempt. Channel read (5s) and mint (15s) are sequential,
// before WebRTC even starts. Stop a hung SDK before its 15s internal retry.
// The existing frame watchdog owns advancing frames after transport connects.
export function watchNativeCaesarStartup(onTimeout,{scheduleTimer=setTimeout,cancelTimer=clearTimeout}={}){
  const stages=[['sdk',12000],['token',25000],['transport',14000]]
  let next=0,timer=null,closed=false
  function stop(){
    closed=true
    if(timer!==null)cancelTimer(timer)
    timer=null
  }
  function arm(){
    const index=next
    const [stage,delay]=stages[index]
    timer=scheduleTimer(()=>{
      if(closed||next!==index)return
      stop()
      onTimeout(stage)
    },delay)
  }
  arm()
  return {stop,mark(stage){
    if(closed||stage!==stages[next][0])return
    cancelTimer(timer);timer=null
    if(++next===stages.length)stop()
    else arm()
  }}
}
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
        if(!Number.isFinite(deadline)||!Number.isFinite(time)){finish('timeout');return}
        const status=readStatus()
        if(status==='live'){finish('ready');return}
        if(TERMINAL.has(status)){finish('voice-only');return}
        // A throttled callback must not tear down an already verified live stream.
        if(time>=deadline){finish('timeout');return}
        timer=scheduleTimer(check,Math.min(80,deadline-time))
      }catch{finish('voice-only')}
    }
    if(signal?.aborted){abort();return}
    signal?.addEventListener('abort',abort,{once:true})
    check()
  })
}
