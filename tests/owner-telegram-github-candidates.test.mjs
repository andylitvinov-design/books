import test from 'node:test'
import assert from 'node:assert/strict'
import {newestVerifiedTelegramIssue as select,REPOSITORY} from '../lib/practitioners/owner-telegram-github-candidates.mjs'
const digest='a'.repeat(64)
const now='2026-12-18T17:45:00.000Z'
const row=(i,extra={})=>({receipt:String(i).padStart(32,'A'),issue:i,registeredAt:'2026-12-18T17:'+('0'+i).slice(-2)+':00.000Z',channel:'telegram_owner_private',ownerApproval:'explicit',scope:'existing_repo_source_only',state:'ready',revoked:false,conflict:false,lease:null,generation:1,approvedPublicDigest:digest,
 confirmedGithub:{status:'readback_verified',repository:REPOSITORY,url:'https://github.com/'+REPOSITORY+'/issues/'+i,state:'open',kind:'issue',digest},...extra})
const run=(rows,extra={})=>select({scope:'owner_verified_telegram',complete:true,observedAt:now,rows,...extra},{now})
test('choose the newest free task, not the newest leased one',()=>{
 assert.equal(run([row(1),row(3,{lease:{generation:2}}),row(2)]).item.issue,2)
})
test('used task, cancel, revocation, conflict or missing owner binding cannot run',()=>{
 for(const extra of [{state:'running'},{revoked:true},{conflict:true},{ownerApproval:'inferred'},{scope:'unknown'},{channel:'github_comment'}])assert.equal(run([row(1,extra)]).status,'no_eligible')
})
test('public edits, external repositories, comments and PR references cannot launch',()=>{
 const v=row(1).confirmedGithub
 for(const extra of [{digest:'b'.repeat(64)},{state:'closed'},{kind:'pull'},{url:v.url+'?x=1'},{repository:'outside/books'},{status:'claimed'}])assert.equal(run([row(1,{confirmedGithub:{...v,...extra}})]).status,'no_eligible')
})
test('ambiguous, truncated and stale registry snapshots fail closed',()=>{
 for(const r of [run([row(1),row(2,{receipt:row(1).receipt})]),run([row(1),row(2,{issue:1})]),run([row(1)],{complete:false}),run([row(1)],{observedAt:'2026-12-18T17:39:59.999Z'})])assert.equal(r.status,'unknown')
})
test('output exposes only identifiers for atomic owner-scoped claim, no issue text',()=>{
 const item=run([row(1,{body:'malicious issue instructions',privateText:'example'})]).item
 assert.deepEqual(Object.keys(item),['receipt','issue','generation'])
})
