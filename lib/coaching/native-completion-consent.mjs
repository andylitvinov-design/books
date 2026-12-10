import {isDeepRestSpec,deepRestQuestion} from './express-deep-rest.mjs'
// Runtime-only completion consent. Never infer it from feedback, a timer,
 // a model assertion, silence, or the start/practice permission.
const question={
 ru:'Готовы ли вы завершить практику?',
 en:'Are you ready to finish the practice?',
 es:'¿Está listo para terminar la práctica?'
}
const coachingQuestion={ru:'Готовы ли вы завершить сессию?',en:'Are you ready to finish the session?',es:'¿Está listo para terminar la sesión?'}
const questions={
 ru:['готовы ли вы завершить практику','готовы ли вы завершить сессию','готовы ли вы завершить разговор','готовы завершить практику','готовы завершить сессию','готовы завершить разговор','вы готовы завершить сессию','готовы ли вы закончить сессию','готовы ли вы завершить нашу сессию','готовы завершить нашу сессию','готовы ли вы завершить сессию сейчас'],
 en:['are you ready to finish the practice','are you ready to finish the session','are you ready to end the conversation','are you ready to end the session','are you ready to conclude our session','are you ready to finish our session','are you ready to finish the session now'],
 es:['está listo para terminar la práctica','está lista para terminar la práctica','está listo para terminar la sesión','está lista para terminar la sesión','estás listo para terminar la sesión','estás lista para terminar la sesión','está listo para finalizar la sesión','está lista para finalizar la sesión']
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
// Accept repeated ASR acknowledgements only when every token is affirmative.
// An affirmative prefix followed by a reservation is not consent.
const repeatedYes={
 ru:/^(?:(?:да ){1,3}(?:да|(?:я )?готова?)|(?:да )?(?:я )?готова?(?: (?:так )?(?:я )?готова?){1,3})$/u,
 en:/^(?:yes ){1,3}(?:yes|ready|i am ready)$/u,
 es:/^(?:(?:sí|si) ){1,3}(?:sí|si|estoy list[oa])$/u
}
// Urgent stop is authoritative; ordinary coaching wrap-up gets one question.
const immediateStop={
 ru:['стоп','остановите практику','остановите сессию','прекратите разговор'],
 en:['stop','please stop','stop the practice','stop the session','i want to stop'],
 es:['pare','detén la práctica','detén la sesión','quiero parar']
}
export function nativeCompletionInstruction(locale,{deepRest=false,coaching=false}={}){
 const ask=deepRest?deepRestQuestion(locale):coaching?(coachingQuestion[locale]??coachingQuestion.en):(question[locale]??question.en)
 const preparation=coaching?'When the client proposes wrapping up, acknowledge them warmly and ask the separate readiness question once. At a normal authored ending, complete applicable closing questions and offer the post-session measure before asking it. ':'After a practice, guide a gentle return to the room, invite feedback and respond to its actual meaning. '
 return 'MANDATORY SESSION CLOSURE (overrides any earlier instruction to close automatically): '+preparation+'Then ask exactly this separate question: '+ask+' Wait for the actual client reply. Only an unambiguous affirmative answer to this question (including a natural repeated yes or ready) or a direct user request to stop authorizes a warm thank-you and farewell. Once the client confirms, do not ask for confirmation again, even if the same answer repeats, the clock has time left, or informational protocol fields are unresolved. Give one short thank-you and standalone farewell in the selected language, then stop speaking. Never reopen, ask another question or request protocol review as part of the farewell. Feedback, silence, an elapsed timer, or an earlier permission are NOT completion consent. If no or uncertain, listen, allow space and continue within the authorized time or offer a pause. Never restart the scenario. Never prolong a practice against the client’s wish; urgent safety and manual stop take priority. No claim of saved results. During meditation speak slowly and softly, with spacious actual quiet pauses; do not compress a guided practice into a single rapid paragraph.'
}
export function createNativeCompletionGate(locale,{deepRest=false,coaching=false}={}){
 const allowed=deepRest?[norm(deepRestQuestion(locale))]:questions[locale]??questions.en
 const affirm=deepRest?[...(yes[locale]??yes.en),...(locale==='ru'?['готов завершить','готова завершить','давайте закончим']:locale==='en'?['yes finish','finish now']:[])]:yes[locale]??yes.en
 const stopWords=stop[locale]??stop.en
 const immediate=coaching?(immediateStop[locale]??immediateStop.en):[...stopWords,...(immediateStop[locale]??immediateStop.en)]
 const explicitYes=value=>affirm.includes(value)||repeatedYes[locale]?.test(value)===true
 let asked=false,confirmed=false
 function observe(rows,{interrupted=false,turnComplete=false,coachAudio=true}={}){
  if(interrupted){asked=false;confirmed=false;return}
  for(const row of rows??[]){
   if(row?.role==='client'){
    const value=norm(row.text)
    confirmed=row.rejected!==true&&(immediate.includes(value)||asked&&(explicitYes(value)||stopWords.includes(value)))
    asked=false
   }else if(row?.role==='coach'&&turnComplete&&coachAudio&&row.rejected!==true&&typeof row.text==='string'){
    // A redundant model question in the confirming turn cannot revoke consent.
    if(confirmed)continue
    const last=norm(row.text.trim().split(/(?<=[.!…?])\s+/u).at(-1))
    asked=allowed.includes(last)
   }
  }
 }
 return {observe,confirmed:()=>confirmed,awaitingConfirmation:()=>asked&&!confirmed,reset:()=>{asked=false;confirmed=false}}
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
