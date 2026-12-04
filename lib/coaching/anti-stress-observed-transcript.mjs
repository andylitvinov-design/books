// Shared observed upstream captions: drafts never become protocol evidence.
export function createAntiStressObservedTranscript(){
 let input='',interim='',output='',invalid=false,inputRejected=false,inputUnfinished=false
 let segments=new Map(),plain=false
 function append(old,chunk){
  if(typeof chunk!=='string'||!chunk.trim())return old
  const v=chunk.trim()
  if(v===old||old.endsWith(' '+v))return old
  if(old&&v.startsWith(old))return v
  return (old+(old&&!/^[,.!?…]/u.test(v)?' ':'')+v).trim()
 }
 const offset=value=>typeof value==='string'&&/^\d{1,6}(?:\.\d{1,9})?s$/u.test(value)?Number(value.slice(0,-1)):null
 function reject(){inputRejected=true;input='';interim='';inputUnfinished=false;segments.clear()}
 function acceptFinal(caption){
  const v=caption.text.trim(),start=offset(caption.startOffset),end=offset(caption.endOffset)
  if(start!==null&&end!==null&&end>start){
   if(plain&&input){
    if(v!==input&&!v.startsWith(input)){reject();return}
    plain=false
   }
   const prior=segments.get(start)
   if(prior&&prior.end>end)return
   if(!prior&&segments.size>=512){reject();return}
   for(const [at,part] of segments)if(at!==start&&at<end&&part.end>start){reject();return}
   segments.set(start,{text:v,end})
   input=[...segments].sort(([a],[b])=>a-b).map(([,p])=>p.text).join(' ').replace(/ +([,.;:!?…])/gu,'$1')
  }else if(segments.size){
   if(v===input)return
   if(v.startsWith(input+' ')){segments.clear();plain=true;input=v}
   else reject()
  }else {plain=true;input=append(input,v)}
 }
 function reset(){input='';interim='';output='';invalid=false;inputRejected=false;inputUnfinished=false;segments=new Map();plain=false}
 function snapshot(){return {user:invalid||inputRejected?'':append(input,interim),assistant:invalid?'':output}}
 function observe(content,atMs){
  if(!content||typeof content!=='object'||!Number.isSafeInteger(atMs))return []
  if(content.interrupted===true)invalid=true
  if(!invalid){
   if(content.inputRejected===true)reject()
   const caption=content.inputTranscription
   if(!inputRejected&&typeof caption?.text==='string'&&caption.text.trim()){
    if(caption.finished===false){interim=caption.text.trim();inputUnfinished=true}
    else {acceptFinal(caption);interim='';inputUnfinished=false}
   }
   const partial=content.interimInputTranscription?.text
   if(!inputRejected&&typeof partial==='string'&&partial.trim()){
    interim=partial.trim();inputUnfinished=true
   }
   output=append(output,content.outputTranscription?.text)
   if(input.length+interim.length>8000)reject()
   if(output.length>8000){invalid=true;output=''}
  }
  if(content.turnComplete!==true)return []
  const completed=invalid?[]:[...((inputRejected||inputUnfinished)?[{role:'client',text:'',atMs,rejected:true}]:input?[{role:'client',text:input,atMs}]:[]),...(output?[{role:'coach',text:output,atMs}]:[])]
  reset();return completed
 }
 return {observe,reset,snapshot}
}

// A completed model turn is not evidence that ASR succeeded. If real mic
// frames were voiced but no caption arrived, ask for repair, never infer it.
export function markMissingNativeCaption(content,{humanSpeech=false,priorText=''}={}){
 if(!content||content.turnComplete!==true||content.interrupted===true||humanSpeech!==true||content.inputRejected===true)return content
 const hasText=value=>typeof value==='string'&&Boolean(value.trim())
 if(hasText(priorText)||hasText(content.inputTranscription?.text)||hasText(content.interimInputTranscription?.text))return content
 return {...content,inputRejected:true}
}
