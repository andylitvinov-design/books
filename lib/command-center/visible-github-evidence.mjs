// Client-safe projection for the private Commander panel. Both its summary
// and task detail must omit rows whose public source cannot be established.
const source = /^https:\/\/github\.com\/andylitvinov-design\/books\/(pull|issues)\/([1-9]\d{0,7})$/;
export function visibleGithubEvidence(rows){
  if(!Array.isArray(rows))return [];
  return rows.slice(0,30).flatMap(row=>{
    const match=typeof row?.source_url==='string'?source.exec(row.source_url):null;
    if(!match||match[0]!==row.source_url||row.verifier!=='github_api'||
       row.evidence_kind!==(match[1]==='pull'?'github_pr_readback':'github_issue_readback')||
       row.observed?.number!==Number(match[2]))return [];
    return [{task_id:row.task_id,run_id:row.run_id,created_at:row.created_at,
      evidence_kind:row.evidence_kind,source_url:row.source_url,
      observed:{merged:match[1]==='pull'&&row.observed.merged===true,
        ...((match[1]==='pull'&&['open','closed'].includes(row.observed.state))?{state:row.observed.state}:{})}}];
  });
}

// Match the task's current canonical PR, not simply its newest evidence row.
export function visibleGithubPrStatus(task,rows,manualProof=null){
  const url=task?.source_ref;
  const match=typeof url==='string'?source.exec(url):null;
  if(!match||match[0]!==url||match[1]!=='pull')return {state:'unlinked',proof:null};
  if(manualProof?.prUrl===url&&manualProof.prNumber===Number(match[2])&&
      ['open','closed','merged'].includes(manualProof.prState))
    return {state:manualProof.prState,proof:manualProof};
  const current=Array.isArray(rows)?rows.find(row=>row?.task_id===task.id&&
    row.source_url===url&&row.evidence_kind==='github_pr_readback'):null;
  const observation=current?.observed;
  if(observation?.state==='closed')return {state:observation.merged===true?'merged':'closed',proof:null};
  if(observation?.state==='open'&&observation.merged===false)return {state:'open',proof:null};
  return {state:'unknown',proof:null};
}
