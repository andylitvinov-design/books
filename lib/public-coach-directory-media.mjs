// Public catalog media scheduling only. Greeting, avatar and live session
// keep their original immediate media paths.
export const DIRECTORY_MEDIA_MARGIN_PX=180;
export function observeDirectoryMedia(element,request,Observer=globalThis.IntersectionObserver){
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
 },{rootMargin:DIRECTORY_MEDIA_MARGIN_PX+'px 0px',threshold:0});
 observer.observe(element);
 return ()=>{active=false;observer.disconnect();};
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

// A decoded public hero video covers this img throughout the normal handoff.
// Keep its initial poster instead of downloading an invisible HD replacement.
// When video is unavailable or reduced motion hides it, retain the existing
// stage-specific fallback, including the approved HD contact frame.
export function publicHeroPoster({context,deferHiddenHeroMedia,motionAllowed,videoReady,openingPoster,currentPoster}){
 return context==='hero'&&deferHiddenHeroMedia&&motionAllowed&&videoReady&&openingPoster
  ?openingPoster:currentPoster;
}
