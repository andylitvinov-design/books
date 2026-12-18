import assert from 'node:assert/strict';
import test from 'node:test';
import {visibleGithubEvidence as show} from '../lib/command-center/visible-github-evidence.mjs';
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
