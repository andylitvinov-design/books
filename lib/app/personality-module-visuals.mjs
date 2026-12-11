// Visualizations of verified saved results only. No aggregate personality/health score.
export function moduleScoreRows(report, history=[], verify=()=>false, previous=()=>null){
 const rows=[]
 for(const lesson of report?.lessons||[]){
  const result=lesson.result
  if(lesson.status!=='finished'||!result||!verify(result)||!Array.isArray(result.dimensions))continue
  const candidate=previous(result,history)
  const prior=candidate&&verify(candidate)&&Date.parse(candidate.measurementAt)<Date.parse(result.measurementAt)?candidate:null
  for(const d of result.dimensions){
   if(!d||typeof d.key!=='string'||![d.value,d.min,d.max].every(Number.isFinite)||d.max<=d.min||d.value<d.min||d.value>d.max)continue
   const old=prior?.dimensions?.find(p=>p.key===d.key&&p.min===d.min&&p.max===d.max&&p.unit===d.unit&&p.direction===d.direction&&Number.isFinite(p.value)&&p.value>=d.min&&p.value<=d.max)
   rows.push({id:lesson.row.id+':'+d.key,key:d.key,label:typeof d.label==='string'?d.label:d.key,lesson:lesson.row.title,resultId:result.id,locale:lesson.state.locale,value:d.value,min:d.min,max:d.max,position:(d.value-d.min)/(d.max-d.min),previous:old?old.value:null,date:result.measurementAt,previousDate:old?prior.measurementAt:null})
  }
 }
 return rows
}
export function moduleJourneyProgress(reports){
 const total=reports.reduce((sum,r)=>sum+r.lessons.length,0)
 const done=reports.reduce((sum,r)=>sum+r.lessons.filter(x=>x.status==='finished').length,0)
 const current=reports.flatMap(r=>r.lessons).find(x=>x.status==='draft')||reports.flatMap(r=>r.lessons).find(x=>x.status==='not-started')
 return {total,done,current:current?.row.id||null,percent:total?Math.round(100*done/total):0}
}
export function moduleRadarPoints(rows,radius=74){
 const visible=rows.slice(0,6)
 if(visible.length<3)return []
 return visible.map((row,i)=>{
  const angle=-Math.PI/2+2*Math.PI*i/visible.length
  const xy=(r)=>({x:100+Math.cos(angle)*r,y:100+Math.sin(angle)*r})
  return {id:row.id,outer:xy(radius),point:xy(radius*row.position),label:xy(radius+15)}
 })
}
export function personalityReportSelection(value){
 return value==='all'?'all':/^[1-4]$/.test(value||'')?Number(value):null
}
