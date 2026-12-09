// Normalize only orthographic variants of the existing explicit consent words.
// This never infers agreement, strips negation, or changes a saved value.
export function nativeConsentReplyText(text,locale){
 if(typeof text!=='string'||locale!=='en')return text
 return text.replace(/\bi[’']m\b/giu,'I am').replace(/\blet[’']s\b/giu,'lets')
}
// Keep immutable authored reducers and all canonical protocol values intact.
// The runtime adds spelling aliases only to their existing consent choices.
export function nativeConsentCaptionSpec(spec){
 if(!['ru','en'].includes(spec?.locale)||!Array.isArray(spec.fields))return spec
 if(spec.locale==='ru')return {...spec,fields:spec.fields.map(field=>!['start_permission','practice_permission'].includes(field.id)?field:{
  ...field,options:field.options.map((option,index)=>index!==0?option:{...option,answers:[...new Set([...option.answers,'да я согласен','да я согласна','да согласен','да согласна','да конечно давайте','да давайте начнем','да давайте начнём','да я хочу','да хочу попробовать','да я готов начать','да я готова начать','да готов начать','да готова начать'])]})
 })}
 return {...spec,fields:spec.fields.map(field=>!['start_permission','practice_permission'].includes(field.id)?field:{
  ...field,options:field.options.map(option=>({...option,answers:[...new Set(option.answers.flatMap(answer=>{
   const contracted=answer.replace(/\bi am\b/giu,"I'm").replace(/\blets\b/giu,"let's")
   return [answer,contracted,contracted.replace(/'/gu,'’')]
  }))]}))
 })}
}
