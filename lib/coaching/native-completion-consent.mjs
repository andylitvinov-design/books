import {isDeepRestSpec,deepRestQuestion} from './express-deep-rest.mjs'
// Runtime-only completion consent. Never infer it from feedback, a timer,
 // a model assertion, silence, or the start/practice permission.
const question={
 ru:'Готовы ли вы завершить практику?',
 en:'Are you ready to finish the practice?',
 es:'¿Está listo para terminar la práctica?'
}
const questions={
 ru:['готовы ли вы завершить практику','готовы ли вы завершить сессию','готовы ли вы завершить разговор'],
 en:['are you ready to finish the practice','are you ready to finish the session','are you ready to end the conversation'],
 es:['está listo para terminar la práctica','está lista para terminar la práctica','está listo para terminar la sesión','está lista para terminar la sesión']
}
const yes={
 ru:['да','да готов','да готова','готов','готова','да я готов','да я готова','давайте завершим','да завершаем','да конечно','да завершить','да завершим'],
 en:['yes','yes please','ready','i am ready','yes i am ready','yes ready','let us finish','let s finish','lets finish'],
 es:['sí','si','sí estoy listo','sí estoy lista','estoy listo','estoy lista','sí por favor']
}
const stop={
 ru:['завершить практику','завершите практику','давайте завершим практику','давайте закончим','остановите практику','хочу завершить практику','хочу закончить сессию','стоп'],
 en:['stop','stop the practice','please stop','end the practice','finish the session','i want to end the session','i want to stop'],
 es:['pare','detén la práctica','terminemos la práctica','quiero terminar la sesión']
}
const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[¿?.,!…:;«»“”"’']/gu,' ').replace(/\s+/gu,' ').trim()
export function nativeCompletionInstruction(locale,{deepRest=false}={}){
 const ask=deepRest?deepRestQuestion(locale):question[locale]??question.en
 return 'MANDATORY SESSION CLOSURE (overrides any earlier instruction to close automatically): After a practice, guide a gentle return to the room, invite feedback and respond to its actual meaning. Then ask exactly this separate question: '+ask+' Wait for the actual client reply. Only an unambiguous affirmative answer to this question (or a direct user request to stop) authorizes a warm thank-you and farewell. Feedback, silence, an elapsed timer, or an earlier permission are NOT completion consent. If no or uncertain, listen, allow space and continue within the authorized time or offer a pause. Never restart the scenario. Never prolong a practice against the client’s wish; urgent safety and manual stop take priority. No claim of saved results. During meditation speak slowly and softly, with spacious actual quiet pauses; do not compress a guided practice into a single rapid paragraph.'
}
export function createNativeCompletionGate(locale,{deepRest=false}={}){
 const allowed=deepRest?[norm(deepRestQuestion(locale))]:questions[locale]??questions.en
 const affirm=deepRest?[...(yes[locale]??yes.en),...(locale==='ru'?['готов завершить','готова завершить','давайте закончим']:locale==='en'?['yes finish','finish now']:[])]:yes[locale]??yes.en
 let asked=false,confirmed=false
 function observe(rows,{interrupted=false,turnComplete=false,coachAudio=true}={}){
  if(interrupted){asked=false;confirmed=false;return}
  for(const row of rows??[]){
   if(row?.role==='client'){
    if(asked){confirmed=row.rejected!==true&&(affirm.includes(norm(row.text))||(stop[locale]??stop.en).includes(norm(row.text)));asked=false}
    else confirmed=row.rejected!==true&&(stop[locale]??stop.en).includes(norm(row.text))
   }else if(row?.role==='coach'&&turnComplete&&coachAudio&&row.rejected!==true&&typeof row.text==='string'){
    const last=norm(row.text.split(/(?<=[.!…?])\s+/u).at(-1))
    if(allowed.includes(last)){asked=true;confirmed=false}
    else if(!confirmed)asked=false
   }
  }
 }
 return {observe,confirmed:()=>confirmed,reset:()=>{asked=false;confirmed=false}}
}

// The legacy reducer reaches complete when feedback is captured. Keep its
// existing, resumable feedback checkpoint until an actual finish is confirmed.
// Declined practice and skipped anchors retain their original terminal meaning.
export function nativeCompletionCheckpoint(spec,snapshot,cursor,confirmed=false){
 if(cursor!=='complete'||confirmed||spec?.compactExpress!==true)return cursor
 const field=spec.fields?.find(f=>f.id==='practice_permission')
 const row=snapshot?.rows?.find(r=>r.fieldId==='practice_permission')
 return row?.status==='candidate'&&field?.options?.[0]?.value===row.value?(isDeepRestSpec(spec)?'practice_followup':'practice_feedback'):cursor
}
