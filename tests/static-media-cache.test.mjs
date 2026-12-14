import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStaticMediaCache, isPcmWav, ciStaticMediaCacheRoot, staticMediaCacheEnabled } from '../scripts/vercel-static-media-cache.mjs';

const valid = b => b.toString().startsWith('approved');
function fixture(t) {
  const root=mkdtempSync(join(tmpdir(),'hh-media-cache-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  mkdirSync(join(root,'scripts'));
  writeFileSync(join(root,'scripts/generator.mjs'),'original');
  cpSync(new URL('../scripts/vercel-static-media-cache.mjs',import.meta.url),join(root,'scripts/vercel-static-media-cache.mjs'));
  writeFileSync(join(root,'package-lock.json'),'{}');
  const options={root,group:'fixture',sources:['scripts/generator.mjs'],enabled:true};
  return {root,options,cache:createStaticMediaCache(options)};
}
test('cold miss, byte-identical warm hit, source and lockfile invalidation',t=>{
  const {root,options,cache}=fixture(t), bytes=Buffer.from('approved-output');
  assert.equal(cache.get('asset',valid),null);
  assert.deepEqual(cache.put('asset',bytes,valid),bytes);
  assert.deepEqual(createStaticMediaCache(options).get('asset',valid),bytes);
  writeFileSync(join(root,'scripts/generator.mjs'),'changed');
  const changed=createStaticMediaCache(options);
  assert.equal(changed.get('asset',valid),null);
  changed.put('asset',bytes,valid);
  writeFileSync(join(root,'package-lock.json'),'{"changed":true}');
  assert.equal(createStaticMediaCache(options).get('asset',valid),null);
  assert.equal(readdirSync(join(root,'.next/cache/hh-static-media/fixture')).length,2);
});
test('corruption and partial cache safely miss; invalid generated outputs fail',t=>{
  const {root,cache}=fixture(t),bytes=Buffer.from('approved-output');
  cache.put('asset',bytes,valid);
  const dir=join(root,'.next/cache/hh-static-media/fixture');
  const file=readdirSync(dir).find(x=>!x.endsWith('.json'));
  writeFileSync(join(dir,file),'approved-broken');
  assert.equal(cache.get('asset',valid),null);
  cache.put('asset',bytes,valid);
  rmSync(join(dir,file+'.json'));
  assert.equal(cache.get('asset',valid),null);
  assert.throws(()=>cache.put('asset',Buffer.from('invalid'),valid));
});
test('disabled/missing fingerprint never reads cache; unavailable cache keeps generated output',t=>{
  const {root,options,cache}=fixture(t),bytes=Buffer.from('approved-output');
  cache.put('asset',bytes,valid);
  assert.equal(createStaticMediaCache({...options,enabled:false}).get('asset',valid),null);
  rmSync(join(root,'package-lock.json'));
  assert.equal(createStaticMediaCache(options).get('asset',valid),null);
  rmSync(join(root,'.next'),{recursive:true});
  writeFileSync(join(root,'.next'),'not a directory');
  assert.deepEqual(cache.put('asset',bytes,valid),bytes);
});
test('WAV validation rejects wrong duration and malformed input',()=>{
  assert.equal(isPcmWav(Buffer.alloc(0),22050,32),false);
  assert.equal(isPcmWav(Buffer.alloc(44+22050*32*2),22050,32),false);
});

test('public CI cache is explicitly scoped to Actions temp; Vercel and local defaults unchanged',()=>{
  const env={CI:'true',GITHUB_ACTIONS:'true',HH_CI_STATIC_MEDIA_CACHE:'1',RUNNER_TEMP:tmpdir()};
  assert.equal(ciStaticMediaCacheRoot(env),join(tmpdir(),'hh-static-media'));
  assert.equal(staticMediaCacheEnabled(env),true);
  for(const override of [{CI:'false'},{GITHUB_ACTIONS:'false'},{HH_CI_STATIC_MEDIA_CACHE:'0'},{RUNNER_TEMP:'relative'},{RUNNER_TEMP:undefined}]) {
    assert.equal(ciStaticMediaCacheRoot({...env,...override}),null);
    assert.equal(staticMediaCacheEnabled({...env,...override}),false);
  }
  assert.equal(ciStaticMediaCacheRoot({...env,VERCEL_ENV:'production'}),null);
  assert.equal(staticMediaCacheEnabled({VERCEL_ENV:'production'}),true);
  assert.equal(staticMediaCacheEnabled({}),false);
});

test('Core and protected producer use the same versioned public media cache; PR never saves it',()=>{
  const core=readFileSync('.github/workflows/hh-pr-core-release.yml','utf8');
  const producer=readFileSync('.github/workflows/hh-static-image-cost-guard.yml','utf8');
  const cacheKey=s=>s.split('\n').find(line=>line.includes('key: hh-core-static-media-v1-'))?.trim();
  assert.ok(cacheKey(core));
  assert.equal(cacheKey(core),cacheKey(producer));
  assert.ok(cacheKey(core).includes('steps.ci_static_node.outputs.node-version'));
  assert.ok(cacheKey(core).includes('package-lock.json'));
  assert.ok(core.includes("HH_CI_STATIC_MEDIA_CACHE: '1'"));
  assert.doesNotMatch(core,/actions\/cache\/save@v4/);
  assert.ok(producer.includes("steps.ci_static_media_cache.outputs.cache-hit != 'true'"));
  assert.ok(producer.includes("github.ref == 'refs/heads/codex/public-book-library'"));
  assert.ok(producer.indexOf('Prove generated WebP images are usable and bounded')<producer.indexOf('Save production-only public WAV and WebP cache'));
});
