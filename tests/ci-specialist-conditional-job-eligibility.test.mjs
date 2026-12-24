import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { inspectJobs, trustedConditionalJobs, trustedConditionallyInapplicableJobs } from '../lib/ci/specialist-aggregate.mjs';

const repository='andylitvinov-design/books';
const pr=(headRef='feat/mytube-unified-six-bottom',baseRef='codex/public-book-library')=>({
  number:3213,state:'open',draft:false,
  head:{sha:'a'.repeat(40),ref:headRef,repo:{full_name:repository}},
  base:{sha:'b'.repeat(40),ref:baseRef,repo:{full_name:repository}},
});
const workflow=`on:
  pull_request:
    branches: ['codex/public-book-library']
jobs:
  writer-practical-focused:
    if: \${{ github.event_name == 'pull_request' && (github.event.pull_request.base.ref == 'codex/holistic-intelligence-core-20261029' || github.event.pull_request.base.ref == 'codex/public-book-library') && github.head_ref == 'feat/meditation-writer-device-v1-20261030' }}
    runs-on: ubuntu-24.04
  axis-unit-types-build:
    runs-on: ubuntu-24.04
`;
test('BASE condition false for this exact PR makes only that skipped job advisory',()=>{
  const allowed=trustedConditionallyInapplicableJobs(workflow,workflow,pr());
  assert.deepEqual(allowed,['writer-practical-focused']);
  assert.deepEqual(trustedConditionallyInapplicableJobs(workflow,workflow.replace('runs-on: ubuntu-24.04','runs-on: ubuntu-latest'),pr()),[]);
  const jobs=[
    {name:'writer-practical-focused',status:'completed',conclusion:'skipped'},
    {name:'axis-unit-types-build',status:'completed',conclusion:'success'},
  ];
  assert.equal(inspectJobs(jobs,'.github/workflows/hh-profile-axis-matching.yml',allowed),1);
  assert.throws(()=>inspectJobs(jobs,'.github/workflows/hh-profile-axis-matching.yml',[]),
    /UNSUCCESSFUL_SPECIALIST_JOB/);
});
test('same BASE condition remains required when the exact PR head matches',()=>{
  const allowed=trustedConditionallyInapplicableJobs(workflow,workflow,pr('feat/meditation-writer-device-v1-20261030'));
  assert.deepEqual(allowed,[]);
  const jobs=[
    {name:'writer-practical-focused',status:'completed',conclusion:'skipped'},
    {name:'axis-unit-types-build',status:'completed',conclusion:'success'},
  ];
  assert.throws(()=>inspectJobs(jobs,'.github/workflows/hh-profile-axis-matching.yml',allowed),
    /UNSUCCESSFUL_SPECIALIST_JOB/);
});
test('unknown functions, contexts and non-single-line guards never waive a skipped job',()=>{
  const unknownFunction=workflow.replace(
    "github.head_ref == 'feat/meditation-writer-device-v1-20261030'",
    "startsWith(github.head_ref, 'feat/meditation-writer-device-')");
  const unknownContext=workflow.replace('github.head_ref','github.actor');
  const multiline=workflow.replace(/    if: (.+)/, () => '    if: >-\n      $1');
  assert.deepEqual(trustedConditionallyInapplicableJobs(unknownFunction,unknownFunction,pr()),[]);
  assert.deepEqual(trustedConditionallyInapplicableJobs(unknownContext,unknownContext,pr()),[]);
  assert.deepEqual(trustedConditionallyInapplicableJobs(multiline,multiline,pr()),[]);
});

test('App Browser one-runner PR receipt requires actual executed source contracts and only permits the non-PR matrix skip',()=>{
  const path='.github/workflows/hh-app-browser.yml';
  const source=readFileSync(new URL('../'+path,import.meta.url),'utf8');
  const allowed=trustedConditionallyInapplicableJobs(source,source,pr());
  assert.deepEqual(allowed,['browser']);
  assert.deepEqual(trustedConditionalJobs(source,pr().head.ref),['browser']);
  const matrix={name:'browser',status:'completed',conclusion:'skipped'};
  const receipt={name:'browser-journey-complete',status:'completed',conclusion:'success'};
  assert.equal(inspectJobs([matrix,receipt],path,allowed),1);
  assert.throws(()=>inspectJobs([matrix],path,allowed),/NO_EXECUTED_REQUIRED_SPECIALIST_JOB/);
  for(const conclusion of ['failure','cancelled','skipped']) {
    assert.throws(()=>inspectJobs([matrix,{...receipt,conclusion}],path,allowed),/UNSUCCESSFUL_SPECIALIST_JOB/);
  }
  assert.throws(()=>inspectJobs([{...matrix,conclusion:'failure'},receipt],path,allowed),/UNSUCCESSFUL_SPECIALIST_JOB/);
  assert.deepEqual(trustedConditionallyInapplicableJobs(source,source.replace("if: github.event_name != 'pull_request'","if: true"),pr()),[]);
  assert.match(source,/run: test "\$MATRIX_RESULT" = skipped/);
  assert.match(source,/run: test "\$MATRIX_RESULT" = success/);
  const [matrixSource,prSource]=source.split('  browser-journey-complete:\n');
  assert.ok(matrixSource.includes('Browser journey with protocol double, never Google or production'));
  assert.ok(!matrixSource.includes('Fast App R1 browser-source contracts on PR'));
  assert.ok(prSource.includes('node --test tests/ci-heavy-impact.test.mjs'));
});
