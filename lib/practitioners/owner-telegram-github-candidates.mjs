// Pure selection over records loaded by a trusted owner-scoped intake reader.
// No public body, label or comment grants execution; no side effects here.
export const REPOSITORY='andylitvinov-design/books'
const oid=/^[A-Z0-9]{32}$/
const digest=/^[a-f0-9]{64}$/
const time=t=>typeof t==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(t)&&Number.isFinite(Date.parse(t))&&new Date(Date.parse(t)).toISOString()===t?Date.parse(t):null
export function newestVerifiedTelegramIssue(snapshot,{now:clock,maxAgeMs=300000}={}){
 const now=time(clock),observed=time(snapshot?.observedAt)
 if(now===null||observed===null||observed>now||now-observed>maxAgeMs||
    snapshot?.scope!=='owner_verified_telegram'||snapshot.complete!==true||!Array.isArray(snapshot.rows)||snapshot.rows.length>500)
  return {status:'unknown',item:null}
 const seen=new Set()
 for(const r of snapshot.rows){
  if(!r||!oid.test(r.receipt??'')||seen.has(r.receipt)||time(r.registeredAt)===null)return {status:'unknown',item:null}
  seen.add(r.receipt)
 }
 const byIssue=new Map()
 for(const r of snapshot.rows){
  if(r.issue===null||r.issue===undefined)continue
  if(!Number.isSafeInteger(r.issue)||r.issue<1||byIssue.has(r.issue))return {status:'unknown',item:null}
  byIssue.set(r.issue,r.receipt)
 }
 const candidates=snapshot.rows.filter(r=>{
  const canonical='https://github.com/'+REPOSITORY+'/issues/'+r.issue
  return r.channel==='telegram_owner_private'&&r.ownerApproval==='explicit'&&r.scope==='existing_repo_source_only'&&
   r.state==='ready'&&r.revoked===false&&r.conflict===false&&r.lease===null&&
   r.confirmedGithub?.status==='readback_verified'&&r.confirmedGithub.repository===REPOSITORY&&
   r.confirmedGithub.url===canonical&&r.confirmedGithub.state==='open'&&r.confirmedGithub.kind==='issue'&&
   Number.isSafeInteger(r.issue)&&r.issue>0&&digest.test(r.approvedPublicDigest??'')&&
   r.confirmedGithub.digest===r.approvedPublicDigest&&time(r.registeredAt)<=observed&&
   Number.isSafeInteger(r.generation)&&r.generation>=0
 }).sort((a,b)=>time(b.registeredAt)-time(a.registeredAt)||b.issue-a.issue)
 if(!candidates.length)return {status:'no_eligible',item:null}
 const r=candidates[0]
 return {status:'candidate',item:{receipt:r.receipt,issue:r.issue,generation:r.generation}}
}
