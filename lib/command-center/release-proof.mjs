/**
 * Explicit owner-initiated delivery inspection for a single trusted public PR.
 * Never marks a task completed_live: serving code != accepted user journey.
 */
import {parseGithubSource} from './contracts.mjs';
import {summarizePrFiles,recommendDeliveryNext} from './pr-artifacts.mjs';
const REPO='andylitvinov-design/books';
const SHA=/^[a-f0-9]{40}$/i;
const safeSha=value=>typeof value==='string'&&SHA.test(value)?value.toLowerCase():null;
const githubInstant=value=>{
  if(typeof value!=='string'||value.length!==20||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(value))return null;
  const instant=Date.parse(value);
  return Number.isFinite(instant)&&new Date(instant).toISOString()===value.slice(0,-1)+'.000Z'?value:null;
};
const expectedChecks=['core-lint-types-build','hh-specialist','hh-merge-check'];
const nativeJob=/^https:\/\/github\.com\/andylitvinov-design\/books\/actions\/runs\/[1-9]\d*\/job\/([1-9]\d*)$/;
function isRepositoryAction(check){
  const match=nativeJob.exec(check?.details_url??'');
  return check?.app?.slug==='github-actions'&&Number.isSafeInteger(check.id)&&Number(match?.[1])===check.id;
}
function unknown(reason){const proof={state:'unconfirmed',reason,prState:'unknown',
  ci:'unknown',ciFailureKind:null,codeOnProduction:false,deploymentEvidence:'none',servingSha:null,mergedSha:null,headSha:null,
  functionalAccepted:false,observedAt:new Date().toISOString(),
  fileSummary:summarizePrFiles(null,null)};
  return {status:'observed',proof:{...proof,nextAction:recommendDeliveryNext(proof)}}; }
