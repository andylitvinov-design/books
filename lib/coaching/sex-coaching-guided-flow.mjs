// Private-in-tab navigation for an authored guest lesson. Reuses the public
// coaching session runner; not an AI, clinical score, stored record or entitlement.
export const SEX_GUIDED_PREFIX='hh_sex_guided_'
export const sexGuidedMayVisit=(question,answers)=>Boolean(question&&(!question.requiresConsent||(answers!=null&&Object.hasOwn(answers,question.requiresConsent)&&answers[question.requiresConsent]==='choice:allow')))
export function sexGuidedChoiceAllowed(question,value){
 if(!question||typeof value!=='string')return false
 if(value==='')return question.required===false
 if(!value.startsWith('choice:'))return false
 const id=value.slice(7)
 return question.type==='scale_0_10'?/^(?:10|[0-9])$/.test(id):Boolean(question.choices?.some(c=>c.id===id))
}
export function sexGuidedRecord(questions,index,answers,value){
 const q=questions[index]
 if(!sexGuidedMayVisit(q,answers)||!sexGuidedChoiceAllowed(q,value))return null
 const next={...answers,[q.id]:value}
 // Revoking or changing the explicit practice decision invalidates any old
 // dependent answer. Revisiting a question does not silently grant permission.
 if(q.guidedKind==='consent'&&(value!=='choice:allow'||value!==answers?.[q.id]))
  for(const item of questions)if(item.requiresConsent===q.id)delete next[item.id]
 return next
}
export function sexGuidedNext(questions,index,answers,direction=1){
 if(direction!==1&&direction!==-1)return -1
 for(let i=index+direction;i>=0&&i<questions.length;i+=direction)
  if(sexGuidedMayVisit(questions[i],answers))return i
 return -1
}
export function sexGuidedPairedMeasures(questions,answers){
 const before=new Map(),after=new Map()
 for(const q of questions){
  if(!q.metric||!sexGuidedMayVisit(q,answers)||answers==null||!Object.hasOwn(answers,q.id)||!sexGuidedChoiceAllowed(q,answers[q.id])||!answers[q.id])continue
  const target=q.metric.phase==='before'?before:q.metric.phase==='after'?after:null
  if(target)target.set(q.metric.id,{label:q.metric.label,value:Number(answers[q.id].slice(7))})
 }
 return [...before].filter(([key])=>after.has(key)).map(([key,b])=>({id:key,label:b.label,before:b.value,after:after.get(key).value,delta:after.get(key).value-b.value}))
}
export function sexGuidedRequested(query){
 const value=query?.start
 return (Array.isArray(value)?value:[value]).some(v=>typeof v==='string'&&v.startsWith(SEX_GUIDED_PREFIX))
}
