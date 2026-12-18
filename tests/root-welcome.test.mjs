import test from 'node:test';
import assert from 'node:assert/strict';
import {rootWelcomeDocument} from '../lib/root-welcome-document.mjs';
import {resolveHomeEntry} from '../lib/home-entry-routing.mjs';
for(const locale of ['ru','en','es'])test(locale+' renders four main choices and covers all routes without JS or external resources',()=>{
 const html=rootWelcomeDocument(locale);assert.ok(Buffer.byteLength(html)<5000);assert.match(html,new RegExp('<html lang="'+locale+'">'));
 assert.doesNotMatch(html,/<script|<img|<iframe|<link|https?:/);
 const links=[...html.matchAll(/href="([^"]+)"/g)].map(([,url])=>url);
 assert.equal(links.length,18); assert.equal(new Set(links).size,18);
 for(const href of ['/my-coach','/tests','/practice','/academy','/services','/explore/energy','/explore/love','/explore/business','/library','/events','/pro','/holistic-support','/mytube'])assert.ok(links.includes('/'+locale+href));
 assert.equal((html.split('<details>')[0].match(/<li>/g)||[]).length,4);
 assert.match(html,/<details><summary>/);
});
test('old campaign URLs are kept, including repeated params, without making an external redirect',()=>{
 assert.deepEqual(resolveHomeEntry({lang:'ru',a:['a','b'],next:'https://example.test'}),{locale:'ru',redirectTo:'/ru/my-coach?lang=ru&a=a&a=b&next=https%3A%2F%2Fexample.test'});
 assert.deepEqual(resolveHomeEntry({welcome:'es'}),{locale:'es',redirectTo:null});
});
test('language and all-sections controls retain mobile hit areas and visible keyboard focus',()=>{
 const html=rootWelcomeDocument('ru');
 assert.match(html,/\.languages a\{[^}]*min-width:44px;min-height:44px/);
 assert.match(html,/summary\{[^}]*min-height:44px/);
 assert.match(html,/a:focus-visible,summary:focus-visible\{outline:3px/);
});

test('recognizable Holistic House mark is inline, hidden from duplicate announcements and never loaded from a URL',()=>{
 const html=rootWelcomeDocument('ru');
 assert.match(html,/<span class="brand"><svg[^>]*aria-hidden="true"[^>]*focusable="false"/);
 assert.match(html,/<\/svg>Holistic House<\/span>/);
 assert.doesNotMatch(html,/<image\b|<use\b|<svg[^>]*\s(?:href|src)=/);
});

