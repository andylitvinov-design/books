import {applyCatalogPreference,catalogPreferenceView,emptyCatalogPreferences} from './coach-catalog-preferences.mjs'

// Authenticated choices stay in memory and are reverified when returning to a tab.
// Do not import an unowned legacy browser favorite into an authenticated account.
export function createCatalogPreferenceSession({request,readGuest,writeGuest,publish}){
 let epoch=0,disposed=false,op=null,current={status:'loading',...emptyCatalogPreferences()}
 const change=value=>{current=value;publish(value)}
 const cancel=()=>{epoch++;op?.controller.abort();op=null}
 const suspend=()=>{if(!disposed){cancel();change({status:'loading',...emptyCatalogPreferences()})}}
 const begin=kind=>{const token=epoch,controller=new AbortController();op={kind,controller};return {controller,live:()=>!disposed&&epoch===token&&!controller.signal.aborted}}
 async function refresh(){
  if(disposed||op?.kind==='read')return
  suspend()
  const {controller,live}=begin('read')
  try{
   const value=await request(undefined,undefined,controller.signal)
   if(!live())return
   if(value?.guest===true&&Object.keys(value).length!==1)throw Error('INVALID_GUEST_MARKER')
   if(value?.guest===true&&Object.keys(value).length===1){
    let guest=emptyCatalogPreferences()
    try{guest=catalogPreferenceView(readGuest())}catch{/* storage unavailable */}
    change({status:'guest',...guest})
   }else{
    if(typeof value?.accountId!=='string'||!value.accountId)throw Error('ACCOUNT_CHANGED')
    change({status:'ready',accountId:value.accountId,...catalogPreferenceView(value)})
   }
  }catch{
   if(live())change({status:'error',...emptyCatalogPreferences()})
  }finally{if(live())op=null}
 }
 async function write(action){
  if(disposed||op||!['ready','guest'].includes(current.status))return false
  const previous=current,raw={...action,expectedVersion:previous.version}
  let intended
  try{intended=applyCatalogPreference(previous,raw)}catch{return false}
  if(previous.status==='guest'){
   try{writeGuest(intended)}catch{/* memory remains usable */}
   change({status:'guest',...intended})
   return true
  }
  const {controller,live}=begin('write')
  change({...previous,status:'saving'})
  try{
   const value=await request(raw,previous.accountId,controller.signal)
   if(!live())return false
   if(value?.accountId!==previous.accountId||value.saved!==true||value.version===null||value.version===previous.version)
    throw Error('UNCONFIRMED_SAVE')
   const saved=catalogPreferenceView(value)
   if(saved.courseId!==intended.courseId||JSON.stringify(saved.favorites)!==JSON.stringify(intended.favorites))
    throw Error('UNCONFIRMED_SAVE')
   change({status:'ready',accountId:previous.accountId,...saved})
   return true
  }catch(error){
   if(live())change({status:error?.status===409?'conflict':'error',...emptyCatalogPreferences()})
   return false
  }finally{if(live())op=null}
 }
 return {refresh,write,suspend,dispose(){disposed=true;cancel()}}
}
