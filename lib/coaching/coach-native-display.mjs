'use client'
import {useSyncExternalStore} from 'react'

// Physical-pixel cap: CSS cover may crop a source but cannot magnify it past
// its native raster when both rendered axes are capped. No upscaled masters.
export function coachNativeMediaBounds(media,dpr=1){
 if(!Number.isFinite(media?.width)||!Number.isFinite(media?.height)||media.width<=0||media.height<=0)return undefined
 const ratio=Number.isFinite(dpr)&&dpr>0?Math.max(1,dpr):1
 return {maxWidth:Math.floor(media.width/ratio)+'px',maxHeight:Math.floor(media.height/ratio)+'px',margin:'auto',objectFit:'contain'}
}
function readRatio(){return typeof window==='undefined'?1:window.devicePixelRatio||1}
function subscribe(notify){
 if(typeof window==='undefined')return ()=>{}
 let query
 const update=()=>{query?.removeEventListener?.('change',update);query=window.matchMedia?.('(resolution: '+readRatio()+'dppx)');query?.addEventListener?.('change',update);notify()}
 query=window.matchMedia?.('(resolution: '+readRatio()+'dppx)')
 query?.addEventListener?.('change',update)
 window.addEventListener('resize',update)
 return ()=>{query?.removeEventListener?.('change',update);window.removeEventListener('resize',update)}
}
const serverRatio=()=>1
export function useCoachNativeRatio(){return useSyncExternalStore(subscribe,readRatio,serverRatio)}
