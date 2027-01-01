// Normalize only orthographic variants of the existing explicit consent words.
// This never infers agreement, strips negation, or changes a saved value.
export function nativeConsentReplyText(text,locale){
 if(typeof text!=='string'||locale!=='en')return text
 return text.replace(/\bi[’']m\b/giu,'I am').replace(/\blet[’']s\b/giu,'lets')
}
// Keep immutable authored reducers and all canonical protocol values intact.
// The runtime adds spelling aliases only to their existing consent choices.
const openingAliases={ru:['окей','ну окей','ок','ну ок','хорошо','ну хорошо','да окей','да хорошо','давайте начнем','давайте начнём','ну давайте','ну давай','ну давай здесь','давай здесь','давай начнем','давай начнём'],en:['okay','ok','well okay','well ok','all right','alright','okay lets start',"okay let's start",'okay let’s start']}
// Direct requests to proceed are explicit only in the separate practice-permission field.
export const nativePracticePermissionAliases=Object.freeze({
 ru:Object.freeze(['давай','ну давай','ну давайте','ну давай здесь','давай здесь','давай попробуем','давайте попробуем','ну давай попробуем','давай начнем','давай начнём']),
 en:Object.freeze(["let's try","let’s try",'lets try',"let's do it","let’s do it",'lets do it'])
})
const additionalOpening=(spec,field,index)=>spec.mode==='relax-preferences'&&index===0?
 field.id==='start_permission'&&spec.compactExpress===true?openingAliases[spec.locale]:
 field.id==='practice_permission'?nativePracticePermissionAliases[spec.locale]:[]:[]
export function nativeConsentCaptionSpec(spec){
 if(!['ru','en'].includes(spec?.locale)||!Array.isArray(spec.fields))return spec
 if(spec.locale==='ru')return {...spec,fields:spec.fields.map(field=>!['start_permission','practice_permission'].includes(field.id)?field:{
  ...field,options:field.options.map((option,index)=>index!==0?option:{...option,answers:[...new Set([...option.answers,'да я согласен','да я согласна','да согласен','да согласна','да конечно давайте','да давайте начнем','да давайте начнём','да я хочу','да хочу попробовать','да я готов начать','да я готова начать','да готов начать','да готова начать',...additionalOpening(spec,field,index)])]})
 })}
 return {...spec,fields:spec.fields.map(field=>!['start_permission','practice_permission'].includes(field.id)?field:{
  ...field,options:field.options.map((option,index)=>({...option,answers:[...new Set([...option.answers.flatMap(answer=>{
   const contracted=answer.replace(/\bi am\b/giu,"I'm").replace(/\blets\b/giu,"let's")
   return [answer,contracted,contracted.replace(/'/gu,'’')]
  }),...additionalOpening(spec,field,index)])]}))
 })}
}
