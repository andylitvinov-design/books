// Shared observed upstream captions: drafts never become protocol evidence.
import {assembleObservedInputCaption,appendObservedCaption} from './gemini-caption-assembly.mjs'
// A local finalization signal cannot arrive in provider JSON. It never supplies
// speech or a model completion: only an already finalized buffered input may emit.
const finalizedInputBoundary=Symbol('finalized-input-boundary')
export const finalizedObservedInputBoundary=()=>({[finalizedInputBoundary]:true})
export function createAntiStressObservedTranscript(){
 let input='',interim='',output='',invalid=false,inputRejected=false,inputUnfinished=false
 let captionEvidence={},pendingInputCaption=null,explicitInputFinal=false
 const append=appendObservedCaption
 const offset=value=>typeof value==='string'&&/^\d{1,6}(?:\.\d{1,9})?s$/u.test(value)?Number(value.slice(0,-1)):null
 function reject(){inputRejected=true;input='';interim='';inputUnfinished=false;captionEvidence={};pendingInputCaption=null;explicitInputFinal=false}
 function acceptFinal(caption){
  input=assembleObservedInputCaption(captionEvidence,input,{input:caption.text,inputStart:offset(caption.startOffset),inputEnd:offset(caption.endOffset)})
  if(captionEvidence.captionRejected)reject()
 }
 function reset(){input='';interim='';output='';invalid=false;inputRejected=false;inputUnfinished=false;captionEvidence={};pendingInputCaption=null;explicitInputFinal=false}
 function snapshot(){return {user:invalid||inputRejected?'':append(input,interim),assistant:invalid?'':output}}
 function observe(content,atMs,{onCompletedInput}={}){
  if(!content||typeof content!=='object'||!Number.isSafeInteger(atMs))return []
  if(content[finalizedInputBoundary]===true){
   const rows=!invalid&&!inputRejected&&!inputUnfinished&&explicitInputFinal&&input?[{role:'client',text:input,atMs}]:[]
   reset();return rows
  }
  if(content.interrupted===true)invalid=true
  if(!invalid){
   if(content.inputRejected===true)reject()
   const caption=content.inputTranscription
   if(!inputRejected&&typeof caption?.text==='string'&&caption.text.trim()){
    if(caption.finished===false){interim=caption.text.trim();inputUnfinished=true;pendingInputCaption={...caption};explicitInputFinal=false}
    else {acceptFinal(caption);interim='';inputUnfinished=false;pendingInputCaption=null;explicitInputFinal=caption.finished===true&&!inputRejected}
   }else if(!inputRejected&&caption?.finished===true&&!content.interimInputTranscription?.text){
    // The provider may finalize its own inputTranscription with a marker
    // carrying no text. Only finalize that stream's exact buffered segment;
    // never promote the separate low-latency interim hypothesis.
    if(pendingInputCaption){acceptFinal(pendingInputCaption);interim='';inputUnfinished=false;pendingInputCaption=null;explicitInputFinal=!inputRejected}
    else if(input&&!inputUnfinished)explicitInputFinal=true
   }
   const partial=content.interimInputTranscription?.text
   if(!inputRejected&&typeof partial==='string'&&partial.trim()){
    interim=partial.trim();inputUnfinished=true;pendingInputCaption=null;explicitInputFinal=false
   }
   output=append(output,content.outputTranscription?.text)
   if(input.length+interim.length>8000)reject()
   if(output.length>8000){invalid=true;output=''}
  }
  if(content.turnComplete!==true)return []
  const completed=invalid?[]:[...((inputRejected||inputUnfinished)?[{role:'client',text:'',atMs,rejected:true}]:input?[{role:'client',text:input,atMs}]:[]),...(output?[{role:'coach',text:output,atMs}]:[])]
  if(!invalid&&!inputRejected&&!inputUnfinished&&input)onCompletedInput?.({explicit:explicitInputFinal})
  reset();return completed
 }
 // Explicitly finalized ASR only, without consuming the active turn or treating
 // interim hypotheses / implicit segment boundaries as a navigation decision.
 const explicitFinalInput=()=>!invalid&&!inputRejected&&!inputUnfinished&&explicitInputFinal&&input?input:null
 const inputSettled=()=>invalid||inputRejected||Boolean(input)&&!inputUnfinished
 // A settled caption may justify waiting for a normal reply. This grants no navigation or protocol evidence.
 const canWaitForOrdinaryReply=()=>!invalid&&!inputRejected&&!inputUnfinished&&!interim&&Boolean(input)
 return {observe,reset,snapshot,inputSettled,explicitFinalInput,canWaitForOrdinaryReply}
}

// A completed model turn is not evidence that ASR succeeded. If real mic
// frames were voiced but no caption arrived, ask for repair, never infer it.
export function markMissingNativeCaption(content,{humanSpeech=false,priorText=''}={}){
 if(!content||content.turnComplete!==true||content.interrupted===true||humanSpeech!==true||content.inputRejected===true)return content
 const hasText=value=>typeof value==='string'&&Boolean(value.trim())
 if(hasText(priorText)||hasText(content.inputTranscription?.text)||hasText(content.interimInputTranscription?.text))return content
 return {...content,inputRejected:true}
}
