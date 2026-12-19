import { CC_TASK_STATES, ccUuid } from './contracts.mjs';

const limits = Object.freeze({tasks: 500, edges: 2000, locks: 500});
const allowedRequirement = new Set(['verified', 'live']);
const eligible = new Set(['ready', 'retry_wait']);
const terminalFailure = new Set(['canceled', 'dead_letter']);
const resultStates = new Set(['completed_verified', 'completed_live']);
const resourceKey = /^[a-z0-9][a-z0-9:/_.-]{0,127}$/;
const invalid = reason => ({status:'invalid', reason, ready:[], blocked:[]});
const lexical = (a,b) => a<b?-1:a>b?1:0;
const taskId = v => ccUuid(v) ? v.toLowerCase() : null;
// Accept explicit ISO instants (including PostgreSQL offsets and fractions).
// Date.parse alone normalizes impossible calendar dates and uses host local
// time when the offset is missing; neither is safe for retry eligibility.
const isoInstant = /^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.(\d{1,6}))?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;
const time = v => {
  const match=typeof v==='string'&&isoInstant.exec(v);
  if(!match||match[0]!==v)return null;
  const calendarDay=Date.parse(match[1]+'T00:00:00Z');
  if(!Number.isFinite(calendarDay)||new Date(calendarDay).toISOString().slice(0,10)!==match[1])return null;
  const millis=Date.parse(v);
  return Number.isFinite(millis)?BigInt(millis)*1000n+BigInt((match[2]??'').padEnd(6,'0').slice(3)):null;
};

// Read-only plan from a complete, owner-scoped Commander snapshot. Proof,
// leases and budget must be supplied by the trusted read adapter, never issue
// text. Nothing here claims work, changes state, or calls an external service.
export function planCommanderDependencies(input) {
  if (input?.snapshotComplete !== true || !Array.isArray(input.tasks) ||
      !Array.isArray(input.edges) || !Array.isArray(input.activeResources) ||
      input.tasks.length>limits.tasks || input.edges.length>limits.edges ||
      input.activeResources.length>limits.locks) return invalid('INCOMPLETE_SNAPSHOT');
  const now=time(input.observedAt);
  if (now===null) return invalid('INVALID_OBSERVATION_TIME');
  const held=new Set(input.activeResources);
  if ([...held].some(v=>typeof v!=='string'||!resourceKey.test(v)))return invalid('INVALID_RESOURCE');
  const nodes=new Map();
  for(const row of input.tasks){
    const id=taskId(row?.id), created=time(row?.created_at);
    const next=row?.next_attempt_at==null?null:time(row.next_attempt_at);
    if(!id||nodes.has(id)||!CC_TASK_STATES.includes(row.state)||
       !Number.isInteger(row.priority)||row.priority<0||row.priority>100||
       created===null||(row.next_attempt_at!=null&&next===null)||
       !Array.isArray(row.resources)||row.resources.length>20||
       row.resources.some(v=>typeof v!=='string'||!resourceKey.test(v))||
       !Number.isInteger(row.costUnits)||row.costUnits<0)return invalid('INVALID_TASK');
    nodes.set(id,{id,row,created,next,parents:[],children:[]});
  }
  const seen=new Set();
  for(const edge of input.edges){
    const id=taskId(edge?.task_id), parent=taskId(edge?.blocked_by_task_id);
    if(!nodes.has(id)||!nodes.has(parent))return invalid('MISSING_DEPENDENCY');
    const proof=edge.requires??'verified', key=id+':'+parent;
    if(id===parent)return invalid('DEPENDENCY_CYCLE');
    if(seen.has(key)||!allowedRequirement.has(proof))return invalid('INVALID_EDGE');
    seen.add(key);nodes.get(parent).children.push(id);nodes.get(id).parents.push({parent,proof});
  }
  // A full topological pass first: a cycle invalidates the snapshot even if
  // disconnected from its otherwise ready nodes.
  const degrees=new Map([...nodes.values()].map(v=>[v.id,v.parents.length]));
  const order=[...nodes.values()].filter(v=>v.parents.length===0).map(v=>v.id).sort(lexical);
  for(let i=0;i<order.length;i++){
    for(const child of nodes.get(order[i]).children){
      const count=degrees.get(child)-1; degrees.set(child,count);
      if(count===0)order.push(child);
    }
  }
  if(order.length!==nodes.size)return invalid('DEPENDENCY_CYCLE');
  const outFailures=new Set(), ready=[],blocked=[];
  for(const id of order){
    const task=nodes.get(id), row=task.row;
    const failedParents=task.parents.filter(({parent})=>outFailures.has(parent)).map(x=>x.parent).sort(lexical);
    if(failedParents.length||terminalFailure.has(row.state))outFailures.add(id);
    // Existing completed records are never overwritten or downgraded.
    if(terminalFailure.has(row.state)||resultStates.has(row.state))continue;
    const waiting=task.parents.filter(({parent,proof})=>{
      const upstream=nodes.get(parent).row;
      return !resultStates.has(upstream.state) ||
        (proof==='live' ? upstream.state!=='completed_live'||upstream.liveEvidence!==true
          : upstream.verifiedEvidence!==true&&!(upstream.state==='completed_live'&&upstream.liveEvidence===true));
    }).map(x=>x.parent).sort(lexical);
    let reason;
    if(failedParents.length)reason='FAILED_DEPENDENCY';
    else if(waiting.length)reason='WAITING_DEPENDENCY_EVIDENCE';
    else if(!eligible.has(row.state))reason='STATE_NOT_READY';
    else if(task.next!==null&&task.next>now)reason='RETRY_NOT_DUE';
    else if(row.resources.some(resource=>held.has(resource)))reason='RESOURCE_HELD';
    else if(row.costUnits>0&&(!Number.isInteger(input.remainingUnits)||input.remainingUnits<row.costUnits))
      reason='BUDGET_NOT_AVAILABLE';
    if(reason){
      const dependencies=failedParents.length?failedParents:waiting;
      const wanted=new Set(dependencies);
      const dependencyRequirements=Object.fromEntries(task.parents
        .filter(({parent})=>wanted.has(parent)).map(({parent,proof})=>[parent,proof]));
      blocked.push({id,reason,dependencies,dependencyRequirements});
    }
    else ready.push(task);
  }
  function impact(task){
    const visited=new Set(), queue=[...task.children];
    for(let i=0;i<queue.length;i++){
      const id=queue[i];if(visited.has(id))continue;
      const node=nodes.get(id);
      // Completed or failed intermediates cannot be unblocked by the
      // candidate. A separate unresolved path may still reach a descendant.
      if(resultStates.has(node.row.state)||outFailures.has(id))continue;
      visited.add(id);queue.push(...node.children);
    }
    return visited.size;
  }
  const ranked=ready.map(task=>({task,impact:impact(task)}));
  ranked.sort((a,b)=>b.task.row.priority-a.task.row.priority||b.impact-a.impact||
    lexical(a.task.created,b.task.created)||a.task.row.costUnits-b.task.row.costUnits||lexical(a.task.id,b.task.id));
  return {status:'planned',ready:ranked.map(({task,impact})=>({id:task.id,impact})),
    blocked:blocked.sort((a,b)=>lexical(a.id,b.id))};
}
