import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PUBLIC_BROWSER_CASES} from '../scripts/ci-public-services-plan.mjs';
import {publicBrowserTasks,runPublicBrowserQueue,publicBrowserTimings} from '../scripts/ci-public-services-browser-schedule.mjs';

test('full PR queue runs every original case and both main shards exactly once',()=>{
  const tasks=publicBrowserTasks();
  assert.equal(tasks.length,15);
  assert.equal(new Set(tasks.map(t=>t.id)).size,15);
  assert.deepEqual([...new Set(tasks.map(t=>t.name))].sort(),[...PUBLIC_BROWSER_CASES].sort());
  assert.deepEqual(tasks.filter(t=>t.shard!==null).map(t=>t.shard),['0','1']);
  assert.equal(tasks[2].name,'verify-home-consultation-first-screen.mjs');
  assert.throws(()=>publicBrowserTasks(PUBLIC_BROWSER_CASES.slice(1)),/registry/);
  assert.throws(()=>publicBrowserTasks([...PUBLIC_BROWSER_CASES.slice(1),PUBLIC_BROWSER_CASES[1]]),/registry/);
});

test('three workers stay busy, and PASS requires all 15 actual tasks',async()=>{
  const tasks=publicBrowserTasks(), executed=[];
  let active=0,peak=0,stops=0;
  const r=await runPublicBrowserQueue(tasks,async task=>{
    active++;peak=Math.max(peak,active);executed.push(task.id);
    await Promise.resolve();
    active--;return 0;
  },()=>{stops++;});
  assert.equal(r.ok,true);
  assert.equal(peak,3);
  assert.equal(active,0);
  assert.equal(stops,0);
  assert.deepEqual(executed,tasks.map(t=>t.id));
  assert.equal(publicBrowserTimings(PUBLIC_BROWSER_CASES,r.results).filter(x=>x.status==='PASS').length,14);
});

test('real failed or thrown child stops scheduling and can never report a green aggregate',async()=>{
  for(const fail of [()=>1,()=>{throw Error('child failed');}]){
    const tasks=publicBrowserTasks();
    let stops=0;
    const r=await runPublicBrowserQueue(tasks,async t=>{
      await Promise.resolve();
      return t.id===tasks[0].id?fail():0;
    },()=>{stops++;});
    assert.equal(r.ok,false);
    assert.equal(stops,1);
    assert.ok(r.results.some(x=>x.notRun));
    assert.equal(r.results[0].ok,false);
    const timings=publicBrowserTimings(PUBLIC_BROWSER_CASES,r.results);
    assert.equal(timings.find(x=>x.name===tasks[0].name).status,'FAIL');
    assert.ok(timings.some(x=>x.status==='NOT_RUN'));
  }
});

test('missing or duplicate main shard cannot produce PASS',()=>{
  const main='verify-public-services-production.mjs';
  const row={id:main+'.shard-0',name:main,ok:true,started:0,ended:1000};
  assert.equal(publicBrowserTimings([main],[row])[0].status,'NOT_RUN');
  assert.equal(publicBrowserTimings([main],[row,row])[0].status,'NOT_RUN');
  assert.equal(publicBrowserTimings([main],[row,{...row,id:main+'.shard-1',ended:2000}])[0].status,'PASS');
});

test('workflow runs the queue only for full PR scope and still retains manual/focused lanes',()=>{
  const source=readFileSync(new URL('../.github/workflows/hh-public-services-production.yml',import.meta.url),'utf8');
  assert.ok(source.includes('if [[ "$GITHUB_EVENT_NAME" == pull_request && "$HH_PUBLIC_CASES" == all ]]; then'));
  assert.ok(source.includes('node scripts/ci-public-services-browser-schedule.mjs || status=1'));
  assert.ok(source.includes('wait "$lane_a_pid"'));
  assert.ok(source.includes('wait "$lane_b_pid"'));
  assert.ok(source.includes('tests/ci-public-services-browser-schedule.test.mjs'));
});
