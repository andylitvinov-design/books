import {commanderInstant,compareCommanderNewest} from './commander-plan-order.mjs'

// F2 planning only. Use an owner-scoped, trusted store projection, never a
// GitHub issue body or model suggestion. This does not claim work or authorize
// a provider, mutation, merge, release, or lease takeover.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const KEY=/^[A-Za-z0-9][A-Za-z0-9_.:/-]{0,119}$/
const STATES=new Set(['REGISTERED','PLANNED','READY','CLAIMED','EXECUTING','VERIFYING','RELEASE_ELIGIBLE','MERGED','LIVE_VERIFIED','DONE_NON_RELEASE','BLOCKED','PAUSED','CANCELLED','FAILED'])
const ACTIVE=new Set(['CLAIMED','EXECUTING','VERIFYING','RELEASE_ELIGIBLE','MERGED'])
const TERMINAL_SUCCESS=new Set(['LIVE_VERIFIED','DONE_NON_RELEASE'])
const STOPPED=new Set(['BLOCKED','PAUSED','CANCELLED','FAILED'])
// Array iteration includes holes as undefined; every() alone skips them.
const keys=(values,max,valid)=>Array.isArray(values)&&values.length<=max&&new Set(values).size===values.length&&[...values].every(valid)
const score=v=>Number.isSafeInteger(v)&&v>=0&&v<=100
const error=code=>{throw Error('COMMANDER_PLAN_'+code)}
const id=v=>typeof v==='string'&&UUID.test(v)
const resource=v=>typeof v==='string'&&KEY.test(v)
const dependency=edge=>edge&&typeof edge==='object'&&!Array.isArray(edge)&&id(edge.taskId)&&['verified','live'].includes(edge.requires)
export function planCommanderReadyTasks(tasks,{ownerId,verifiedEvidence,snapshotComplete,activeResourceKeys=[],limit=1}={}){
 if(snapshotComplete!==true||!id(ownerId)||typeof verifiedEvidence!=='function'||!Number.isSafeInteger(limit)||limit<1||limit>8||
    !keys(activeResourceKeys,512,resource)||!Array.isArray(tasks)||tasks.length>500)error('INVALID_SCOPE')
 // PostgreSQL UUIDs are case-insensitive; use the same canonical IDs as the read-only preview.
 ownerId=ownerId.toLowerCase()
 const byId=new Map()
 let edgeCount=0
 for(const row of tasks){
  if(!row||typeof row!=='object'||Array.isArray(row)||!id(row.id)||!id(row.ownerId)||row.ownerId.toLowerCase()!==ownerId||byId.has(row.id.toLowerCase())||
    !STATES.has(row.state)||!score(row.priority)||!score(row.impact)||commanderInstant(row.createdAt)===null||
    !Array.isArray(row.dependencies)||row.dependencies.length>128||![...row.dependencies].every(dependency)||
    new Set(row.dependencies.map(edge=>edge.taskId.toLowerCase())).size!==row.dependencies.length||!keys(row.resources,48,resource))error('INVALID_TASK')
  edgeCount+=row.dependencies.length
  if(edgeCount>2000)error('INVALID_SCOPE')
  const taskId=row.id.toLowerCase()
  byId.set(taskId,Object.freeze({id:taskId,ownerId,state:row.state,priority:row.priority,impact:row.impact,created:commanderInstant(row.createdAt),budgetAllowed:row.budgetAllowed===true,dependencies:Object.freeze(row.dependencies.map(edge=>Object.freeze({taskId:edge.taskId.toLowerCase(),requires:edge.requires}))),resources:Object.freeze([...row.resources])}))
 }
 // Validate the complete bounded graph before selecting anything.
 const color=new Map(),topological=[]
 const visit=task=>{
  if(color.get(task.id)===1)error('CYCLE')
  if(color.get(task.id)===2)return
  color.set(task.id,1)
  for(const dep of task.dependencies){
   const predecessor=byId.get(dep.taskId)
   if(!predecessor)error('MISSING_DEPENDENCY')
   visit(predecessor)
  }
  color.set(task.id,2);topological.push(task)
 }
 for(const task of byId.values())visit(task)
 const decisions=new Map(),occupied=new Set(activeResourceKeys)
 // Never infer that expired/unknown activity means a safe resource is free.
 // Reconciliation/atomic fencing belongs to the existing private store.
 for(const task of byId.values())if(ACTIVE.has(task.state))for(const r of task.resources)occupied.add(r)
 for(const task of topological){
  let status
  if(TERMINAL_SUCCESS.has(task.state)){
   let receipt=false
   try{
    const result=verifiedEvidence(Object.freeze({id:task.id,ownerId,state:task.state}))
    // This planner requires a synchronously resolved receipt. A mistaken
    // asynchronous validator must not silently authorize or leak a rejection.
    if(result&&typeof result.then==='function')void Promise.resolve(result).catch(()=>{})
    receipt=result===true
   }catch{}
   status=receipt?'VERIFIED_COMPLETE':'EVIDENCE_UNVERIFIED'
  }else if(STOPPED.has(task.state))status='STOPPED'
  else if(ACTIVE.has(task.state))status='ACTIVE'
  else if(task.dependencies.some(dep=>['STOPPED','DEPENDENCY_BLOCKED','EVIDENCE_UNVERIFIED'].includes(decisions.get(dep.taskId))||
    (dep.requires==='live'&&decisions.get(dep.taskId)==='VERIFIED_COMPLETE'&&byId.get(dep.taskId).state==='DONE_NON_RELEASE')))status='DEPENDENCY_BLOCKED'
  else if(task.dependencies.some(dep=>decisions.get(dep.taskId)!=='VERIFIED_COMPLETE'||(dep.requires==='live'&&byId.get(dep.taskId).state!=='LIVE_VERIFIED')))status='DEPENDENCY_WAIT'
  else if(task.state!=='READY')status='NOT_READY'
  else if(task.budgetAllowed!==true)status='BUDGET_UNVERIFIED'
  else status='ELIGIBLE'
  decisions.set(task.id,status)
 }
 const eligible=[...byId.values()].filter(t=>decisions.get(t.id)==='ELIGIBLE').sort((a,b)=>
  b.priority-a.priority||b.impact-a.impact||compareCommanderNewest(a.created,b.created)||(a.id<b.id?-1:a.id>b.id?1:0))
 const selected=[]
 for(const task of eligible){
  if(task.resources.some(r=>occupied.has(r))){decisions.set(task.id,'RESOURCE_BUSY');continue}
  if(selected.length>=limit){decisions.set(task.id,'QUEUED');continue}
  selected.push(task.id);decisions.set(task.id,'SELECTED')
  for(const r of task.resources)occupied.add(r)
 }
 return {schema:'HH_COMMANDER_READY_PLAN_V2',selected,decisions:[...decisions].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([taskId,status])=>({taskId,status}))}
}

