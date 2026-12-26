import { parseGithubSource } from './contracts.mjs';
import { planCommanderDependencies } from './dependency-plan.mjs';

// Internal preview only. The caller must already be inside the existing
// authenticated owner page's server-scoped transaction. No route or RPC here.
// One SQL statement observes tasks, evidence and edges at the same snapshot.
// Read the bounded owner-only task title for display in this same snapshot.
// Deliberately exclude descriptions, observed payloads, provider IDs and credentials.
const READ = `
WITH tasks AS MATERIALIZED (
  SELECT t.id,t.title,t.kind,t.state,t.priority,t.created_at,t.next_attempt_at,t.source_ref,
    EXISTS (
      SELECT 1 FROM app_private.cc_evidence e
      JOIN app_private.cc_runs r ON r.id=e.run_id AND r.task_id=t.id
      WHERE e.task_id=t.id AND e.verifier='github_api' AND r.state='succeeded'
        AND r.generation=t.generation AND r.id=t.current_run_id
        AND e.source_url=t.source_ref
        AND e.evidence_kind=CASE t.kind WHEN 'repo_pr_audit' THEN 'github_pr_readback'
          WHEN 'repo_issue_audit' THEN 'github_issue_readback' END
    ) AS verified_evidence
  FROM app_private.cc_tasks t ORDER BY t.id LIMIT 501
),
edges AS MATERIALIZED (
  SELECT task_id,blocked_by_task_id
  FROM app_private.cc_task_dependencies ORDER BY task_id,blocked_by_task_id LIMIT 2001
)
SELECT now() AS observed_at,
  (SELECT count(*)<=500 FROM tasks) AND (SELECT count(*)<=2000 FROM edges) AS complete,
  COALESCE((SELECT jsonb_agg(to_jsonb(tasks)) FROM tasks),'[]'::jsonb) AS tasks,
  COALESCE((SELECT jsonb_agg(to_jsonb(edges)) FROM edges),'[]'::jsonb) AS edges
`;
const iso = v=>v instanceof Date&&Number.isFinite(v.valueOf())?v.toISOString():v;
export async function readCommanderDependencyPreview(db) {
  const snapshot=(await db.query(READ)).rows[0];
  if(snapshot?.complete!==true||!Array.isArray(snapshot.tasks)||!Array.isArray(snapshot.edges))
    return {status:'unknown',reason:'INCOMPLETE_SNAPSHOT',executionAllowed:false,ready:[],blocked:[],taskLabels:[]};
  const tasks=snapshot.tasks.map(t=>{
    const ref=parseGithubSource(t.source_ref);
    return {id:t.id,state:t.state,priority:t.priority,created_at:iso(t.created_at),
      next_attempt_at:iso(t.next_attempt_at),resources:ref?['repo:books/'+ref.kind+'/'+ref.number]:[],
      // Preview has zero side effects or spend. This is not a worker cost or a reservation.
      costUnits:0,verifiedEvidence:t.verified_evidence===true,liveEvidence:false};
  });
  // The current schema has no edge proof-level column. Release verification
  // must not use a legacy read receipt as its release proof. Conservatively
  // keep those dependencies unresolved until a typed, scoped proof is added.
  const releaseIds=new Set(snapshot.tasks.filter(t=>t.kind==='release_verify').map(t=>t.id));
  const edges=snapshot.edges.map(e=>({
    task_id:e.task_id,blocked_by_task_id:e.blocked_by_task_id,
    requires:releaseIds.has(e.task_id)||releaseIds.has(e.blocked_by_task_id)?'live':'verified',
  }));
  const activeResources=[...new Set(tasks.filter(t=>t.state==='running').flatMap(t=>t.resources))];
  const result=planCommanderDependencies({snapshotComplete:true,observedAt:iso(snapshot.observed_at),
    activeResources,tasks,edges});
  const taskLabels=result.status==='planned'?snapshot.tasks.filter(t=>typeof t.title==='string'&&t.title.trim()).map(t=>({id:t.id.toLowerCase(),title:t.title.trim().slice(0,140)})):[];
  return {...result,executionAllowed:false,taskLabels};
}
