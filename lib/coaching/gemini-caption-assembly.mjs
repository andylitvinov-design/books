// Local caption assembly only: no provider, storage, private-context or
// semantic inference. A contradictory timing range is never protocol evidence.
export const MAX_OBSERVED_CAPTION_CHARS=8000
export function appendObservedCaption(old,chunk){
 const prior=typeof old==='string'?old:''
 if(typeof chunk!=='string'||!chunk.trim())return prior
 const v=chunk.trim()
 if(v===prior||prior.endsWith(' '+v))return prior
 if(prior&&v.startsWith(prior))return v
 return (prior+(prior&&!/^[,.!?…;:]/u.test(v)?' ':'')+v).trim()
}
export function assembleObservedInputCaption(evidence,existing,frame){
 const prior=typeof existing==='string'?existing:''
 if(!evidence||evidence.captionRejected===true||typeof frame?.input!=='string'||!frame.input.trim())return prior
 const text=frame.input.trim(),start=frame.inputStart,end=frame.inputEnd
 const reject=()=>{evidence.captionRejected=true;return prior}
 if(text.length>MAX_OBSERVED_CAPTION_CHARS)return reject()
 const bounded=value=>value.length<=MAX_OBSERVED_CAPTION_CHARS?value:reject()
 const timed=Number.isFinite(start)&&Number.isFinite(end)
 if(timed){
  if(start<0||end<=start)return reject()
  if(evidence.captionPlain&&prior){
   if(text!==prior&&!text.startsWith(prior+' ')&&!text.startsWith(prior+','))return reject()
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
  if(!text.startsWith(prior+' ')&&!text.startsWith(prior+','))return reject()
  evidence.segments.clear()
  evidence.captionPlain=true
  return bounded(text)
 }
 evidence.captionPlain=true
 return bounded(appendObservedCaption(prior,text))
}