async function githubJson(path,{fetcher=fetch}={}){
  if(typeof path!=='string'||!/^\/(pulls\/[1-9]\d{0,7}|commits\/[a-f0-9]{40}\/check-runs\?per_page=100|compare\/[a-f0-9]{40}\.\.\.[a-f0-9]{40})$/i.test(path))
    throw Error('UNTRUSTED_GITHUB_PATH');
  const response=await fetcher('https://api.github.com/repos/'+REPO+'/'+path.slice(1),{
    method:'GET',cache:'no-store',redirect:'error',
    headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},
    signal:AbortSignal.timeout(6500)
  });
  if(!response?.ok)return null;
  if(Number(response.headers?.get?.('content-length')||0)>390000)return null;
  const raw=typeof response.text==='function'?await response.text():JSON.stringify(await response.json());
  if(typeof raw!=='string'||Buffer.byteLength(raw,'utf8')>390000)return null;
  const data=JSON.parse(raw);
  return data&&typeof data==='object'&&!Array.isArray(data)?data:null;
}
async function githubPublicFiles(number,{fetcher=fetch}={}){
  if(!Number.isSafeInteger(number)||number<1||number>99999999)return null;
  // One bounded page; the published changed_files count marks incomplete inventories.
  const response=await fetcher('https://api.github.com/repos/'+REPO+'/pulls/'+number+'/files?per_page=100',{
    method:'GET',cache:'no-store',redirect:'error',
    headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},
    signal:AbortSignal.timeout(6500)
  });
  if(!response?.ok||Number(response.headers?.get?.('content-length')||0)>290000)return null;
  const raw=typeof response.text==='function'?await response.text():JSON.stringify(await response.json());
  if(typeof raw!=='string'||Buffer.byteLength(raw,'utf8')>290000)return null;
  const files=JSON.parse(raw);
  return Array.isArray(files)?files:null;
}
export function trustedCheckStatus(checks,headSha){
  return inspectTrustedChecks(checks,headSha).status;
}
export function inspectTrustedChecks(checks,headSha){
  const result=(status,failureKind=null)=>({status,failureKind});
  if(!safeSha(headSha)||!checks||!Number.isSafeInteger(checks.total_count)||
    checks.total_count>100||checks.total_count<0||!Array.isArray(checks.check_runs)||
    checks.check_runs.length!==checks.total_count)return result('unknown');
  const byName=new Map(expectedChecks.map(name=>[name,[]]));
  for(const check of checks.check_runs){
    if(!byName.has(check?.name)||safeSha(check.head_sha)!==safeSha(headSha)||!isRepositoryAction(check))continue;
    byName.get(check.name).push(check);
  }
  const groups=[...byName.values()];
  // A queued attempt must not inherit a completed attempt's green status.
  if(groups.some(rows=>rows.some(check=>['queued','in_progress','pending','waiting','requested'].includes(check.status))))
    return result('pending');
  // GitHub timestamps alone do not bind completed checks to the same attempt.
  if(groups.some(rows=>rows.length>1))return result('unknown');
  const terminalFailures=groups.flatMap(([check])=>check?.status==='completed'&&
    ['failure','timed_out','cancelled','action_required','startup_failure'].includes(check.conclusion)?[check.conclusion]:[]);
  // A GitHub failure label alone does not reveal which step failed.
  // Explicit interruptions require checking the run, not changing product code.
  if(terminalFailures.length)return result('failed',
    terminalFailures.includes('failure')?'failure_unclassified':'workflow_incomplete');
  // Exact-HEAD job summaries do not replace a protected BASE release receipt.
  if(groups.some(rows=>!rows.length))return result('unknown');
  if(groups.every(([check])=>check.status==='completed'&&check.conclusion==='success'))return result('passed');
  return result('unknown');
}
export function trustedDeploymentAncestry({mergedSha,servingSha,compare}){
  const merge=safeSha(mergedSha),serving=safeSha(servingSha);
  if(!merge||!serving)return false;
  if(merge===serving)return true;
  // GitHub compare has no head_commit field. The final commit is usable
  // only for a complete comparison; default GitHub pages can be truncated.
  const commits=compare?.commits;
  if(compare?.status!=='ahead'||compare.behind_by!==0||
    !Number.isSafeInteger(compare.total_commits)||compare.total_commits<=0||
    compare.ahead_by!==compare.total_commits||!Array.isArray(commits)||
    commits.length!==compare.total_commits||safeSha(compare.base_commit?.sha)!==merge||
    safeSha(commits.at(-1)?.sha)!==serving||safeSha(compare.merge_base_commit?.sha)!==merge)return false;
  const seen=new Set([merge]);
  for(const entry of commits){
    const sha=safeSha(entry?.sha);
    if(!sha||seen.has(sha))return false;
    seen.add(sha);
  }
  return true;
}
export async function inspectCommandTaskDelivery(source,{
  fetcher=fetch,env=process.env,now=()=>new Date(),includeFiles=true,allowControlBranch=false
}={}){
  const parsed=parseGithubSource(source);
  if(!parsed||parsed.kind!=='repo_pr_audit')return unknown('PR_SOURCE_REQUIRED');
  let pr;
  try{pr=await githubJson('/pulls/'+parsed.number,{fetcher});}
  catch{return unknown('GITHUB_UNAVAILABLE');}
  const head=safeSha(pr?.head?.sha),mergedSha=safeSha(pr?.merge_commit_sha);
  const productionTarget=pr?.base?.ref==='codex/public-book-library';
  const controlTarget=allowControlBranch&&pr?.base?.ref==='codex/bootstrap-books';
  if(!pr||pr.html_url!==parsed.url||pr.number!==parsed.number||
      pr.head?.repo?.full_name!==REPO||!(productionTarget||controlTarget)||
      !head||!['open','closed'].includes(pr.state))return unknown('PR_IDENTITY_UNVERIFIED');
  const openedAt=githubInstant(pr.created_at);
  const mergeTime=githubInstant(pr.merged_at);
  const merged=pr.state==='closed'&&Boolean(mergedSha&&mergeTime)&&(!openedAt||mergeTime>=openedAt);
  const githubTimeline=productionTarget&&openedAt&&(pr.state==='open'||merged)?
    {origin:'github_control_plane',pr:parsed.number,openedAt,mergedAt:merged?mergeTime:null,mergeSha:merged?mergedSha:null}:null;
  const prState=merged?'merged':pr.state;
  let checkEvidence={status:'unknown',failureKind:null};
  try{checkEvidence=inspectTrustedChecks(await githubJson('/commits/'+head+'/check-runs?per_page=100',{fetcher}),head);}
  catch{/* Missing CI proof is unknown, never a clean pass. */}
  // The deployment's server-side environment describes THIS responding build.
  // Preview, wrong source branch or missing Vercel-provided SHA fails closed.
  const servingSha=productionTarget&&env?.VERCEL_ENV==='production'&&
    env?.VERCEL_GIT_COMMIT_REF==='codex/public-book-library'?
    safeSha(env?.VERCEL_GIT_COMMIT_SHA):null;
  let codeOnProduction=false;
  if(merged&&servingSha){
    if(mergedSha===servingSha)codeOnProduction=true;
    else{
      try{
        const compare=await githubJson('/compare/'+mergedSha+'...'+servingSha,{fetcher});
        codeOnProduction=trustedDeploymentAncestry({mergedSha,servingSha,compare});
      }catch{codeOnProduction=false;}
    }
  }
  let files=null;
  if(includeFiles){try{files=await githubPublicFiles(parsed.number,{fetcher});}
  catch{/* GitHub pagination/rate limits or unavailability do not create invented files. */}}
  const fileSummary=summarizePrFiles(files,pr.changed_files);
  const state=codeOnProduction?'production_code_confirmed':merged?'pr_merged':'pr_not_merged';
  const proof={
    state,reason:!servingSha?'SERVING_SHA_UNAVAILABLE':null,
    prState,targetBranch:pr.base.ref,prNumber:parsed.number,prUrl:parsed.url,headSha:head,mergedSha:merged?mergedSha:null,
    ci:checkEvidence.status,ciFailureKind:checkEvidence.failureKind,codeOnProduction,deploymentEvidence:codeOnProduction?'responding_instance':'none',servingSha,fileSummary,
    githubTimeline,functionalAccepted:false,observedAt:now().toISOString()
  };
  return {status:'observed',proof:{...proof,nextAction:recommendDeliveryNext(proof)}};
}
