import {createHash} from 'node:crypto';
import {publicOwnerGithubSummary} from './owner-telegram-github-intent.mjs';
const repo='andylitvinov-design/books';
const ref=/^HH-GH-[A-F0-9]{32}$/;
const digest=/^[a-f0-9]{64}$/;
const hash=s=>createHash('sha256').update(s,'utf8').digest('hex');

// Input comes from the approved, private, sealed intake row after a durable
// posting reservation. Never accept a GitHub issue as the source of approval.
export function approvedGithubIssueRequest(approval){
 const {summary,approvedDigest,reference,state}=approval??{};
 if(state!=='posting'||!ref.test(reference??'')||!digest.test(approvedDigest??'')||
   typeof summary!=='string'||publicOwnerGithubSummary(summary)!==summary||hash(summary)!==approvedDigest)return null;
 const title=summary.length<=112?summary:summary.slice(0,109).trimEnd()+'…';
 return {repository_full_name:repo,title,body:summary+'\n\n<!-- hh-github-intake:'+reference+' -->'};
}

// Use fresh GitHub API readback scoped to the exact repository and numeric
// trusted actor. A label, public comment, edited body or user-facing URL alone
// does not bind a task. An unknown/duplicate write is reconciled, never replayed.
export function verifiedGithubPublication(approval,observed,{actorId}={}){
 const exact=approvedGithubIssueRequest(approval);
 if(!exact||!Number.isSafeInteger(actorId)||actorId<1||
   observed?.kind!=='issue'||observed?.repository_full_name!==repo||observed?.state!=='open'||
   observed?.user?.id!==actorId||!Number.isSafeInteger(observed?.number)||observed.number<1||
   observed?.url!=='https://github.com/'+repo+'/issues/'+observed.number||
   observed.title!==exact.title||observed.body!==exact.body)return null;
 return {status:'readback_verified',repository:repo,kind:'issue',state:'open',
  issue:observed.number,url:observed.url,digest:approval.approvedDigest};
}
