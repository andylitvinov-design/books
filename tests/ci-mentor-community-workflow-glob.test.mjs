import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parsePrTrigger,matchesTrigger} from '../lib/ci/specialist-aggregate.mjs';
const workflow=name=>readFileSync(new URL('../.github/workflows/'+name,import.meta.url),'utf8');

test('Mentor optional QA validates literal dynamic route paths without a push or automatic PR trigger',()=>{
  const source=workflow('mentor-community-acceptance.yml');
  const trigger=parsePrTrigger(source,'mentor-community-acceptance.yml');
  assert.deepEqual(trigger.types,['labeled']);
  assert.deepEqual(trigger.branches,['codex/public-book-library']);
  const paths=[
    'app/[locale]/masters/page.tsx',
    'app/[locale]/articles/page.tsx',
    'app/[locale]/articles/[slug]/page.tsx',
    'app/api/app/[...path]/route.js',
  ];
  // GitHub escapes literal Next.js brackets; the existing routing helper
  // deliberately suppresses labeled-only workflows in ordinary Core runs.
  for(const path of paths){
    const escaped=path.replace(/\[/g,'\\[').replace(/\]/g,'\\]');
    assert.ok(trigger.paths.includes(escaped),escaped);
    assert.equal(matchesTrigger({...trigger,types:['opened']},[path]),true,path);
    assert.equal(matchesTrigger(trigger,[path]),false,'ordinary PR cannot run opt-in QA');
  }
  for(const path of ['app/en/masters/page.tsx','app/l/articles/page.tsx','app/[locale]/articles/s/page.tsx','app/api/app/client-memory/route.js','components/coach-tarot-picker.jsx']){
    assert.equal(matchesTrigger({...trigger,types:['opened']},[path]),false,path);
  }
  assert.doesNotMatch(source.split(/^permissions:/m)[0],/^  push:/m);
  assert.match(source,/^  workflow_dispatch:/m);
  assert.match(source,/github\.event\.label\.name == 'qa-optional'/);
  assert.match(source,/^permissions:\s*\n  contents: read/m);
  assert.match(source,/HH_APP_TEST_RUNTIME: isolated/);
  assert.match(source,/playwright install --with-deps chromium webkit/);
});
