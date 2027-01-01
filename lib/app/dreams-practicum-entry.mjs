// A public lesson selection only. The Daybook owns account checks and writes.
const valid=id=>typeof id==='string'&&/^dreams_0[1-6]$/.test(id)
const key='hh:dreams-practicum-entry'
export function dreamsPracticumHref(lang,id){
 return ['ru','en','es'].includes(lang)&&valid(id)?'/'+lang+'/my-page?practice='+id+'#daybook':null
}
export function dreamsEntry(search){
 const params=new URLSearchParams(search),ids=params.getAll('practice')
 return ids.length===1&&valid(ids[0])?ids[0]:null
}
export function rememberDreamsEntry(){
 const id=dreamsEntry(window.location.search)
 if(id)try{window.sessionStorage.setItem(key,JSON.stringify({id,until:Date.now()+15*60*1000}))}catch{}
}
export function takeDreamsEntry(){
 const direct=dreamsEntry(window.location.search)
 try{
  const raw=window.sessionStorage.getItem(key)
  window.sessionStorage.removeItem(key)
  if(!direct&&raw&&window.location.hash==='#daybook'){
   const pending=JSON.parse(raw)
   if(valid(pending?.id)&&pending.until>Date.now())return pending.id
  }
 }catch{}
 return direct
}
