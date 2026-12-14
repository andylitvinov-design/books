import test from 'node:test'
import assert from 'node:assert/strict'
import {webcrypto} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {METRICS,MODULES,COPY,ORG,CHECKINS,blankState,addWave,makeWave,recordStep,recordCheckin,toggleFocus,setGoal,steps,moduleProgress,frequency,compareFrequency,compareCheckin,planFor,personalReport,validateState,safeAggregate,orgDelta,orgReport,safeOrgSnapshot,validateOrgSnapshot,orgQuestionnaireText} from '../lib/app/professional-discovery.mjs'
import {encryptBackup,decryptBackup} from '../lib/app/professional-discovery-backup.mjs'
test('V2 stable independent localized 4/16/48/12/4 registry',()=>{
 assert.equal(MODULES.length,4);assert.equal(METRICS.length,16);assert.equal(ORG.length,12);assert.equal(CHECKINS.length,4)
 assert.equal(new Set(METRICS.flatMap(m=>m.activityIds)).size,48);assert.equal(new Set(ORG.map(m=>m.id)).size,12)
 for(const l of ['ru','en','es']){for(const m of METRICS){for(const k of ['title','question','employee','organization','reflection'])assert.ok(m[k][l])}for(const m of ORG){for(const k of ['title','question','action','kpi'])assert.ok(m[k][l])}assert.ok(COPY[l].privacy)}
 for(const m of MODULES){assert.equal(m.metricIds.length,4);assert.equal(steps(m).length,12)}
})
test('exact frequency, negative direction, missing and incomparable observations',()=>{
 const pos=METRICS[0],neg=METRICS[1];assert.equal(frequency(pos,{status:'measured',count:4,eligible:3}),null)
 assert.equal(frequency(pos,{status:'skip'}),null);assert.equal(frequency(pos,{status:'na'}),null)
 assert.equal(frequency(pos,{status:'measured',count:0,eligible:5}).band,'rare')
 assert.equal(frequency(neg,{status:'measured',count:0,eligible:5}).band,'often')
 assert.equal(frequency(pos,{status:'measured',count:1,eligible:2}).descriptive,true)
 let a=makeWave('2026-11-01'),b=makeWave('2026-11-08')
 a=recordStep(a,neg.id,'measurement',{status:'measured',count:4,eligible:5});b=recordStep(b,neg.id,'measurement',{status:'measured',count:2,eligible:5})
 assert.deepEqual(compareFrequency(neg,a,b,true),{delta:-40,beneficial:40})
 assert.equal(compareFrequency(neg,a,b,false),null);assert.equal(compareFrequency(neg,a,{...b,date:'2026-11-03'},true),null)
 b=recordStep(b,neg.id,'measurement',{status:'measured',count:0,eligible:2});assert.equal(compareFrequency(neg,a,b,true),null)
 a=recordCheckin(a,'tension',8);b=recordCheckin(b,'tension',3);assert.deepEqual(compareCheckin(CHECKINS[1],a,b,true),{delta:-5,beneficial:5})
})
test('progress, consented choice, focus limit, no aggregate personal grade',()=>{
 let w=makeWave('2026-11-01');const selectedModule=MODULES[2]
 assert.equal(moduleProgress(selectedModule,w).first,0)
 for(const {id,key} of steps(selectedModule))w=recordStep(w,id,key,key==='measurement'?{status:'skip'}:key==='barrier'?'unknown':'both')
 assert.equal(moduleProgress(selectedModule,w).reviewed,12);assert.equal(moduleProgress(MODULES[0],w).reviewed,0)
 for(const id of selectedModule.metricIds.slice(0,3))w=toggleFocus(w,id)
 assert.equal(w.focus.length,2);assert.equal(planFor(w,w.focus[0],'ru').days.length,7)
 w=recordStep(w,w.focus[0],'action','none');assert.equal(w.focus.length,1)
 const s={version:2,waves:[w]};assert.equal(validateState(s,'2026-12-10'),true);assert.equal(validateState({...s,employeeId:'x'},'2026-12-10'),false)
 assert.equal(addWave(s,w.date,'2026-12-10'),null);assert.equal(addWave(s,'2027-01-01','2026-12-10'),null)
 assert.match(personalReport(w,'ru'),/2026-11-08/)
})
test('aggregate only, suppression incl complementary cell, no change without explicit nonoverlap',()=>{
 assert.equal(safeAggregate(9,5).status,'suppressed');assert.equal(safeAggregate(20,18).status,'suppressed');assert.equal(safeAggregate(20,0).status,'suppressed')
 assert.equal(safeAggregate('','').status,'missing');assert.equal(safeAggregate(10,11).status,'missing')
 const a=safeAggregate(20,8),b=safeAggregate(20,12);assert.equal(a.percent,40);assert.equal(orgDelta(a,b,true,'2026-10-01','2026-10-29'),20)
 assert.equal(orgDelta(a,b,false,'2026-10-01','2026-10-29'),null);assert.equal(orgDelta(a,b,true,'2026-10-01','2026-10-20'),null)
 const report=orgReport({[ORG[0].id]:{bn:97,bp:96,ln:20,lp:12,owner:'manager',target:'65',due:'2026-12-20',status:'doing'}},'en')
 assert.doesNotMatch(report,/97|96/);assert.match(report,/60\.0% \(n=20\)/);assert.match(report,/Team manager/)
})
test('authenticated encryption backup, wrong password and tampering rejected',async()=>{
 let s=addWave(blankState(),'2026-11-01','2026-12-10');const pass='a long test passphrase'
 const text=await encryptBackup(s,pass,webcrypto);assert.doesNotMatch(text,/2026-11-01|waves/)
 assert.deepEqual(await decryptBackup(text,pass,webcrypto),s)
 await assert.rejects(()=>decryptBackup(text,'another long password',webcrypto))
 const p=JSON.parse(text);p.ciphertext=(p.ciphertext[0]==='a'?'b':'a')+p.ciphertext.slice(1)
 await assert.rejects(()=>decryptBackup(JSON.stringify(p),pass,webcrypto))
 assert.notEqual(await encryptBackup(s,pass,webcrypto),text)
})
test('separate surfaces, no account binding, tracking or raw responses',()=>{
 for(const file of ['professional-discovery.jsx','business-conditions.jsx']){
  const source=readFileSync(new URL('../components/'+file,import.meta.url),'utf8')
  assert.doesNotMatch(source,/\b(fetch|localStorage|sessionStorage|indexedDB|sendBeacon|postMessage)\s*[(.]/)
  assert.doesNotMatch(source,/<textarea|type=["']text["']/)
 }
 const employer=readFileSync(new URL('../components/business-conditions.jsx',import.meta.url),'utf8')
 assert.doesNotMatch(employer,/encryptBackup|decryptBackup|personalReport|METRICS/)
 const page=readFileSync(new URL('../app/[locale]/my-coach/programs/professional-discovery/page.jsx',import.meta.url),'utf8')
 assert.match(page,/\['en','ru','es'\]/);assert.match(page,/index:false/)
})

test('explicit personal target is bounded, exported and invalidated on remeasurement',()=>{
 let w=makeWave('2026-11-01'),id=METRICS[0].id;
 w=recordStep(w,id,'measurement',{status:'measured',eligible:5,count:2});w=recordStep(w,id,'action','employee');w=toggleFocus(w,id);
 assert.equal(setGoal(w,id,6),w);w=setGoal(w,id,4);assert.deepEqual(planFor(w,id,'en').target,{count:4,eligible:5});
 assert.match(personalReport(w,'en'),/Target at the same denominator: 4\/5/);
 w=recordStep(w,id,'measurement',{status:'measured',eligible:3,count:2});assert.equal(planFor(w,id,'en').target,null);
 assert.equal(validateState({version:2,waves:[w]},'2026-12-10'),true);
})
test('organization backup excludes suppressed cells, refuses unsafe imports and preserves actions',()=>{
 const id=ORG[0].id,value=safeOrgSnapshot({[id]:{bn:'97',bp:'96',ln:'20',lp:'12',owner:'manager',target:'65',due:'2026-12-20',status:'doing',kb:'12.5',kl:'8',employee:'private'}},'2026-10-01','2026-10-29');
 assert.equal(validateOrgSnapshot(value),true);assert.deepEqual(value.rows[id],{ln:20,lp:12,target:65,kb:12.5,kl:8,owner:'manager',due:'2026-12-20',status:'doing'});
 assert.equal(validateOrgSnapshot({...value,rows:{[id]:{bn:97,bp:96}}}),false);
 assert.equal(validateOrgSnapshot({...value,rows:{[id]:{employee:'name'}}}),false);
 assert.equal(validateOrgSnapshot({...value,rows:{[id]:{bn:'20',bp:'12'}}}),false);
 assert.equal(safeAggregate(true,0).status,'missing');
})

test('separate blank questionnaire has 12 questions, all locales, no private observations',()=>{
 for(const lang of ['ru','en','es']){
  const text=orgQuestionnaireText(lang);
  assert.equal(text.split('\n').filter(line=>/^\d+\. /.test(line)).length,12);
  for(const item of ORG)assert.ok(text.includes(item.question[lang]));
 }
})
