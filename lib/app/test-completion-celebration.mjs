// Count unique lesson slots, not attempts or individual questionnaire answers.
export function celebrationLessonProgress(slots,progress,completedSlot){
 const ids=new Set(slots.map(slot=>slot.slotId))
 const done=[...ids].filter(id=>id===completedSlot||Boolean(progress.get(id)?.measured?.length)).length
 return {done,total:ids.size}
}
export function celebrationElapsed(startedAt,finishedAt){
 if(!startedAt||!Number.isFinite(finishedAt))return null
 const start=Date.parse(startedAt)
 if(!Number.isFinite(start)||start>finishedAt)return null
 const seconds=Math.floor((finishedAt-start)/1000)
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}

// Progress is revision/placement scoped and already includes the just-answered test.
// Unknown or inconsistent progress is deliberately not shown as zero.
export function remainingLessonTests(progress){
 const {done,total}=progress||{}
 if(!Number.isSafeInteger(done)||!Number.isSafeInteger(total)||total<1||done<0||done>total)return null
 return total-done
}
