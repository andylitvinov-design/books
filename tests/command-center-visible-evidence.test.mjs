import assert from 'node:assert/strict';
import test from 'node:test';
import {visibleGithubEvidence as show,visibleGithubPrStatus as state} from '../lib/command-center/visible-github-evidence.mjs';
const fx=()=>({task_id:'synthetic-task',run_id:'synthetic-run',verifier:'github_api',
  evidence_kind:'github_pr_readback',source_url:'https://github.com/andylitvinov-design/books/pull/6806',
  observed:{number:6806,merged:true,disregard:'hidden fixture'}});
test('both views receive the same bounded, sanitized display projection',()=>{
  const x=show([fx()]);
  assert.equal(x.length,1);
  assert.deepEqual(x[0].observed,{merged:true});
  assert.equal(show(Array.from({length:31},fx)).length,30);
});
test('off-scope or mismatched evidence never reaches an evidence link or merge label',()=>{
  const r=fx();
  assert.deepEqual(show([{...r,source_url:'https://example.invalid/path'},
    {...r,source_url:r.source_url+'?private=synthetic'},{...r,source_url:r.source_url+'\n'},
    {...r,verifier:'human_assertion'},{...r,evidence_kind:'github_issue_readback'},
    {...r,observed:{number:999,merged:true}}]),[]);
});

const task={id:'synthetic-task',source_ref:fx().source_url};
const rows=(state,merged=false)=>show([{...fx(),observed:{number:6806,state,merged}}]);
test('distinguishes open, closed without merge, and merged from a verified current PR',()=>{
 assert.equal(state(task,rows('open')).state,'open');
 assert.equal(state(task,rows('closed')).state,'closed');
 assert.equal(state(task,rows('closed',true)).state,'merged');
 assert.equal(state(task,rows('open',true)).state,'unknown');
 assert.equal(state(task,show([fx()])).state,'unknown');
});
test('cannot inherit an old PR or another task when the source changes',()=>{
 assert.equal(state({...task,source_ref:task.source_ref.replace('6806','6818')},rows('closed',true)).state,'unknown');
 assert.equal(state({...task,id:'other'},rows('closed',true)).state,'unknown');
 assert.equal(state({...task,source_ref:task.source_ref+'\n'},rows('closed',true)).state,'unlinked');
});
test('only an on-demand proof for the same exact PR supersedes the stored state',()=>{
 const proof={prUrl:task.source_ref,prNumber:6806,prState:'closed'};
 assert.equal(state(task,rows('open'),proof).state,'closed');
 assert.equal(state(task,rows('open'),{...proof,prNumber:6818}).proof,null);
 assert.equal(state(task,rows('open'),{...proof,prUrl:task.source_ref+'?other'}).state,'open');
});
