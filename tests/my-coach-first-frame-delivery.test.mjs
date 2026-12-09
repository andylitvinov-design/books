import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertPublicMyCoachFirstFrame} from '../lib/public-home-css-delivery.mjs';

function frame({eager=true, overlay=false, heading=true}={}) {
 const node=(tag,attrs={},children=[])=>{
  const out={tagName:tag,attrs:Object.entries(attrs).map(([name,value])=>({name,value})),childNodes:children};
  for(const child of children)child.parentNode=out;
  return out;
 };
 const portrait=node('img',{src:'/images/mira.webp',loading:eager?'eager':'lazy',fetchpriority:'high'});
 return node('body',{},[
  ...(overlay?[node('main',{class:'holistic-house-loading-scene_scene__cf8'})]:[]),
  node('main',{'data-my-coach-catalog':''},[
   ...(heading?[node('h1',{id:'my-coach-heading'})]:[]),
   node('span',{'data-coach-motion-context':'hero'},[portrait])
  ])
 ]);
}
test('snapshot can show the original first frame without route JavaScript',()=>{
 for(const lang of ['en','ru','es']) {
  assert.doesNotThrow(()=>assertPublicMyCoachFirstFrame(lang,()=>frame()));
 }
 for(const [,args] of Object.entries({overlay:{overlay:true},lazy:{eager:false},placeholder:{heading:false}}))
  assert.throws(()=>assertPublicMyCoachFirstFrame('',()=>frame(args)),/snapshot/);
});

test('large directory portrait is an independent static derivative with original fallback',async()=>{
 const read=path=>readFile(new URL('../'+path,import.meta.url));
 const [img,registry,card]=await Promise.all([
  read('public/images/holistic-house/my-coach-motion/carmen-directory-456-v1.webp'),
  read('lib/coaching/editorial-coach-previews.mjs'),
  read('components/my-coach-editorial-card.jsx')
 ]);
 assert.equal(img.toString('ascii',8,12),'WEBP');
 assert.ok(img.length<50_000);
 assert.match(registry.toString(),/CARMEN_REVIEW_MEDIA[\s\S]*carmen-directory-456-v1\.webp/);
 assert.match(card.toString(),/compactPortrait\|\|preview\.portrait/);
 assert.match(card.toString(),/width=\{136\} height=\{152\} loading="lazy"/);
});

test('interaction-only modules are split without changing first-screen controls',async()=>{
 const src=await readFile(new URL('../components/my-coach-express-start.jsx',import.meta.url),'utf8');
 const catalog=await readFile(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8');
 assert.match(src,/dynamic\(\(\)=>import\('.\/reiki-join-dialog'\)[\s\S]*\{open&&<ReikiJoinDialog/);
 assert.match(src,/<button type="button"[\s\S]*data-my-coach-mira-talk/);
 assert.match(catalog,/dynamic\(\(\) => import\('.\/my-coach-communication-style'\)/);
});


test('contact links are loaded only after opening the existing people-card control',async()=>{
 const catalog=await readFile(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8');
 assert.doesNotMatch(catalog,/^import\b[^\n]*from ['"]\.\/mandatory-messenger-actions['"]/m);
 assert.match(catalog,/dynamic\(\s*\(\) => import\('\.\/mandatory-messenger-actions'\)\.then\(module => module\.MandatoryMessengerActions\),\s*\{ ssr: false \}/);
 assert.match(catalog,/aria-expanded=\{humanContactOpen\}\s+aria-controls="my-coach-human-andrey-channels"/);
 assert.match(catalog,/hidden=\{!humanContactOpen\}[\s\S]*\{humanContactOpen && <MyCoachMessengerActions locale=\{lang\} whatsappUrl=\{humanMessageUrl\}\s*telegramUrl=\{telegramEnquiryUrlFromWhatsApp\(humanMessageUrl\)\}\s*label=\{h.contactLabel\} compact \/>\}/);
});
