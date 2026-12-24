import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertPublicMyCoachFirstFrame} from '../lib/public-home-css-delivery.mjs';

function frame({eager=true, overlay=false, heading=true,src="/images/mira.webp",href,linkKind="a"}={}) {
 const node=(tag,attrs={},children=[])=>{
  const out={tagName:tag,attrs:Object.entries(attrs).map(([name,value])=>({name,value})),childNodes:children};
  for(const child of children)child.parentNode=out;
  return out;
 };
 const portrait=node('img',{src,loading:eager?'eager':'lazy',fetchpriority:'high'});
 return node('body',{},[
  ...(overlay?[node('main',{class:'holistic-house-loading-scene_scene__cf8'})]:[]),
  node('main',{'data-my-coach-catalog':''},[
   ...(heading?[node('h1',{id:'my-coach-heading'})]:[]),
   node('span',{'data-coach-motion-context':'hero'},[portrait]),
   ...(href!==undefined?[node(linkKind,{'data-my-coach-hero-start':'mira',href})]:[])
  ])
 ]);
}
test('snapshot can show the original first frame without route JavaScript',()=>{
 for(const lang of ['en','ru','es']) {
  assert.equal(assertPublicMyCoachFirstFrame(lang,()=>frame()),"/images/mira.webp");
 }
 for(const [,args] of Object.entries({overlay:{overlay:true},lazy:{eager:false},placeholder:{heading:false}}))
  assert.throws(()=>assertPublicMyCoachFirstFrame('',()=>frame(args)),/snapshot/);
});

test('large directory portrait is an independent static derivative with original fallback',async()=>{
 const read=path=>readFile(new URL('../'+path,import.meta.url));
 const [img,registry,card]=await Promise.all([
  read('public/images/holistic-house/my-coach-motion/carmen-directory-456-v1.webp'),
  read('lib/coaching/coach-modules/carmen/public.mjs'),
  read('components/my-coach-editorial-card.jsx')
 ]);
 assert.equal(img.toString('ascii',8,12),'WEBP');
 assert.ok(img.length<50_000);
 assert.match(registry.toString(),/CARMEN_MEDIA_STAGED[\s\S]*directoryPortrait:[^,]*carmen-directory-456-v1\.webp/);
 assert.match(card.toString(),/compactPortrait\|\|preview\.portrait/);
 assert.match(card.toString(),/width=\{136\} height=\{152\} loading="lazy"/);
});

