import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
const dir=resolve(process.argv[2]||'artifacts/home-perf');
const metrics=(candidate,locale,pass)=>{
 const data=JSON.parse(readFileSync(join(dir,candidate+'-my-coach-'+locale+'-'+pass+'.json'),'utf8'));
 const audits=data.audits||{},lcp=audits['largest-contentful-paint']?.numericValue;
 const fcp=audits['first-contentful-paint']?.numericValue,cls=audits['cumulative-layout-shift']?.numericValue;
 const tbt=audits['total-blocking-time']?.numericValue,score=data.categories?.performance?.score;
 const breakdown=audits['lcp-breakdown-insight']?.details?.items||[];
 const element=breakdown.find(x=>x.type==='node')?.nodeLabel||null;
 const bytes=(audits['network-requests']?.details?.items||[]).reduce((n,x)=>n+(x.transferSize||0),0);
 return {candidate,locale,pass,score:score==null?null:Math.round(score*100),fcp,lcp,tbt,cls,bytes,lcpElement:element};
};
const rows=[];
for(const locale of ['en','ru','es'])for(let pass=1;pass<=2;pass++)rows.push(metrics('before',locale,pass),metrics('after',locale,pass));
console.log('## My Coach mobile Lighthouse 13.6 (local production builds, HTTP/2, simulated slow 4G)');
console.log('| Language | Pass | Base score | PR score | Base LCP ms | PR LCP ms | PR FCP ms | PR bytes | LCP element |');
console.log('|:--|--:|--:|--:|--:|--:|--:|--:|:--|');
for(const locale of ['en','ru','es'])for(let pass=1;pass<=2;pass++){
 const before=rows.find(x=>x.candidate==='before'&&x.locale===locale&&x.pass===pass);
 const after=rows.find(x=>x.candidate==='after'&&x.locale===locale&&x.pass===pass);
 console.log('| '+locale+' | '+pass+' | '+before.score+' | '+after.score+' | '+Math.round(before.lcp)+' | '+Math.round(after.lcp)+' | '+Math.round(after.fcp)+' | '+after.bytes+' | '+(after.lcpElement||'unknown')+' |');
}
const failures=rows.filter(x=>x.candidate==='after'&&(x.score<90||x.lcp>=2500||x.fcp>=1800||x.cls>=0.1||![x.score,x.lcp,x.fcp,x.cls].every(Number.isFinite)));
console.log('\nResult: '+(failures.length?'NOT ACCEPTED — '+failures.length+' measured candidate run(s) missed the owner thresholds.':'PASS — all six candidate runs meet score/FCP/LCP/CLS thresholds.'));
assert.equal(failures.length,0,'My Coach must meet all thresholds in two runs per EN/RU/ES route');
