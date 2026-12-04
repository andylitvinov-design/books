// Observed upstream transcriptions only; no browser captions, inferred
// practice consent, reviewed fields, or proof of audible playback.
export function createAntiStressObservedTranscript(){
 let input='',output='',invalid=false,inputRejected=false,inputUnfinished=false
 function append(old,chunk){
  if(typeof chunk!=='string'||!chunk.trim())return old
  const v=chunk.trim()
  if(v===old||old.endsWith(v))return old
  if(old&&v.startsWith(old))return v
  return (old+(old?' ':'')+v).trim()
 }
 function reset(){input='';output='';invalid=false;inputRejected=false;inputUnfinished=false}
 function observe(content,atMs){
  if(!content||typeof content!=='object'||!Number.isSafeInteger(atMs))return []
  if(content.interrupted===true)invalid=true
  if(!invalid){
   if(content.inputRejected===true){inputRejected=true;input=''}
   if(!inputRejected&&typeof content.inputTranscription?.text==='string'&&content.inputTranscription.text.trim()){
    input=append(input,content.inputTranscription.text)
    inputUnfinished=content.inputTranscription.finished===false
   }
   output=append(output,content.outputTranscription?.text)
   if(input.length>8000||output.length>8000){invalid=true;input='';output=''}
  }
  if(content.turnComplete!==true)return []
  const completed=invalid?[]:[...((inputRejected||inputUnfinished)?[{role:'client',text:'',atMs,rejected:true}]:input?[{role:'client',text:input,atMs}]:[]),...(output?[{role:'coach',text:output,atMs}]:[])]
  reset();return completed
 }
 return {observe,reset}
}