test('interaction-only modules are split without changing first-screen controls',async()=>{
 const src=await readFile(new URL('../components/my-coach-express-start.jsx',import.meta.url),'utf8');
 const catalog=await readFile(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8');
 assert.match(src,/dynamic\(\(\)=>import\('.\/reiki-join-dialog'\)[\s\S]*\{open&&<ReikiJoinDialog/);
 const primary=src.split('\n').find(line=>line.includes('data-my-coach-mira-talk>'));
 assert.match(primary??'',/<a\b[^\n]*href=\{target\} onClick=\{start\}[^\n]*data-my-coach-mira-talk>/);
 assert.match(src,/if\(event.defaultPrevented\|\|event.button!==0\|\|event.metaKey\|\|event.ctrlKey\|\|event.shiftKey\|\|event.altKey\)return/);
 assert.match(src,/event.preventDefault\(\)\s+if\(!busy\)void begin\(\{href:target\}\)/);
 assert.match(catalog,/dynamic\(\(\) => import\('.\/my-coach-communication-style'\)/);
});


test('contact links are loaded only after opening the existing people-card control',async()=>{
 const catalog=await readFile(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8');
 assert.doesNotMatch(catalog,/^import\b[^\n]*from ['"]\.\/mandatory-messenger-actions['"]/m);
 assert.match(catalog,/dynamic\(\s*\(\) => import\('\.\/mandatory-messenger-actions'\)\.then\(module => module\.MandatoryMessengerActions\),\s*\{ ssr: false \}/);
 assert.match(catalog,/aria-expanded=\{humanContactOpen\}\s+aria-controls="my-coach-human-andrey-channels"/);
 assert.match(catalog,/hidden=\{!humanContactOpen\}[\s\S]*\{humanContactOpen && <MyCoachMessengerActions locale=\{lang\} whatsappUrl=\{humanMessageUrl\}\s*telegramUrl=\{telegramEnquiryUrlFromWhatsApp\(humanMessageUrl\)\}\s*label=\{h.contactLabel\} compact \/>\}/);
});

test('only local public, optimized first-frame paths can become HTTP preload links',()=>{
 for(const src of ['//external.test/test.webp','/images/../bad.webp','/images/a.webp>','/images/a.webp?x=1','/images/original.png','/images/a.webp\r\nLink: bad']){
  assert.throws(()=>assertPublicMyCoachFirstFrame('',()=>frame({src})),/snapshot/);
 }
});

test('shared 404 recovery links need no client navigation bundle',async()=>{
 const page=await readFile(new URL('../app/not-found.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(page,/from ['"]next\/link['"]|<Link\b/);
 assert.match(page,/<a href=\{homePath\}>/);
 assert.match(page,/href=\{href\} lang=\{lang\}/);
});

test('public directory cards defer per-card observers and the presentation lookup',async()=>{
 const source=await readFile(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8');
 assert.match(source,/presentationActive\?stagedV8Presentation/);
 assert.match(source,/if\(!requestPoster\)return\s+const preference=window\.matchMedia/);
 assert.match(source,/if\(!requestPoster\)return\s+const onVisibility=/);
 assert.match(source,/if\(!requestPoster\)return\s+const node=containerRef\.current/);
 assert.ok(source.includes('[personaId,supported,sessionContext,context,requestPoster]'));
 assert.ok(source.includes("if(sessionContext||context==='greeting'){const rect=node.getBoundingClientRect()"));
});

test('dynamic and cached mobile entry use the same Mira background preload',async()=>{
 const [catalog,route]=await Promise.all(['components/my-coach-catalog.jsx','app/internal-public-html/[locale]/[page]/route.js'].map(path=>readFile(new URL('../'+path,import.meta.url),'utf8')));
 const poster='/images/holistic-house/my-coach-motion/mira-still.webp';
 assert.ok(catalog.includes(`const sharedBackdrop=selected.id==='mira'&&stillImage==='${poster}'`));
 assert.ok(catalog.includes("loading={sharedBackdrop?'eager':'lazy'}"));
 assert.ok(catalog.includes(`selected.id==='mira' && <link rel="preload" as="image" href="${poster}" media="(max-width: 540px)" fetchPriority="high"`));
 // The header arrives before viewport metadata. Only the exact Mira opening
 // gets the additional unconditional hint. The local browser gate checks both.
 const original='/images/holistic-house/my-coach-motion/mira-natural-calm-v2.webp';
 const first=`hints.unshift('<${poster}>; rel=preload; as="image"; fetchpriority="high"')`;
 assert.ok(route.includes(`if(src==='${original}'){\n    ${first}`));
 assert.equal(route.split(poster).length-1,1);
});

test('both editorial placements defer offscreen portraits and keep no-script images',async()=>{
 const [card,media]=await Promise.all(['my-coach-editorial-card','my-coach-motion-media'].map(name=>
  readFile(new URL('../components/'+name+'.jsx',import.meta.url),'utf8')));
 assert.ok(card.includes('observeDirectoryMedia(slot.current,()=>setVisible(true))'));
 assert.equal(card.split('const {slot,visible}=usePortraitSlot(portrait)').length-1,2);
 assert.equal(card.split('visible?image:<noscript>{image}</noscript>').length-1,2);
 assert.ok(media.includes('const requestedGroup=sessionContext&&sessionCamera?.persona===personaId?sessionCamera.group:null'));
});

test('canonical My Coach snapshot has a usable start link in its own language',()=>{
 for(const lang of ['en','ru','es']){
  const href='/'+lang+'/coaching/sessions?coach=mira&greetingProgram=clarity';
  assert.equal(assertPublicMyCoachFirstFrame('',()=>frame({href}),lang),'/images/mira.webp');
  for(const args of [{},{href,linkKind:'button'},{href:href.replace('coach=mira','coach=max')},{href:href.replace('/'+lang+'/','/xx/')}])
   assert.throws(()=>assertPublicMyCoachFirstFrame('',()=>frame(args),lang),/start link/);
 }
});
test('snapshot build passes the locale from its canonical public route',async()=>{
 const source=await readFile(new URL('../scripts/build-public-html-snapshots.mjs',import.meta.url),'utf8');
 assert.match(source,/heroSrc=assertPublicMyCoachFirstFrame\(html,parse,item.locale\)/);
});
