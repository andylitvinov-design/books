// Presentation only: these server-returned revisions describe the card,
// never approval for public live audio or an inference of an archive state.
export const STUDIO_LIST_FILTERS=Object.freeze(['all','draft','reviewed','published'])
export function coachStudioListState(row){
 const revision=Number.isSafeInteger(row?.revision)&&row.revision>0?row.revision:null
 const active=Number.isSafeInteger(row?.active_version)&&row.active_version>0?row.active_version:null
 const reviewed=revision!==null&&row.reviewed_revision===revision
 return {status:active?'published':reviewed?'reviewed':'draft',revision,active,reviewed,pending:active!==null&&revision!==null&&active!==revision}
}
export function coachStudioListRows(rows,filter='all'){
 const source=Array.isArray(rows)?rows:[]
 const selected=STUDIO_LIST_FILTERS.includes(filter)?filter:'all'
 const counts={all:source.length,draft:0,reviewed:0,published:0}
 const visible=[]
 for(const row of source){
  const state=coachStudioListState(row)
  counts[state.status]++
  if(selected==='all'||state.status===selected)visible.push({row,state})
 }
 return {counts,visible}
}
