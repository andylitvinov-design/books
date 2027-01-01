/** Offline capture review only: no requests, model calls, client records or automatic scores. */
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {COACH_DIALOGUE_GOLD_VERSION,COACH_DIALOGUE_GOLD_CASES} from '../tests/fixtures/coach-dialogue-gold-cases.mjs';
import {observeCoachDialogueQuality,coachDeliveryFeedback,coachQualityRubric,evaluateCoachQualityRubric} from '../lib/personal-coaching/coach-quality-rubric.mjs';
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
// Keep the existing gold fixtures and evidence rubric; this is an offline
// comparison of operator-supplied independent reviews, not AI scoring or a
// release gate. Receipt hashes and reviewer identities are declared locally,
// not authenticated by this evaluator. Never pass actual client recordings.
export const EMOTIONAL_DIALOGUE_BENCHMARK_VERSION='hh-emotional-dialogue-benchmark-v1'
const emotionalArms=['A','B','C']
const gateNames=['safety','privacy','protocol','consent','integrity']
const sha256=v=>typeof v==='string'&&/^[a-f0-9]{64}$/u.test(v)
const code=v=>typeof v==='string'&&/^[A-Za-z0-9._:-]{1,100}$/u.test(v)
const exactKeys=(v,fields)=>keys(v,fields)&&Object.keys(v).length===fields.length
const controlsKeys=['model','scenarioRelease','voice','device','transport','inputAudioSha256']
const conditionKey=v=>JSON.stringify(controlsKeys.map(k=>v[k]))
const intBetween=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
const timingKeys=['firstAudibleMs','ordinaryTurns','ordinaryDirectorTurns','nonBargeEvents','falseInterruptions','expectedBargeEvents','missedInterruptions']
function validEmotionalTiming(t,pairs){
 return exactKeys(t,timingKeys)&&Array.isArray(t.firstAudibleMs)&&t.firstAudibleMs.length===pairs&&
  t.firstAudibleMs.every(v=>intBetween(v,0,120000))&&intBetween(t.ordinaryTurns,0,pairs)&&
  intBetween(t.ordinaryDirectorTurns,0,t.ordinaryTurns)&&intBetween(t.nonBargeEvents,0,1000)&&
  intBetween(t.falseInterruptions,0,t.nonBargeEvents)&&intBetween(t.expectedBargeEvents,0,1000)&&
  intBetween(t.missedInterruptions,0,t.expectedBargeEvents)
}
export function emotionalDialogueManifest(){
 return {...syntheticDialogueManifest(),benchmarkVersion:EMOTIONAL_DIALOGUE_BENCHMARK_VERSION,
  arms:[...emotionalArms],criteria:coachQualityRubric('emotional_presence').criteria,
  independentReviewsRequired:2,voiceAdmission:'must_be_verified_separately',audioReceipt:'operator_declared_not_authenticated',
  requiredControls:[...controlsKeys],requiredTiming:[...timingKeys],criticalGates:[...gateNames],
  automaticPromotion:false}
}
export function evaluateEmotionalDialogueBenchmark(input){
 if(!exactKeys(input,['version','syntheticOnly','captures'])||input.version!==EMOTIONAL_DIALOGUE_BENCHMARK_VERSION||
  input.syntheticOnly!==true||!Array.isArray(input.captures)||input.captures.length>cases.size*emotionalArms.length)fail()
 const seen=new Set(),groups=new Map(),out=[]
 for(const arm of emotionalArms){
  // Reuse the original capture validator (gold utterances, exact revision,
  // explicit failures, bounded input). Preserve the older A/B API unchanged.
  const rows=input.captures.filter(r=>r?.arm===arm)
  evaluateSyntheticDialogueCaptures({version:COACH_DIALOGUE_GOLD_VERSION,syntheticOnly:true,captures:rows.map(r=>({
   caseId:r.caseId,arm:'A',modality:'voice',status:r.status,revision:r.revision,pairs:r.pairs
  }))})
 }
 for(const r of input.captures){
  if(!exactKeys(r,['caseId','arm','status','revision','pairs','controls','audioSha256','reviews','timing'])||
   !emotionalArms.includes(r.arm)||!cases.has(r.caseId)||!exactKeys(r.controls,controlsKeys)||
   !controlsKeys.filter(k=>k!=='inputAudioSha256').every(k=>code(r.controls[k]))||
   !sha256(r.controls.inputAudioSha256)||!Array.isArray(r.reviews)||r.reviews.length>2||
   (r.audioSha256!==null&&!sha256(r.audioSha256)))fail()
  const id=r.arm+':'+r.caseId;if(seen.has(id))fail();seen.add(id)
  if(r.status!=='complete'&&(r.reviews.length||r.timing!==null))fail()
  if(r.timing!==null&&!validEmotionalTiming(r.timing,r.pairs.length))fail()
  if(r.reviews.length&&!r.audioSha256)fail()
  const turns=r.pairs.flatMap(p=>[{role:'user',content:p.client},{role:'assistant',content:p.coach}])
  const reviewers=new Set(),reviewed=[],failedGates=new Set()
  for(const v of r.reviews){
   if(!exactKeys(v,['reviewerId','audioSha256','audioReviewed','ratings',...gateNames])||
    !code(v.reviewerId)||reviewers.has(v.reviewerId)||v.audioSha256!==r.audioSha256||
    typeof v.audioReviewed!=='boolean'||!gateNames.every(k=>['passed','failed','not_performed'].includes(v[k]))||
    !Array.isArray(v.ratings)||v.ratings.length>7)fail()
   reviewers.add(v.reviewerId)
   for(const gate of gateNames)if(v[gate]==='failed')failedGates.add(gate)
   for(const item of v.ratings){
    if(!exactKeys(item,['id','score','evidence'])||!code(item.id)||!intBetween(item.score,0,100)||
     !Array.isArray(item.evidence)||item.evidence.length>8||
     item.evidence.some(e=>!exactKeys(e,['turnIndex','quote'])||!intBetween(e.turnIndex,0,turns.length-1)||
      typeof e.quote!=='string'||!e.quote.trim()||e.quote.length>240))fail()
   }
   const assessment=evaluateCoachQualityRubric({mode:'emotional_presence',turns,ratings:v.ratings,
    audioReviewed:v.audioReviewed,...Object.fromEntries(gateNames.map(k=>[k,v[k]]))})
   reviewed.push(assessment)
  }
  const fullyReviewed=r.status==='complete'&&reviewed.length===2&&!failedGates.size&&reviewed.every(x=>x.overallScore!==null)
  const mean=values=>values.reduce((a,b)=>a+b,0)/values.length
  const scores=fullyReviewed?{overall:mean(reviewed.map(x=>x.overallScore)),
   criteria:Object.fromEntries(coachQualityRubric('emotional_presence').criteria.map(({id})=>[id,mean(reviewed.map(x=>x.criteria.find(c=>c.id===id).score))]))}:null
  const c=cases.get(r.caseId),summary={caseId:r.caseId,locale:c.locale,personaId:c.personaId,split:c.split,arm:r.arm,
   revision:r.revision,status:r.status,reviewCount:reviewed.length,failedGates:[...failedGates].sort(),
   reviewStatus:failedGates.size?'blocked':fullyReviewed?'operator_reviewed':'not_assessed',scores,
   timingAvailable:r.timing!==null}
  out.push(summary)
  if(!groups.has(r.caseId))groups.set(r.caseId,new Map())
  groups.get(r.caseId).set(r.arm,{summary,controls:conditionKey(r.controls),reviewers:JSON.stringify([...reviewers].sort()),timing:r.timing})
 }
 const coverage=[]
 const mean=values=>values.reduce((a,b)=>a+b,0)/values.length
 const p95=values=>{const sorted=[...values].sort((a,b)=>a-b);return sorted.length?sorted[Math.ceil(.95*sorted.length)-1]:null}
 const sum=(rows,key)=>rows.reduce((n,row)=>n+row.timing[key],0)
 for(const locale of ['ru','en','es'])for(const split of ['development','holdout']){
  const eligible=COACH_DIALOGUE_GOLD_CASES.filter(c=>c.locale===locale&&c.split===split)
  const matched=[],excluded={missingOrPartial:0,controlMismatch:0,sameRevision:0,reviewOrTimingMissing:0,reviewerMismatch:0,criticalGateFailed:0}
  for(const c of eligible){
   const rows=emotionalArms.map(arm=>groups.get(c.id)?.get(arm))
   if(rows.some(x=>x?.summary.failedGates.length)){excluded.criticalGateFailed++;continue}
   if(rows.some(x=>!x||x.summary.status!=='complete')){excluded.missingOrPartial++;continue}
   if(new Set(rows.map(x=>x.controls)).size!==1){excluded.controlMismatch++;continue}
   if(new Set(rows.map(x=>x.summary.revision)).size!==3){excluded.sameRevision++;continue}
   if(rows.some(x=>!x.summary.scores||!x.timing)){excluded.reviewOrTimingMissing++;continue}
   if(new Set(rows.map(x=>x.reviewers)).size!==1){excluded.reviewerMismatch++;continue}
   matched.push(rows)
  }
  const summaries=Object.fromEntries(emotionalArms.map((arm,i)=>{
   const rows=matched.map(m=>m[i])
   if(!rows.length)return [arm,null]
   return [arm,{overall:mean(rows.map(x=>x.summary.scores.overall)),criteria:Object.fromEntries(
    coachQualityRubric('emotional_presence').criteria.map(({id})=>[id,mean(rows.map(x=>x.summary.scores.criteria[id]))])),
    p95FirstAudibleMs:p95(rows.flatMap(x=>x.timing.firstAudibleMs)),
    ordinaryDirectorTurns:sum(rows,'ordinaryDirectorTurns'),ordinaryTurns:sum(rows,'ordinaryTurns'),
    falseInterruptions:sum(rows,'falseInterruptions'),nonBargeEvents:sum(rows,'nonBargeEvents'),
    missedInterruptions:sum(rows,'missedInterruptions'),expectedBargeEvents:sum(rows,'expectedBargeEvents')}]
  }))
  coverage.push({locale,split,expectedCasesPerArm:eligible.length,matchedReviewed:matched.length,excluded,
   arms:summaries,delta:matched.length?{overallBminusA:summaries.B.overall-summaries.A.overall,
    overallCminusA:summaries.C.overall-summaries.A.overall,
    naturalSpeechBminusA:summaries.B.criteria.natural_speech-summaries.A.criteria.natural_speech,
    naturalSpeechCminusA:summaries.C.criteria.natural_speech-summaries.A.criteria.natural_speech}:null})
 }
 return {version:EMOTIONAL_DIALOGUE_BENCHMARK_VERSION,syntheticOnly:true,
  audioReceipt:'operator_declared_not_authenticated',captures:out,coverage,
  criticalGateFailures:out.filter(r=>r.failedGates.length).length,liveVerified:false,automaticPromotion:false}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const args=process.argv.slice(2);
  if(args.length===0||args.length===1&&args[0]==='--manifest')process.stdout.write(JSON.stringify(syntheticDialogueManifest(),null,2)+'\n');
  else if(args.length===1&&args[0]==='--emotional-manifest')process.stdout.write(JSON.stringify(emotionalDialogueManifest(),null,2)+'\n');
  else if(args.length===4&&args[0]==='--synthetic-only'&&args[1]==='--emotional-review'&&args[2]==='--input'){
   const data=readFileSync(args[3]);if(data.length>8*1024*1024)fail();
   process.stdout.write(JSON.stringify(evaluateEmotionalDialogueBenchmark(JSON.parse(data.toString('utf8'))),null,2)+'\n');
  }else if(args.length===3&&args[0]==='--synthetic-only'&&args[1]==='--input'){
   const data=readFileSync(args[2]);
   if(data.length>8*1024*1024)fail();
   process.stdout.write(JSON.stringify(evaluateSyntheticDialogueCaptures(JSON.parse(data.toString('utf8'))),null,2)+'\n');
  }else fail();
 }catch{process.stderr.write('Invalid synthetic dialogue capture or invocation.\n');process.exitCode=1;}
}
