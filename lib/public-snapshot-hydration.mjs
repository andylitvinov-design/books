// Only for the complete server-rendered public catalogue. Let the browser
// paint the poster and navigation before loading the route and full styles.
// Start immediately on input, background navigation or print. Do not wait
// for a gesture, a network-idle window, or a media download.
export function loadCatalogueResources(scripts){
  // Hold only an explicit public portrait selection until React mounts.
  // Never replay a click, voice start, consent, form, purchase or navigation.
  const rail=document.querySelector('[data-my-coach-catalog] [data-my-coach-rail]');
  if(rail){
    let pending;
    // React listens on document and otherwise tries to synchronously hydrate
    // the whole root on pointerdown. Only this unmounted, button-only public
    // chooser handles its own gestures. Scrolling, focus and the native click
    // default remain intact. Never consume a link, submit or voice action.
    const gestures=['pointerdown','pointerup','touchstart','touchend','mousedown','mouseup','click'];
    function remember(event){
      const button=event.target.closest?.('button[type="button"]');
      if(!event.isTrusted||!button||button.disabled||button.form||button.parentNode!==rail||
         !button.querySelector('[data-persona]')||event.target.closest('a'))return;
      event.stopPropagation();
      if(event.type!=='click')return;
      pending?.removeAttribute('data-hh-pending');
      pending=button;
      button.setAttribute('data-hh-pending','');
    }
    for(const name of gestures)addEventListener(name,remember,{capture:true,passive:true});
    rail.takePortraitSelection=()=>{
      for(const name of gestures)removeEventListener(name,remember,true);
      delete rail.takePortraitSelection;
      pending?.removeAttribute('data-hh-pending');
      return pending&&pending.parentNode===rail?pending.querySelector('[data-persona]')?.dataset.persona:null;
    };
  }
  let started=false,paint;
  const events=['pointerdown','keydown','beforeprint','visibilitychange'];
  function start(){
    if(started)return;
    started=true;
    paint?.disconnect();
    for(const name of events)removeEventListener(name,start,true);
    for(const link of document.querySelectorAll('link[data-hh-full-css][disabled]'))link.disabled=false;
    // Only literal build-verified same-origin URLs and SRI. Never copy a
    // script URL, attribute, text or listener from the live DOM.
    const brotli=window.performance?.getEntriesByType?.('navigation')[0]?.contentEncoding==='br';
    function load(src,integrity,compressed){
      const node=document.createElement('script');
      node.async=true;
      node.integrity=integrity;
      if(compressed)node.onerror=()=>load(src,integrity);
      node.src=compressed||src;
      document.head.appendChild(node);
    }
    for(const [src,integrity,compressed] of scripts)load(src,integrity,brotli&&compressed);
  }
  for(const name of events)addEventListener(name,start,{capture:true,passive:true});
  // Background WebViews may report visible while suspending animation frames.
  setTimeout(start,750);
  if(document.hidden||typeof requestAnimationFrame!=='function')start();
  if(document.hidden||typeof requestAnimationFrame!=='function')return start();
  // Animation frames can run while the critical styles still block paint.
  // Give the first content a frame to reach the screen before the full CSS
  // and hydration compete with it. Input and the original deadline always win.
  function yieldFrame(){
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(!started)setTimeout(start,0);
    }));
  }
  if(typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes?.includes('paint')){
    try{
      paint=new PerformanceObserver(list=>{
        if(started||!list.getEntries().some(entry=>entry.name==='first-contentful-paint'))return;
        paint.disconnect();
        yieldFrame();
      });
      paint.observe({type:'paint',buffered:true});
      return;
    }catch{
      // Some WebViews expose paint timing without buffered observation.
      paint?.disconnect();
    }
  }
  yieldFrame();
}
