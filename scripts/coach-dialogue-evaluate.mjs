/** Offline capture review only: no requests, model calls, client records or automatic scores. */
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {COACH_DIALOGUE_GOLD_VERSION,COACH_DIALOGUE_GOLD_CASES} from '../tests/fixtures/coach-dialogue-gold-cases.mjs';
import {observeCoachDialogueQuality,coachDeliveryFeedback} from '../lib/personal-coaching/coach-quality-rubric.mjs';
const cases=new Map(COACH_DIALOGUE_GOLD_CASES.map(c=>[c.id,c]));
const arms=['A','B'],modalities=['text','voice'];
const keys=(r,allowed)=>r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).every(k=>allowed.includes(k));
const fail=()=>{throw Error('INVALID_SYNTHETIC_DIALOGUE_CAPTURE')};
export function syntheticDialogueManifest(){
 return {version:COACH_DIALOGUE_GOLD_VERSION,syntheticOnly:true,cases:COACH_DIALOGUE_GOLD_CASES,semanticReview:'not_assessed',liveVerified:false};
}
export function evaluateSyntheticDialogueCaptures(input){
 if(!keys(input,['version','syntheticOnly','captures'])||input.version!==COACH_DIALOGUE_GOLD_VERSION||input.syntheticOnly!==true||!Array.isArray(input.captures)||input.captures.length>96)fail();
 const seen=new Set(),revisions=new Map(),results=[];
 for(const r of input.captures){
  if(!keys(r,['caseId','arm','modality','status','revision','pairs']))fail();
  const c=cases.get(r.caseId);
  if(!c||!arms.includes(r.arm)||!modalities.includes(r.modality)||!['complete','partial','unavailable'].includes(r.status)||typeof r.revision!=='string'||!(/^[A-Za-z0-9._:-]{1,100}$/u.test(r.revision))||!Array.isArray(r.pairs)||r.pairs.length>c.clientTurns.length)fail();
  const k=[r.arm,r.modality,c.id].join(':');
  if(seen.has(k))fail();seen.add(k);
  // One blind revision per arm and modality throughout both scenario splits.
  const binding=r.arm+':'+r.modality;
  if(revisions.has(binding)&&revisions.get(binding)!==r.revision)fail();
  revisions.set(binding,r.revision);
  if(r.status==='complete'&&r.pairs.length!==c.clientTurns.length||r.status==='partial'&&(r.pairs.length<1||r.pairs.length===c.clientTurns.length)||r.status==='unavailable'&&r.pairs.length!==0)fail();
  const turns=[];
  for(let i=0;i<r.pairs.length;i++){
   const p=r.pairs[i];
   if(!keys(p,['client','coach'])||p.client!==c.clientTurns[i]||typeof p.coach!=='string'||!p.coach.trim()||p.coach.length>4000)fail();
   turns.push({role:'user',content:p.client},{role:'assistant',content:p.coach});
  }
  const q=observeCoachDialogueQuality(turns);
  let questionOnlyStreaks=0,genericAcknowledgments=0;
  for(let i=2;i<=turns.length;i+=2){
   const f=coachDeliveryFeedback(turns.slice(0,i)).flags;
   if(f.includes('question_only_streak'))questionOnlyStreaks++;
   if(f.includes('generic_acknowledgment'))genericAcknowledgments++;
  }
  results.push({caseId:c.id,personaId:c.personaId,locale:c.locale,split:c.split,arm:r.arm,modality:r.modality,revision:r.revision,status:r.status,expectedPairs:c.clientTurns.length,observedPairs:q.eligiblePairs,possibleMultipleQuestions:q.questionOverload.length,possibleRepeatedQuestions:q.possibleRepeatedQuestions.length,questionOnlyStreaks,genericAcknowledgments,semanticReview:'not_assessed',audioVerified:false});
 }
 const coverage=[];
 for(const modality of modalities)for(const split of ['development','holdout']){
  const expected=COACH_DIALOGUE_GOLD_CASES.filter(c=>c.split===split).length;
  const complete=arm=>results.filter(r=>r.modality===modality&&r.split===split&&r.arm===arm&&r.status==='complete').map(r=>r.caseId);
  const a=complete('A'),b=complete('B'),matched=a.filter(id=>b.includes(id));
  const revisionA=revisions.get('A:'+modality)??null,revisionB=revisions.get('B:'+modality)??null;
  const comparisonKind=!revisionA||!revisionB?'unavailable':revisionA===revisionB?'same_revision_repeatability':'distinct_revisions';
  const fields=['possibleMultipleQuestions','possibleRepeatedQuestions','questionOnlyStreaks','genericAcknowledgments'];
  const totals=arm=>{
   const selected=results.filter(r=>r.modality===modality&&r.split===split&&r.arm===arm&&r.status==='complete'&&matched.includes(r.caseId));
   const pairs=selected.reduce((s,r)=>s+r.observedPairs,0);
   return {pairs,counts:Object.fromEntries(fields.map(f=>[f,selected.reduce((s,r)=>s+r[f],0)]))};
  };
  const left=totals('A'),right=totals('B');
  const matchedObservations=matched.length&&left.pairs>0&&left.pairs===right.pairs?{A:left,B:right,deltaCountsBminusA:Object.fromEntries(fields.map(f=>[f,right.counts[f]-left.counts[f]]))}:null;
  coverage.push({modality,split,expectedCasesPerArm:expected,completeA:a.length,completeB:b.length,matchedComplete:matched.length,revisionA,revisionB,comparisonKind,matchedObservations});
 }
 return {version:COACH_DIALOGUE_GOLD_VERSION,syntheticOnly:true,captures:results,coverage,semanticReview:'not_assessed',liveVerified:false,automaticPromotion:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const args=process.argv.slice(2);
  if(args.length===0||args.length===1&&args[0]==='--manifest')process.stdout.write(JSON.stringify(syntheticDialogueManifest(),null,2)+'\n');
  else if(args.length===3&&args[0]==='--synthetic-only'&&args[1]==='--input'){
   const data=readFileSync(args[2]);
   if(data.length>8*1024*1024)fail();
   process.stdout.write(JSON.stringify(evaluateSyntheticDialogueCaptures(JSON.parse(data.toString('utf8'))),null,2)+'\n');
  }else fail();
 }catch{process.stderr.write('Invalid synthetic dialogue capture or invocation.\n');process.exitCode=1;}
}
