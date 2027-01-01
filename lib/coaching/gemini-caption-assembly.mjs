// Local caption assembly only: no provider, storage, private-context or
// semantic inference. A contradictory timing range is never protocol evidence.
export const MAX_OBSERVED_CAPTION_CHARS=8000
// Missing provider offsets are allowed for legacy captions. An explicitly
// malformed offset must not be downgraded to that untimed compatibility path.
export function observedCaptionTiming(caption){
 const offset=value=>typeof value==='string'&&/^\d{1,6}(?:\.\d{1,9})?s$/u.test(value)?Number(value.slice(0,-1)):null
 const inputStart=offset(caption?.startOffset),inputEnd=offset(caption?.endOffset)
 const inputTimingInvalid=caption?.startOffset!=null&&inputStart===null||caption?.endOffset!=null&&inputEnd===null
 return {inputStart,inputEnd,...(inputTimingInvalid?{inputTimingInvalid:true}:{})}
}
// A cumulative revision may change terminal punctuation without changing
// the spoken words. Require an actual word boundary, not a lexical prefix
// ("да" / "давайте", "no" / "nothing"). Never infer or splice new words.
function isCaptionExtension(prior,next){
 if(!prior||!next)return false
 const stem=prior.replace(/[.,!?…;:]+$/u,'').trimEnd()
 if(!stem||!next.startsWith(stem))return false
 const following=next.slice(stem.length)
 return !following||/^[\s.,!?…;:]/u.test(following)
}
export function appendObservedCaption(old,chunk){
 const prior=typeof old==='string'?old:''
 if(typeof chunk!=='string'||!chunk.trim())return prior
 const v=chunk.trim()
 if(v===prior||prior.endsWith(' '+v))return prior
 if(isCaptionExtension(prior,v))return v
 return (prior+(prior&&!/^[,.!?…;:]/u.test(v)?' ':'')+v).trim()
}
export function assembleObservedInputCaption(evidence,existing,frame){
 const prior=typeof existing==='string'?existing:''
 if(!evidence||evidence.captionRejected===true||typeof frame?.input!=='string'||!frame.input.trim())return prior
 const text=frame.input.trim(),start=frame.inputStart,end=frame.inputEnd
 const reject=()=>{evidence.captionRejected=true;return prior}
 if(text.length>MAX_OBSERVED_CAPTION_CHARS||frame.inputTimingInvalid===true)return reject()
 const bounded=value=>value.length<=MAX_OBSERVED_CAPTION_CHARS?value:reject()
 const timed=Number.isFinite(start)&&Number.isFinite(end)
 if(timed){
  if(start<0||end<=start)return reject()
  if(evidence.captionPlain&&prior){
   if(!isCaptionExtension(prior,text))return reject()
   evidence.captionPlain=false
  }
  const segments=evidence.segments??=new Map()
  const previous=segments.get(start)
  if(previous&&previous.end>end)return prior
  evidence.endOffset=Math.max(evidence.endOffset??0,end)
  if(!previous&&segments.size>=512)return reject()
  for(const [at,segment] of segments)if(at!==start&&at<end&&segment.end>start)return reject()
  segments.set(start,{text,end})
  return bounded([...segments].sort(([a],[b])=>a-b).map(([,p])=>p.text).join(' ').replace(/ +([,.;:!?…])/gu,'$1'))
 }
 if(evidence.segments?.size){
  if(text===prior)return prior
  if(!isCaptionExtension(prior,text))return reject()
  evidence.segments.clear()
  evidence.captionPlain=true
  return bounded(text)
 }
 evidence.captionPlain=true
 return bounded(appendObservedCaption(prior,text))
}
