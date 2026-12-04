// Only public directory cards opt in. The hero, greeting, avatar and live
// session keep their existing immediate media paths.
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
