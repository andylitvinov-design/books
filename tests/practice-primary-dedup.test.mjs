import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../components/app/practice-workspace.jsx',import.meta.url),'utf8');
const primary=s.split('data-practice-simple-nav')[1].split('</nav>')[0];
const secondary=s.split('data-practice-more-tools')[1].split('</details>')[0];
test('six existing primary destinations are retained in order',()=>{
  assert.equal((primary.match(/<button type="button"/g)||[]).length,6);
  const routes=['/app/messages','choosePanel(\'clients\')','choosePanel(\'services\')','openMaterialsPanel(\'articles\')',"choosePanel(isOwner?'marketing':'analytics')","choosePanel('profile')"];
  assert.deepEqual(routes.map(x=>primary.indexOf(x)).sort((a,b)=>a-b),routes.map(x=>primary.indexOf(x)));
  routes.forEach(x=>assert.ok(primary.includes(x)));
});
test('secondary menu no longer duplicates primary navigation or express quick action',()=>{
  for(const panel of ['clients','services','materials','marketing','profile','express-reports'])assert.ok(!secondary.includes("choosePanel('"+panel+"')"),panel);
});
test('secondary reports, CRM, events and requests are not lost',()=>{
  for(const x of ["choosePanel('crm')","choosePanel('events')","openOwner('reportGeneral')","openOwner('reports')","openOwner('payment')","choosePanel('requests')"])assert.ok(secondary.includes(x),x);
  assert.match(secondary,/{isOwner&&<PracticeTile Icon={ReceiptText}/);
  assert.match(secondary,/{isOwner&&<PracticeTile Icon={UsersRound}/);
});
test('legacy more deep link and contextual tools remain',()=>{
  assert.match(s,/activePanel==='more'/);
  assert.match(s,/data-practice-client-tools/);
  assert.match(s,/data-practice-service-tools/);
  assert.match(s,/data-practice-material-tools/);
});
