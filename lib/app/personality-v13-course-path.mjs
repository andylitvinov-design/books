// Course completion is not a library score, a guessed count or a mockup state.
export function journeyCards(modules,progress,confirmed,canOpen,nativeAvailable=false,reflections=null,external=()=>null,canResume=()=>true){
 let number=0
 return modules.map((module,mi)=>({module:mi,lessons:module.lessons.map((lesson,index)=>{
  number++
  const states=lesson.tests.map(slot=>({slot,record:confirmed?progress.get(slot.slotId):null,available:confirmed&&canOpen(slot),external:confirmed?external(slot):null}))
  const measured=states.filter(s=>s.record?.measured?.length>0).length
  const core=lesson.basicTests?states.filter(s=>s.slot.tier==='A'):states
  const hasScore=s=>s.record?.measured?.length>0||s.record?.history?.length>0
  const done=Boolean(confirmed&&!lesson.provisional&&core.length&&core.every(s=>s.record?.measured?.length>0))
  const practiceDone=Boolean(confirmed&&core.length&&core.every(s=>hasScore(s)||s.external?.recorded===true))
  const externalRemaining=core.some(s=>s.external&&!s.external.recorded&&!hasScore(s))
  const native=confirmed&&nativeAvailable&&mi===0&&index===0
  const reflectionAvailable=confirmed&&reflections instanceof Map
  const reflectionDone=reflectionAvailable&&reflections.has(lesson.id)
  const actionableCount=states.filter(s=>s.available&&!s.record?.measured?.length).length
  const resumable=s=>s.available&&s.record?.started?.length>0&&canResume(s.slot,s.record)
  const coreActionable=core.some(s=>s.available&&(!hasScore(s)||resumable(s)))
  return {module:mi,index,number,measured,done,practiceDone,total:states.length,actionableCount,unavailable:states.filter(s=>!s.available&&!s.record?.measured?.length).length,started:confirmed&&states.some(resumable),
    hasProgress:Boolean(confirmed&&states.some(s=>hasScore(s)||s.record?.started?.length>0||s.external?.recorded===true)),
    available:confirmed&&(native||reflectionAvailable||states.some(s=>s.available||s.external)),
    reflectionAvailable,reflectionDone,reflectionActionable:reflectionAvailable&&!reflectionDone,
    actionable:confirmed&&!done&&(coreActionable||externalRemaining),
    native}
 })}))
}
export function journeyCurrent(cards){
 const all=cards.flatMap(c=>c.lessons)
 return all.find(l=>l.started&&l.available)||all.find(l=>l.actionable)||all.find(l=>l.reflectionActionable)||null
}

// A separate accessible-measurement count never turns a blocked or provisional lesson into completion.
export function journeyMeasurementSummary(cards){
 return cards.flatMap(c=>c.lessons).reduce((sum,l)=>({total:sum.total+l.total,measured:sum.measured+l.measured,remaining:sum.remaining+l.actionableCount,unavailable:sum.unavailable+l.unavailable}),{total:0,measured:0,remaining:0,unavailable:0})
}

// Labels describe the selected lesson's verified progress, never the global current lesson.
export function journeyLessonAction(lesson,confirmed){
 if(!confirmed||!lesson||(!lesson.available&&!lesson.hasProgress))return 'locked'
 if(lesson.started)return 'next'
 if(lesson.done)return 'openLesson'
 return lesson.hasProgress?'next':'startLesson'
}
