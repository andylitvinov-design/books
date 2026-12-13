// Public catalog media scheduling only. Greeting, avatar and live session
// keep their original immediate media paths.
export const DIRECTORY_MEDIA_MARGIN_PX=180;
export function observeDirectoryMedia(element,request,Observer=globalThis.IntersectionObserver,margin=DIRECTORY_MEDIA_MARGIN_PX){
 if(!element||typeof request!=='function')throw new TypeError('directory media target required');
 if(typeof Observer!=='function'){
  request();
  return ()=>{};
 }
 let active=true;
 const observer=new Observer(entries=>{
  if(!active||!entries.some(entry=>entry.target===element&&entry.isIntersecting&&entry.boundingClientRect.width>0&&entry.boundingClientRect.height>0))return;
  active=false;
  observer.disconnect();
  request();
 },{rootMargin:margin+'px 0px',threshold:0});
 observer.observe(element);
 return ()=>{if(active){active=false;observer.disconnect();}};
}

/** The selected public hero starts immediately. A hidden successor may warm
 * only after a decoded frame of the active clip has been revealed. Retain the
 * outgoing visible layer during a transition, even while the new one loads.
 * This is transport scheduling, not a change of approved media or its order. */
export function publicHeroLayerRequested({role,videoRole,visibleRole,hasReturn}){
 const roles=['opening','return','presence'];
 if(!roles.includes(role)||!roles.includes(videoRole))return false;
 if(videoRole===role||videoRole===visibleRole)return true;
 if(visibleRole!==role)return false;
 return (role==='opening'&&videoRole===(hasReturn?'return':'presence'))||
        (role==='return'&&videoRole==='presence');
}

// Keep the full-resolution contact anchor immutable for approved cameras,
// generation and private sessions. This content-addressed public derivative
// is the same frame/crop, served by the existing portrait-static cache.
const MIRA_CONTACT_ANCHOR='/images/holistic-house/my-coach-motion/reaction-v4/mira-original-contact-anchor-v3.png';
const MIRA_PUBLIC_CONTACT_POSTER='/images/holistic-house/portrait-static/mira-contact-768-ead394491a96.webp';

// Reuse the approved, content-addressed delivery copy in public browsing surfaces.
// Callers first enforce their own approved media paths; this does not admit new media.
export function publicCoachContactPoster(poster){
 return poster===MIRA_CONTACT_ANCHOR?MIRA_PUBLIC_CONTACT_POSTER:poster;
}

// A decoded public hero video covers this img throughout the normal handoff.
// Keep its original opening poster byte-for-byte; on error or reduced motion,
// use the smaller delivery copy only for the exact Mira contact-frame fallback.
export function publicHeroPoster({context,deferHiddenHeroMedia,motionAllowed,videoReady,openingPoster,currentPoster}){
 if(context!=='hero'||!deferHiddenHeroMedia)return currentPoster;
 if(motionAllowed&&videoReady&&openingPoster)return openingPoster;
 return publicCoachContactPoster(currentPoster);
}

// Public landing only: defer passive video without delaying the SSR poster,
// explicit selection, or any live coaching/greeting renderer.
export function schedulePublicHeroMotionAfterPaint(win,doc,start,maxWaitMs=1800){
  let active=true,queued=false,timer=null,first=null,second=null;
  function removeLoad(){
    win.removeEventListener('load',queue);
    if(timer!==null){win.clearTimeout(timer);timer=null;}
  }
  function queue(){
    if(!active||queued)return;
    queued=true;
    removeLoad();
    // The existing eager poster and layout are already in the document.
    // Give the browser a rendering opportunity before mounting video sources.
    first=win.requestAnimationFrame(()=>{
      first=null;
      if(!active)return;
      second=win.requestAnimationFrame(()=>{
        second=null;
        if(active){active=false;start();}
      });
    });
  }
  if(doc.readyState==='complete')queue();
  else{
    win.addEventListener('load',queue,{once:true});
    // A hanging unrelated resource must not prevent the original greeting.
    timer=win.setTimeout(queue,maxWaitMs);
  }
  return ()=>{
    active=false;
    removeLoad();
    if(first!==null)win.cancelAnimationFrame(first);
    if(second!==null)win.cancelAnimationFrame(second);
  };
}

// Legacy cards resolve their own poster. A modular card can be admitted
// before its approved portrait exists and uses its inline symbol meanwhile.
export function hasDirectoryArtwork(moduleStatic,moduleMotion){
 return !moduleStatic||Boolean(moduleMotion?.poster||moduleStatic.directoryPortrait);
}
