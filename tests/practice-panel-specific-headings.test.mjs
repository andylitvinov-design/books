import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const s=readFileSync(new URL('../components/app/practice-inner-navigation.jsx',import.meta.url),'utf8');
const words=s.slice(s.indexOf('const WORDS='),s.indexOf('const PANELS='));
const head=s.slice(s.indexOf(' const titles='),s.indexOf(' const count=',s.indexOf(' const titles=')));
const expected={en:['Marketing','Events','Express reports','CRM contacts'],ru:['Маркетинг','Мероприятия','Экспресс-отчёты','CRM · Контакты'],es:['Marketing','Eventos','Informes exprés','CRM · Contactos']};
for(const [lang,names] of Object.entries(expected))test(lang+' each panel names its actual purpose',()=>{
 const r=runInNewContext('(function(){'+words+'; const t=WORDS[locale];'+head+';return {titles,intros,t}})()',{locale:lang});
 const keys=['marketing','events','express-reports','crm'];
 assert.deepEqual(keys.map(k=>r.titles[k]),names);
 assert.equal(new Set(keys.map(k=>r.intros[k])).size,4);
 assert.ok(keys.every(k=>r.intros[k]!==r.intros.more));
});
test('legacy more route stays available but is not mislabeled as marketing',()=>{
 assert.match(s,/const PANELS=new Set\(\[[^\]]*'more'/);
 assert.match(s,/more:t.moreTitle/);
});
