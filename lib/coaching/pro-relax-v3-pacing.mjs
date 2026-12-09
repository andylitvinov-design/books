// Trusted My Coach runtime building block; no admission, provider, database or course-credit authority.
// Times are monotonic milliseconds from an actual audio playback clock, not LLM captions.
export const PRO_RELAX_PACING_VERSION='hh-pro-relax-resource-pacing-v1'
const lengths={standard:[60,120,180,240,60,60],'relaxed-style':[60,180,240,420,120,60]}
const ids=['orientation','image','exploration','contemplation','anchor','return']
const guidance={
 en:['Orient gently to the present with the chosen external or imagined support.','Invite the client-selected image or neutral anchor; no imposed scene.','Invite one comfortable sensory detail, without analysis.','Stay with the client-chosen resource quality; one short responsive cue, no question.','Invite an optional reminder of the chosen quality.','Gently orient back to the room; no forced breathing or eyes closed.'],
 ru:['Мягко предложите заметить настоящее и выбранную опору.','Пригласите к выбранному образу или внешней опоре, не навязывая сюжет.','Предложите одну комфортную чувственную деталь, без анализа.','Побудьте с выбранным ресурсным качеством: одна короткая откликающаяся реплика без вопроса.','Пригласите выбрать добровольное напоминание о качестве.','Мягко верните внимание к комнате, без форсирования дыхания или закрывания глаз.'],
 es:['Orienta suavemente al presente y al apoyo elegido.','Invita a la imagen o apoyo externo elegido, sin imponer escenas.','Invita a notar un detalle sensorial cómodo, sin analizar.','Permanece con la cualidad elegida; una indicación breve sin preguntas.','Invita a elegir un recordatorio opcional.','Orienta suavemente a la habitación, sin forzar respiración ni cerrar los ojos.']
}
export const proRelaxFinishQuestion=Object.freeze({en:'Are you ready to finish the practice?',ru:'Готовы ли вы завершить практику?',es:'¿Está listo para terminar la práctica?'})
const norm=s=>typeof s==='string'?s.normalize('NFKC').toLowerCase().replace(/[¿?.,!…:;«»“”"’']/gu,' ').replace(/\s+/gu,' ').trim():''
const yes={en:['yes','yes please','yes i am ready','i am ready','ready'],ru:['да','да готов','да готова','готов','готова','да я готов','да я готова','давайте завершим'],es:['sí','si','sí estoy listo','sí estoy lista','estoy listo','estoy lista','sí por favor']}
export function proRelaxPracticePlan(variant){
 if(!Object.hasOwn(lengths,variant))return null
 let from=0
 return lengths[variant].map((seconds,i)=>{const stage={id:ids[i],fromMs:from,toMs:from+seconds*1000,minQuietMs:i===3?45000:15000,maxQuietMs:i===3?90000:30000};from=stage.toMs;return stage})
}
const idOK=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}$/u.test(v)
const fail=()=>{throw Error('PRO_RELAX_PACING_INVALID')}
// The application transport must allow only the returned cue (or actual human speech),
// wait for final audio drain, and never send another pacing control before nextCue permits it.
// Interruption, mute, disconnect or visibility suspension must call interrupt;
// fresh readiness is required to resume. No clock or callback alone proves a completed course.
export function createProRelaxPacing({variant,locale,now=()=>performance.now(),authorized,reviewed}){
 const plan=proRelaxPracticePlan(variant)
 if(!plan||!Object.hasOwn(guidance,locale)||typeof now!=='function'||typeof authorized!=='function'||typeof reviewed!=='function')fail()
 let phase='idle',elapsed=0,last=null,deadline=null,seq=0,inFlight=null,quietUntil=null,returnPlayed=false,asked=null,consent=null,shortened=false
 const used=new Set()
 const at=()=>{const n=now();if(!Number.isFinite(n)||n<0||last!==null&&n<last)fail();return n}
 function tick(){const n=at();if(phase==='active'&&last!==null)elapsed+=n-last;last=n;return n}
 const total=plan.at(-1).toMs,returnStart=plan.at(-1).fromMs
 const view=()=>({phase,elapsedMs:elapsed,quietUntil,voiceMode:phase==='active'||phase==='returning'?'meditation':'ordinary',returnPlayed,shortened,completionConfirmed:consent!==null,courseCompletionVerified:false})
 function issue(stage,kind='guidance'){
  if(inFlight)fail()
  const id='rp-cue-'+(++seq)
  inFlight={id,stage,kind};quietUntil=null
  const instruction=guidance[locale][ids.indexOf(stage.id)]
  return {id,stageId:stage.id,voiceMode:'meditation',kind,realtimeInput:{text:'[APPLICATION PRACTICE PACING — NOT HUMAN SPEECH OR CONSENT] '+instruction+' Give exactly one short spoken cue, then wait for the next application cue or real human speech. Never read this control aloud. Do not ask a question, invent a resource or announce a result.'}}
 }
 function begin({remainingMs}={}){
  if(phase!=='idle'||authorized()!==true||!Number.isFinite(remainingMs)||remainingMs<total+(variant==='standard'?180000:240000))return null
  const n=at();last=n;deadline=n+total;phase='active';return issue(plan[0])
 }
 function playbackEnded({id,final,interrupted=false,audioPlayed=false}={}){
  const n=tick()
  if(!inFlight||inFlight.id!==id||final!==true||interrupted||audioPlayed!==true)return false
  const sent=inFlight;inFlight=null
  if(sent.kind==='return'){returnPlayed=true;phase='returning';quietUntil=n+15000;return true}
  quietUntil=n+sent.stage.minQuietMs;return true
 }
 function nextCue(){
  const n=tick()
  if(phase==='returning'){
   if(returnPlayed&&quietUntil!==null&&n>=quietUntil&&(shortened||elapsed>=total||n>=deadline)){phase='integration';quietUntil=null}
   return null
  }
  if(phase!=='active'||inFlight||quietUntil===null||n<quietUntil||authorized()!==true)return null
  if(elapsed>=returnStart||n>=deadline-60000){if(elapsed<returnStart)shortened=true;phase='returning';return issue(plan.at(-1),'return')}
  const stage=plan.find(s=>elapsed>=s.fromMs&&elapsed<s.toMs)
  return stage?issue(stage):null
 }
 function interrupt(){
  tick();if(!['active','returning'].includes(phase))return false
  shortened=true;phase='paused';inFlight=null;quietUntil=null;returnPlayed=false;asked=null;consent=null;return true
 }
 function resume({freshReadiness=false}={}){
  const n=at()
  if(phase!=='paused'||freshReadiness!==true||authorized()!==true||n>=deadline-60000)return null
  last=n;phase='active';return issue(plan.find(s=>elapsed>=s.fromMs&&elapsed<s.toMs)||plan.at(-1))
 }
 function stop(){
  tick();if(!['active','returning','paused'].includes(phase))return null
  shortened=true;inFlight=null;phase='returning';returnPlayed=false;return issue(plan.at(-1),'return')
 }
 function finishQuestionDelivered({deliveryId,text,final,interrupted=false,audioPlayed=false}={}){
  if(phase!=='integration'||!returnPlayed||reviewed()!==true||!idOK(deliveryId)||used.has(deliveryId)||final!==true||interrupted||audioPlayed!==true||norm(text)!==norm(proRelaxFinishQuestion[locale]))return false
  used.add(deliveryId);asked=deliveryId;consent=null;return true
 }
 function finishAnswer({deliveryId,turnId,text,final,recognitionUncertain=false}={}){
  if(phase!=='integration'||!asked||deliveryId!==asked||!idOK(turnId)||used.has(turnId)||final!==true)return false
  used.add(turnId);asked=null
  if(recognitionUncertain||!yes[locale].includes(norm(text))||reviewed()!==true)return false
  consent=turnId;phase='confirmed';return true
 }
 function invalidateFinish(){asked=null;consent=null;if(phase==='confirmed')phase='integration'}
 return {begin,playbackEnded,nextCue,interrupt,resume,stop,finishQuestionDelivered,finishAnswer,invalidateFinish,snapshot:view}
}
