import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assertPublicSnapshotBudget,MY_COACH_HTML_MAX_BYTES} from '../lib/public-html-snapshot-build.mjs';

test('all three cached coach documents enforce the actual 150 KB decoded budget',()=>{
  assert.equal(MY_COACH_HTML_MAX_BYTES,150_000);
  for(const locale of ['en','ru','es']){
    const item={page:'my-coach',path:'/'+locale+'/my-coach'};
    assert.doesNotThrow(()=>assertPublicSnapshotBudget({html:'x'.repeat(150_000)},item));
    assert.throws(()=>assertPublicSnapshotBudget({html:'x'.repeat(150_001)},item),/HTML budget exceeded/);
    assert.throws(()=>assertPublicSnapshotBudget({html:'я'.repeat(75_001)},item),/150002 > 150000/);
  }
  assert.doesNotThrow(()=>assertPublicSnapshotBudget({html:'x'.repeat(150_001)},{page:'services'}));
});

test('builder checks signed HTML before compression and before publishing snapshots',()=>{
  const source=readFileSync(new URL('../scripts/build-public-html-snapshots.mjs',import.meta.url),'utf8');
  assert.ok(source.indexOf('assertPublicSnapshotBudget(secured,item)')>source.indexOf('securePublicSnapshot({html,csp,item,staticDir})'));
  assert.ok(source.indexOf('assertPublicSnapshotBudget(secured,item)')<source.indexOf('encodePublicSnapshot(secured)'));
  assert.ok(source.indexOf('assertPublicSnapshotBudget(secured,item)')<source.indexOf('snapshots.push('));
});
