// Course completion is not a library score, a guessed count or a mockup state.
export function journeyCards(modules,progress,confirmed,canOpen,nativeAvailable=false){
 let number=0
 return modules.map((module,mi)=>({module:mi,lessons:module.lessons.map((lesson,index)=>{
  number++
  const states=lesson.tests.map(slot=>({slot,record:confirmed?progress.get(slot.slotId):null,available:confirmed&&canOpen(slot)}))
  const measured=states.filter(s=>s.record?.measured?.length>0).length
  const done=Boolean(confirmed&&!lesson.provisional&&states.length&&measured===states.length)
  const native=confirmed&&nativeAvailable&&mi===0&&index===0
  return {module:mi,index,number,measured,done,unavailable:states.filter(s=>!s.available&&!s.record?.measured?.length).length,started:confirmed&&states.some(s=>s.available&&s.record?.started?.length>0),
    available:confirmed&&(native||states.some(s=>s.available)),
    actionable:confirmed&&!done&&states.some(s=>s.available&&!s.record?.measured?.length),
    native}
 })}))
}
export function journeyCurrent(cards){
 const all=cards.flatMap(c=>c.lessons)
 return all.find(l=>!l.done&&l.started&&l.available)||all.find(l=>l.actionable)||all.find(l=>!l.done&&l.native)||null
}
