export {motionEncoder,motionFrame} from './caesar-mouth-shapes.mjs'

// One playback clock, one visible subscriber. No speech is buffered here.
// A closed voice run cannot reattach after a change of coach or scenario.
export function createCaesarMotionSource(ticket,isCurrent){
 if(typeof ticket!=='string'||!ticket||ticket.length>160||typeof isCurrent!=='function')return null
 let target=null,closed=false
 const active=()=>!closed&&isCurrent()
 const clear=()=>{try{target?.clear()}catch{}}
 function release(){
  const previous=target
  target=null
  try{void previous?.stop()}catch{}
 }
 return {ticket,active,clear,
  close(){closed=true;release()},
  bind(layer){
   if(!layer||!active()||target)return null
   target=layer
   return ()=>{if(target===layer)release()}
  },
  playback(samples,start,context){
   const layer=target
   if(!layer)return
   const allowed=()=>target===layer&&active()&&typeof document!=='undefined'&&document.visibilityState==='visible'
   try{if(allowed())layer.schedule(samples,start,context,allowed);else release()}catch{release()}
  }
 }
}
