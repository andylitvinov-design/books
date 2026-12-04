// Logical practice budget, independent of the provider credential deadline.
const prefix='native-elapsed-v1-'
export const validNativeElapsed=(value,budget)=>Number.isSafeInteger(budget)&&budget>0&&budget<=1200&&Number.isSafeInteger(value)&&value>=0&&value<=budget
export function nativeElapsedTag(value,budget){
 if(!validNativeElapsed(value,budget))throw Error('NATIVE_ELAPSED_INVALID')
 return prefix+value
}
export function readNativeElapsedTag(tags,budget){
 if(!Array.isArray(tags))throw Error('NATIVE_ELAPSED_INVALID')
 const selected=tags.filter(tag=>typeof tag==='string'&&tag.startsWith(prefix))
 if(!selected.length)return null
 if(selected.length!==1)throw Error('NATIVE_ELAPSED_INVALID')
 const value=selected[0].slice(prefix.length)
 if(!/^(0|[1-9][0-9]{0,3})$/u.test(value)||!validNativeElapsed(Number(value),budget))throw Error('NATIVE_ELAPSED_INVALID')
 return Number(value)
}
export function createNativeAttemptClock(budget,initial=0){
 if(!validNativeElapsed(initial,budget))throw Error('NATIVE_ELAPSED_INVALID')
 let spentMs=initial*1000,activeAt=null
 const time=now=>{if(!Number.isFinite(now)||now<0)throw Error('NATIVE_CLOCK_INVALID');return now}
 const total=now=>Math.min(budget*1000,spentMs+(activeAt===null?0:Math.max(0,time(now)-activeAt)))
 const elapsed=now=>Math.floor(total(now)/1000)
 return {
  start(now){now=time(now);if(activeAt===null&&spentMs<budget*1000)activeAt=now},
  pause(now){spentMs=total(time(now));activeAt=null;return elapsed(now)},
  elapsed,
  remaining:now=>budget-elapsed(now),
  exhausted:now=>total(now)>=budget*1000,
 }
}
