import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../scripts/verify-page-video-release.mjs', import.meta.url), 'utf8');
const helper = source.slice(source.indexOf('async function chooseRussianHome('), source.indexOf('async function exercise('));
async function run({ count=1, initial='en', destination='/ru/my-coach', blocked=false }={}) {
  const origin='https://example.test';
  let url=origin+'/en/my-coach';
  const language={async selectOption(locale){assert.equal(locale,'ru'); if(!blocked)url=origin+destination}};
  const page={locator(selector){assert.equal(selector,'[data-my-coach-catalog] header select');return language}};
  const expect=actual=>({
    async toHaveCount(expected){assert.equal(actual,language);assert.equal(count,expected)},
    async toHaveValue(expected){assert.equal(actual,language);assert.equal(initial,expected)},
    async toHaveURL(expected){assert.equal(actual,page);assert.equal(url,expected)},
  });
  await new Function('expect','origin',helper+'; return chooseRussianHome;')(expect,origin)(page);
}
test('video verifier switches the unique English catalog selector to the canonical Russian My Coach URL',async()=>run());
for (const [name,values] of Object.entries({
  'missing selector':{count:0}, 'duplicate selector':{count:2}, 'unexpected source locale':{initial:'es'},
  'old home URL':{destination:'/ru'}, 'wrong locale':{destination:'/es/my-coach'}, 'blocked switch':{blocked:true},
})) test('video locale verifier rejects '+name,async()=>assert.rejects(run(values)));

test('all six current published page videos retain cold hydration, runtime, geometry and complete playback checks',()=>{
  assert.match(source,/await expect\(play\)\.toBeDisabled\(\)/);
  assert.match(source,/await expect\(play\)\.toBeEnabled\(/);
  assert.match(source,/assert\.deepEqual\(pageErrors, \[\], 'Unexpected page JavaScript errors'\)/);
  assert.match(source,/Responsive 16:9/);
  assert.match(source,/results\.filter\(item => item\.compact\)\.length, 24/);
  assert.match(source,/results\.filter\(item => item\.fullPlayback\)\.length, 12/);
});
