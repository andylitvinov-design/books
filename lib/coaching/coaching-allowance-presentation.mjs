export const COACHING_FREE_DAILY_SECONDS=2700

const copy={
 en:{locale:'en-CA',label:'Gemini Live Free today',reset:'Resets',minute:'One minute or less remains',five:'Five minutes or less remain',empty:'Gemini Live Free allowance used today',busy:'Gemini Live Free is using this allowance'},
 ru:{locale:'ru-RU',label:'Gemini Live Free сегодня',reset:'Сброс лимита',minute:'Осталась минута или меньше',five:'Осталось пять минут или меньше',empty:'Лимит Gemini Live Free на сегодня исчерпан',busy:'Gemini Live Free использует этот лимит'},
 es:{locale:'es-ES',label:'Gemini Live Free hoy',reset:'Se renueva',minute:'Queda un minuto o menos',five:'Quedan cinco minutos o menos',empty:'Cupo diario de Gemini Live Free agotado',busy:'Gemini Live Free está utilizando este cupo'},
}

export function coachingAllowanceNoticeText(level,locale){
 const words=Object.hasOwn(copy,locale)?copy[locale]:copy.en
 return {low:words.five,critical:words.minute,empty:words.empty}[level]??''
}

export function coachingAllowancePresentation(snapshot,accountId,locale){
 if(!accountId||snapshot?.accountId!==accountId||snapshot.available!==true)return null
 if(snapshot.unlimited===true&&snapshot.remainingSeconds===null){
  const lang=Object.hasOwn(copy,locale)?locale:'en'
  return {label:copy[lang].label,remaining:{en:'Unlimited · administrator',ru:'Безлимит · администратор',es:'Ilimitado · administrador'}[lang],level:'unlimited',unlimited:true}
 }
 const {remainingSeconds,busy,resetAt,timezone}=snapshot
 if(!Number.isInteger(remainingSeconds)||remainingSeconds<0||remainingSeconds>COACHING_FREE_DAILY_SECONDS||
   typeof busy!=='boolean'||typeof resetAt!=='string'||typeof timezone!=='string'||!timezone)return null
 const resetMs=Date.parse(resetAt)
 if(!Number.isFinite(resetMs))return null
 const words=Object.hasOwn(copy,locale)?copy[locale]:copy.en
 let resetLabel
 try{
  resetLabel=new Intl.DateTimeFormat(words.locale,{timeZone:timezone,month:'short',day:'numeric',
    hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'short'}).format(resetMs)
 }catch{return null}
 const level=busy?'busy':remainingSeconds===0?'empty':remainingSeconds<=60?'critical':remainingSeconds<=300?'low':'normal'
 const notice={busy:words.busy,empty:words.empty,critical:words.minute,low:words.five}[level]
 const remaining=Math.floor(remainingSeconds/60)+':'+String(remainingSeconds%60).padStart(2,'0')
 return {label:words.label,reset:words.reset,remaining,resetAt,resetLabel,level,notice}
}
