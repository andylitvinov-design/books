/** Dashboard intent only; never change the established exercise routes. */
export function myPageTab(section=''){
 return ['', 'daybook','my-journal','my-page-entry','my-daybook-resources'].includes(section)?'daybook':'live'
}
export function daybookCourseChoices(rows,viewFor){
 return (Array.isArray(rows)?rows:[]).filter(c=>c?.state==='active'&&['goal','growth','clarity','reiki','business-coaching','business'].includes(c.kind)&&
 (c.kind!=='goal'||Boolean(c.progress?.next))).flatMap(c=>{
  const view=viewFor(c)
  if(!view?.title||typeof view.href!=='string'||!view.href.startsWith('/')||view.href.startsWith('//'))return []
  const href=c.kind==='growth'?view.href.replace('?view=courses&courseId=','?courseId='):view.href
  return [{key:c.key,kind:c.kind,title:view.title,detail:view.detail,href,exerciseHref:['goal','growth'].includes(c.kind)?href:null}]
 })
}
export function pendingDaybookActions(actions){
 return (Array.isArray(actions)?actions:[]).filter(a=>a?.id&&typeof a.description==='string'&&a.description.trim()&&!['completed','done','cancelled','canceled'].includes(a.status))
}
