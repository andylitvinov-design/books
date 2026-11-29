import {bytesToBase64} from './gemini-live-transport.mjs'

// The standard course capture supplies echo-checked, resampled 16 kHz PCM.
// The private server validates one completed answer at a time. Keep at most
// 20 seconds, a short onset buffer, and never retain silence between turns.
export function createAcquaintanceUtterance(){
 const maxAnswerBytes=640000
 const preRollBytes=6400
 const endSilenceBytes=25600
 let frames=[],bytes=0,quietBytes=0,heardSpeech=false

 function clear(){
  frames=[]
  bytes=0
  quietBytes=0
  heardSpeech=false
 }
 function keepOnsetBuffer(){
  while(bytes>preRollBytes){
   const first=frames[0]
   const excess=bytes-preRollBytes
   if(first.length<=excess){
    bytes-=first.length
    frames.shift()
   }else{
    frames[0]=first.subarray(excess)
    bytes-=excess
   }
  }
 }
 return {
  clear,
  push(pcm,speech){
   if(!pcm.length)return null
   if(!heardSpeech&&!speech){
    const tail=pcm.length>preRollBytes?pcm.slice(-preRollBytes):pcm
    frames.push(tail)
    bytes+=tail.length
    keepOnsetBuffer()
    return null
   }
   const part=pcm.subarray(0,maxAnswerBytes-bytes)
   frames.push(part)
   bytes+=part.length
   heardSpeech=true
   quietBytes=speech?0:quietBytes+part.length
   if(quietBytes<endSilenceBytes&&bytes<maxAnswerBytes)return null

   const answer=new Uint8Array(bytes)
   let offset=0
   for(const frame of frames){
    answer.set(frame,offset)
    offset+=frame.length
   }
   clear()
   // Three-byte-aligned blocks can be concatenated as a single base64 frame.
   const blocks=[]
   for(let at=0;at<answer.length;at+=240000){
    blocks.push(bytesToBase64(answer.subarray(at,at+240000)))
   }
   return {mimeType:'audio/pcm;rate=16000',data:blocks.join('')}
  },
 }
}

export function acquaintanceVoiceReply(result,expectedId,expectedMode){
 const id=result?.encounterId||result?.encounter?.id
 const audio=result?.audio
 const mode=result?.voiceMode||result?.mode
 if(!id||(expectedId&&id!==expectedId)||result?.provider!=='gemini_live'||
   (expectedMode==='public_prompts'?mode!=='public_prompts':expectedMode!=='private_dialogue'||mode==='public_prompts')||
   result.providerAnswered===false||audio?.mimeType!=='audio/pcm;rate=24000'||
   typeof audio.data!=='string'||audio.data.length<4||audio.data.length>1920000||audio.data.length%4!==0)
   throw Error('GEMINI_LIVE_UNAVAILABLE')
 // The server's absolute review time survives a pause or a coach switch.
 const deadline=result.voiceDeadlineAt??(result.encounter?.deadlineAt-35000)
 if(!Number.isFinite(deadline)||deadline<=Date.now())throw Error('GEMINI_LIVE_UNAVAILABLE')
 return {id,deadline,pcm:audio.data}
}
