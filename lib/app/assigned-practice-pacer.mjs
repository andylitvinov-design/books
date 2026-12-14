// Optional first-party timing only; never a voice clock, required duration or completion authority.
export const PRACTICE_TIMED_LIMIT=180
export const validPracticeTimedSeconds=value=>Number.isInteger(value)&&value>=0&&value<=PRACTICE_TIMED_LIMIT
export function createAssignedPracticePacer({savedSeconds,now=()=>performance.now()}={}){
 let milliseconds=validPracticeTimedSeconds(savedSeconds)?savedSeconds*1000:0
 let used=validPracticeTimedSeconds(savedSeconds),last=null
 function snapshot(){return {running:last!==null,seconds:Math.floor(milliseconds/1000),used,done:milliseconds>=PRACTICE_TIMED_LIMIT*1000}}
 function sample(){
  if(last===null)return snapshot()
  const at=now(),gap=at-last
  // Ignore suspended/background or non-monotonic intervals; undercount rather
  // than claim practice time while the person was away.
  if(Number.isFinite(gap)&&gap>=0&&gap<=3000)milliseconds=Math.min(PRACTICE_TIMED_LIMIT*1000,milliseconds+gap)
  last=Number.isFinite(at)?at:null
  if(milliseconds>=PRACTICE_TIMED_LIMIT*1000)last=null
  return snapshot()
 }
 return {snapshot,sample,start(){if(last===null&&milliseconds<PRACTICE_TIMED_LIMIT*1000){const at=now();if(Number.isFinite(at)){last=at;used=true}}return snapshot()},pause(){sample();last=null;return snapshot()}}
}
