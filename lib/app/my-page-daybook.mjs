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
 return (Array.isArray(actions)?actions:[]).filter(a=>a?.id&&typeof a.description==='string'&&a.description.trim()&&['accepted','active'].includes(a.status)&&typeof a.clientConfirmedAt==='string'&&Number.isFinite(Date.parse(a.clientConfirmedAt)))
}

/** Only IDs already read from the authenticated plan are used in navigation. */
export function daybookActionHref(root,action){
 const id=action?.goalId
 return root+'/my-coaching-plan'+(typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)?'?goal='+encodeURIComponent(id):'')
}
