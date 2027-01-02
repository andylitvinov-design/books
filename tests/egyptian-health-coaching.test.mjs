import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ts from 'typescript';
import * as health from '../lib/egyptian-health-coaching.mjs';
import * as photos from '../lib/goal-channel-photos.mjs';
const require=createRequire(import.meta.url), read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const css=new Proxy({}, {get:(_,name)=>name});
const compile=(file,mocks)=>{
 const compiled=ts.transpileModule(read(file),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
 const exports={},module={exports};
 runInNewContext(compiled,{exports,module,require:id=>Object.hasOwn(mocks,id)?mocks[id]:require(id)});
 return module.exports;
};
const noop=()=>null,icon=()=>React.createElement('svg',{'aria-hidden':true});
const Landing=compile('components/egyptian-health-coaching.jsx',{
 react:React,'lucide-react':{Heart:icon,Leaf:icon,Sun:icon,Compass:icon,ShieldCheck:icon,Flame:icon,Gem:icon,Sparkles:icon},
 '@/components/app/profile-program-request':{default:()=>React.createElement('button',null,'Request details')},
 '@/lib/egyptian-health-coaching.mjs':health,'@/lib/goal-channel-photos.mjs':photos,
 './app/profile-goal-console.module.css':{default:css},'./goal-landing-sections.module.css':{default:css},'./egyptian-health-coaching.module.css':{default:css}
}).default;
test('v18 day sequence and 4/8-level structure complete across locales',()=>{
 assert.deepEqual(health.HEALTH_COACHING_CHANNELS,[['osiris'],['min'],['hathor'],['tefnut','maat'],['isis'],['amun-ra'],['horus'],['thoth','maat']]);
 assert.deepEqual(health.HEALTH_COACHING_LEVEL_IDS,['Ka','Ba','Ib','Khaibit','Sah','Hu','Ren','Sekhem']);
 for(const locale of ['ru','en','es']){
  const t=health.getHealthCoaching(locale),html=renderToStaticMarkup(React.createElement(Landing,{locale}));
  assert.equal(t.sessions.length,8);assert.equal(t.levels.length,8);assert.equal(t.package.length,4);
  assert.equal((html.match(/data-health-session=/g)||[]).length,8);
  assert.equal((html.match(/data-health-photo=/g)||[]).length,10);
  assert.ok(html.includes(t.pdfHref));
  assert.match(html,/data-health-coaching-landing/);
  assert.ok(t.notice.length>100);
  assert.ok(html.includes(t.phases[1]));
  assert.ok(!html.includes('data-goal-landing-screen'));
 }
});
test('download points at two existing PDFs, fallback explicitly labelled English',()=>{
 assert.equal(health.healthCoachingPdf('ru'),'/reports/egyptian-health-coaching/ru-v18.pdf');
 assert.equal(health.healthCoachingPdf('en'),'/reports/egyptian-health-coaching/en-v18.pdf');
 assert.equal(health.healthCoachingPdf('es'),health.healthCoachingPdf('en'));
 for(const locale of ['ru','en']){
   const pdf=readFileSync(new URL('../public'+health.healthCoachingPdf(locale),import.meta.url));
   assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
   assert.ok(pdf.length>100000);
 }
 assert.equal(health.getHealthCoaching('es').pdfLabel,'PDF (EN)');
});
test('route and metadata retain localized personal-goal navigation with isolated health content',()=>{
 const route=read('app/[locale]/business/page.tsx');
 assert.match(route,/const health = format === "advanced" && query\?\.tradition === "health"/);
 assert.match(route, /health \? <EgyptianHealthCoaching locale=\{locale\}\/>/);
 assert.match(route,/\{id:"health",label:getHealthCoaching\(locale\).tab\}/);
 assert.match(route,/canonical: healthCoachingHref\(locale\)/);
 assert.match(route,/languageLinks=\{languageLinks\}/);
 assert.match(read("components/site-navigation.tsx"),/if \(languageLinks\?\.\[next\]\) return languageLinks\[next\]/);
 assert.match(read("components/services-assist-quiz.tsx"),/languageLinks\?\.\[lang\] \?\?/);
 assert.match(route,/<StandalonePersonalGoalProgram locale=\{locale\} goalTradition=\{tradition\}\/>/);
 for(const lang of ['ru','en','es'])assert.equal(health.healthCoachingHref(lang),'/'+lang+'/business?tab=personal-goal&tradition=health');
 assert.ok(existsSync(new URL('../public/images/egyptian-health-coaching/tefnut.webp',import.meta.url)));
 assert.ok(existsSync(new URL('../public/images/egyptian-health-coaching/karnak.webp',import.meta.url)));
});
