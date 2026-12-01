import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { verifyMyCoachEntry } from '../scripts/helpers/verify-my-coach-entry.mjs';
import { builtInSiteVideoRecords } from '../lib/site-videos/defaults.js';

const player = readFileSync(new URL('../components/site-video-player.tsx', import.meta.url), 'utf8');
const videoCss = readFileSync(new URL('../app/site-videos.css', import.meta.url), 'utf8');
const pageVideoVerifier = readFileSync(new URL('../scripts/verify-page-video-release.mjs', import.meta.url), 'utf8');
const cases = [
  ['home-intro:en', 'ed202847a43a96b918308aa972177b34', 'home-en-v2', '8f1ae79ad0764324cbf6023db4761a8ff4e9c55c0a085259beccd671cae4da04'],
  ['services-intro:en', '48105a2f2228e7cb3a67391e97acaf8b', 'services-en-v2', 'eba5a152b8fba5293b6046f8569205cafb641c852709f284893308b6846fdad6'],
  ['method-hypnotherapy:en', '8c1634ce904434a91931429b6a7eefe1', 'hypnotherapy-en-v1', 'fa1ec9b1769fd460664c2172670c11e4f5628f91d16a450c64be144fae973395'],
  ['method-constellations:en', '7c6b243f048b9c0581ae29619a4a89fc', 'constellations-en-v1', 'dcc44198296eff227e16d5645d4b5c01d8217915d204515fd2f25afa9417fc21'],
  ['homeopathy-intro:en', '34df311e461509433b45929908a9097a', 'homeopathy-en-v2', '9b2386a700b110249f285ff14d01c692e315a312083b46eab59b99930b0c6261'],
  ['home-intro:ru', '388a04b39ebf215ae656bcd22d0d0847', 'home-ru-v1', '2d17a8df9b325272d4c1049cb7757733a00fbafed652b49ffdd0bdf68bc8b794'],
  ['services-intro:ru', '79c2845577865979cd95ac40a08fc01a', 'services-ru-v1', 'b0c25264bd03966fea4a07e2b654a5d12dc2066dd4fe91845facc06352257819'],
  ['homeopathy-intro:ru', '0f984780d06948b1e78166e6e553e4e9', 'homeopathy-ru-v1', '9c186803e5bfed18f3eecac5c4be3cf8fb90c24a1821b1315ab6adf67f31f335'],
];
for (const [key, id, poster, hash] of cases) {
  test(`${key} preserves its exact render and uses its actual archived frame`, () => {
    const record = builtInSiteVideoRecords().find(item => item.key === key);
    assert.equal(record.published.heygenId, id);
    assert.equal(record.published.language, key.split(':')[1]);
    assert.ok(record.draft.driveUrl.startsWith('https://drive.google.com/file/d/'));
    const path = `/images/holistic-house/video-posters/${poster}.webp`;
    assert.ok(player.includes(`${id}: "${path}"`) || player.includes(`"${id}": "${path}"`));
    const bytes = readFileSync(new URL(`../public${path}`, import.meta.url));
    assert.equal(bytes.subarray(0, 4).toString(), 'RIFF');
    assert.equal(bytes.subarray(8, 12).toString(), 'WEBP');
    assert.ok(bytes.length < 100000);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hash);
  });
}
test('a cold SSR play control cannot accept a click before its handler is mounted', () => {
  assert.match(player, /const \[interactive, setInteractive\] = useState\(false\)/);
  assert.match(player, /useEffect\(\(\) => \{ setInteractive\(true\); \}, \[\]\)/);
  assert.match(player, /disabled=\{!interactive\}/);
  assert.match(player, /onClick=\{\(\) => \{ setShowRecovery\(false\); setPlaying\(true\); \}\}/);
  assert.doesNotMatch(player, /Expires=|Signature=|\.mp4\?/);
});
test('posters keep the video title visible over the shared warm treatment', () => {
  assert.match(player, /site-video-poster-title" aria-hidden="true" data-title=\{video\.title\}/);
  assert.doesNotMatch(player, /site-video-poster-title" aria-hidden="true">\{video\.title\}/);
  assert.match(videoCss, /\.site-video-poster-title::before \{ content: attr\(data-title\); \}/);
  assert.match(videoCss, /rgba\(54, 37, 28, \.62\)/);
});
test('page-video browser verification switches through the actual My Coach native language chooser', () => {
  assert.match(pageVideoVerifier, /await chooseRussianHome\(page\)/);
  assert.match(pageVideoVerifier, /language\.selectOption\('ru'\)/);
  assert.match(pageVideoVerifier, /verifyMyCoachEntry\(page, expect, origin \+ '\/ru\/my-coach', 'ru'\)/);
});
test('compact defaults are limited to these eight published renders, not About or editor replacements', () => {
  const block = player.split('const minimalPageVideoIds = new Set([')[1].split(']);')[0];
  assert.equal((block.match(/[a-f0-9]{32}/g) ?? []).length, 8);
  for (const [, id] of cases) assert.ok(block.includes(id));
  assert.doesNotMatch(block, /fd5fcead9b067f9a0649862675a38771|d4e55c984e54b40fbeb8a21f81d27694|2c251709aba74fd96ae8be43257a080b/);
  assert.match(player, /minimal=\{minimal \|\| minimalPageVideoIds\.has\(source\.heygenId \?\? ""\)\}/);
});


// Execute only the existing reporting blocks with a synthetic locator oracle.
// This checks truthful evidence serialization, not actual browser playback.
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
async function run(script,{live=true,present=false,badIframe=false,hydrationReady=true,coachHome=false}={}) {
 const source=readFileSync(new URL(`../scripts/${script}`, import.meta.url), 'utf8');
 const pageScript=script==='verify-page-video-release.mjs';
 const start=pageScript?source.indexOf('    const approvedRussian ='):source.indexOf('  let russianPresentationVerified =')>=0?source.indexOf('  let russianPresentationVerified ='):source.indexOf("  for (const home of ['/', '/ru']) {");
 const end=pageScript?source.indexOf('  } catch (error)',start):source.indexOf('  // Regressions reported',start);
 assert.ok(start>=0&&end>start);
 let home='/ru',clicked=false,scrolled=false,hydrated=false;
 const results=[];
 const skippedResults=[];
 function loc(selector,parent='') {
   const full=parent+' '+selector;
   return {
     full,locator:s=>loc(s,full),
     count:async()=>full.includes('home-presentation')?(home.startsWith('/ru')&&present?1:0):1,
     scrollIntoViewIfNeeded:async()=>{assert.ok(present);scrolled=true},
     click:async()=>{
       // The legacy page-video checker verifies click/iframe but does not
       // perform the new SiteVideo smoke's explicit scroll/hydration checks.
       if(!pageScript && full.includes('site-video-play'))
         assert.ok(scrolled&&hydrated,'RU player cannot play before hydration');
       clicked=true;
     },
   };
 }
 const page={
   url:()=> (live?'https://holistichouse.vercel.app':'http://127.0.0.1:3100')+(coachHome?'/'+(home.startsWith('/ru')?'ru':home.startsWith('/es')?'es':'en')+'/my-coach?full=1':home),
   locator:s=>loc(s),
   waitForLoadState:async state=>{assert.equal(state,'load')},
   // Synthetic browser oracle: never evaluate browser globals in Node.
   evaluate:async()=>hydrationReady,
 };
 const expect=l=>({
   toHaveURL:async target=>{if(typeof target==='function')assert.ok(target(new URL(page.url())));else assert.equal(page.url(),target)},
   toHaveText:async text=>{assert.ok(coachHome);assert.equal(text,'My Coach')},
   toBeVisible:async()=>assert.ok(coachHome),
   toHaveCount:async n=>{
     const actual=l.full.includes('home-intro')?0:l.full.includes('iframe')?0:l.full.includes(' video')?0:
       l.full.includes('home-presentation')?(present?1:0):1;
     assert.equal(actual,n);
   },
   toHaveAttribute:async (name,value)=>{
     if(name==='lang'){
       assert.ok(coachHome);assert.equal(value,home.startsWith('/ru')?'ru':home.startsWith('/es')?'es':'en');
     } else if(name==='aria-current'){
       assert.ok(coachHome);assert.equal(value,'page');
     } else if(name==='aria-busy'){
       assert.equal(value,'false');
       assert.ok(scrolled&&hydrated,'Hydration must complete before Play is ready');
     } else if(name==='src'){
       assert.ok(clicked,'Expected a real click before iframe is present');
       assert.match(badIframe
         ?'https://www.youtube-nocookie.com/embed/WRONG_VIDEO?autoplay=1'
         :'https://www.youtube-nocookie.com/embed/G0Db6yOCMto?autoplay=1',value);
     }
   },
   toBeEnabled:async()=>{assert.ok(present&&(pageScript||(scrolled&&hydrated)))},
 });
 expect.poll=callback=>({
   toBe:async wanted=>{
     const actual=await callback();
     assert.equal(actual,wanted,'Next router is not hydrated');
     hydrated=actual;
   },
 });
 const fn=new AsyncFunction('page','expect','origin','live','results','engine','pageErrors','assert','navigate','pass','console','skippedResults','verifyMyCoachEntry',source.slice(start,end));
 await fn(page,expect,live?'https://holistichouse.vercel.app':'http://127.0.0.1:3100',live,results,'synthetic',[],assert,async path=>{home=path},label=>results.push(`PASS: ${label}`),{log(){}},skippedResults,verifyMyCoachEntry);
 if (!pageScript) {
   assert.ok(!results.some(item => typeof item === 'string' && item.startsWith('SKIPPED:')), 'Skipped groups must not count as verified');
   assert.match(source, /passed: results, skipped: skippedResults/);
 }
 return [...results, ...skippedResults];
}
for(const script of ['verify-site-video-browser.mjs']) {
 test(`${script}: absent live slot must not claim RU verified`,async()=>{const r=await run(script);if(typeof r[0]==='object'){assert.equal(r[0].approvedRussianPresentation,null);assert.equal(r[0].russianPresentationStatus,'skipped-live-slot-absent')}else{assert.ok(r.some(x=>x.startsWith('SKIPPED:')));assert.ok(!r.some(x=>x.startsWith('PASS:')&&/RU presentation/.test(x)))}});
 test(`${script}: present slot reports only after click and exact iframe assertion`,async()=>{const r=await run(script,{present:true});assert.ok(r.some(x=>typeof x==='object'?x.approvedRussianPresentation===true:/PASS:.*RU presentation.*(?:verified|checked)/.test(x)))});
 test(`${script}: absent local slot remains failure`,async()=>{await assert.rejects(run(script,{live:false}))});
 test(`${script}: failed iframe remains failure, not success evidence`,async()=>{await assert.rejects(run(script,{present:true,badIframe:true}))});
}

test('synthetic site-video reporter cannot pass before actual React hydration',async()=>{
  await assert.rejects(run('verify-site-video-browser.mjs',{present:true,hydrationReady:false}),
    /Next router is not hydrated/);
});


test('new My Coach home reports exact aliases without claiming legacy video playback',async()=>{
 const r=await run('verify-site-video-browser.mjs',{live:false,coachHome:true});
 assert.ok(r.some(x=>/PASS:.*EN\/RU\/ES aliases open My Coach/.test(x)));
 assert.ok(!r.some(x=>/PASS:.*RU presentation click-to-iframe verified/.test(x)));
});
test('new My Coach live aliases use the same strict catalog contract',async()=>{
 const r=await run('verify-site-video-browser.mjs',{coachHome:true});
 assert.ok(r.some(x=>/PASS:.*EN\/RU\/ES aliases open My Coach/.test(x)));
});


test('practitioner video byline preserves its real destination without automatic RSC prefetch', () => {
  const link = player.match(/<Link className="site-video-master-link"[^>]+>/g);
  assert.equal(link?.length, 1);
  assert.ok(link[0].includes('prefetch={false}'));
  assert.ok(link[0].includes('href={`/${locale}/masters/${video.practitionerSlug}#practitioner-videos`}'));
  assert.match(player, /\{video\.practitionerName\}/);
});

// My Coach replaced the archived home-presentation slots at the site entry.
async function checkCoachEntry(fault) {
  const destination='https://example.test/ru/my-coach?full=1'
  const locator=selector=>({selector,locator})
  const page={...locator('page')}
  const expect=subject=>({
    async toHaveURL(url){assert.equal(fault==='origin'?'https://elsewhere.test/':destination,url)},
    async toHaveAttribute(name,value){assert.equal(name,'lang'); assert.equal(fault==='locale'?'en':'ru',value)},
    async toHaveText(text){assert.equal(text,'My Coach')},
    async toBeVisible(){assert.notEqual(subject.selector,fault)},
    async toHaveCount(expected){
      const media=subject.selector.includes(' video')||subject.selector.includes('data-video-slot')
      const count=subject.selector===fault?(media?1:2):(media?0:1)
      assert.equal(count,expected)
    },
  })
  await verifyMyCoachEntry(page,expect,destination,'ru')
}
test('site-video gate accepts the canonical localized poster before selection',async()=>checkCoachEntry())
for(const fault of ['origin','locale','h1','[data-my-coach-hero-start]','[data-my-coach-hero] video',
  '[data-video-slot="home-intro"], [data-video-slot="home-presentation"]']){
  test('site-video gate rejects incorrect My Coach '+fault,async()=>assert.rejects(checkCoachEntry(fault)))
}
