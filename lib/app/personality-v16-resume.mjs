// Resume only a server-admitted, owner-bound in-progress placement; never switch an explicit lesson.
export function v16ResumeSelection(snapshot,{lesson=null,preferredPlacementId=null}={}){
 if(!snapshot?.enrolled)return null
 const lessons=snapshot.battery?.modules?.flatMap(m=>m.lessons)||[]
 const progress=new Map((snapshot.progress||[]).map(p=>[p.placementId,p]))
 const scoped=lesson===null?lessons:lessons.filter(l=>l.number===lesson)
 for(const l of scoped){
  const candidates=l.tests.filter(t=>t.available===true&&t.preferredEditionId&&progress.get(t.placementId)?.currentRunId)
  const selected=candidates.find(t=>t.placementId===preferredPlacementId)||candidates[0]
  if(selected)return {lesson:l.number,placementId:selected.placementId}
 }
 return null
}
