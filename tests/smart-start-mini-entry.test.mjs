import test from 'node:test';
import {SMART_START_DESCRIPTOR,smartStartHistory,createSmartStart,smartStartCopy,smartStartInstruction,smartStartOffers,smartStartTransition} from '../lib/coaching/scenario-modules/smart-start.mjs';
function runCases(){
 const check=(v,label)=>{if(!v)throw Error("FAILED "+label);count++};let count=0;
 check(SMART_START_DESCRIPTOR.credits===0&&SMART_START_DESCRIPTOR.targetSeconds===90&&SMART_START_DESCRIPTOR.advisoryMinSeconds===60&&SMART_START_DESCRIPTOR.typicalMaxSeconds===120&&SMART_START_DESCRIPTOR.advisoryMaxSeconds===180,"free 1–2 minute target with 3-minute flexibility");
 for(const locale of ["ru","en","es"]){
 const opts={attemptId:"a1",coachId:"mira",locale,history:{verified:true,status:"available",coachId:"max",scenarioId:"clarity",date:"2026-12-12",sessionStatus:"completed"}};
 const s=createSmartStart(opts);const ev=(type,more={})=>({type,attemptId:"a1",...more});const send=(x,type,more={},now=100)=>smartStartTransition(x,ev(type,more),now);
 check(s.history.coachId==="max","history");check(smartStartCopy(locale).intent.length>10,"localized");check(smartStartInstruction(locale).includes(smartStartCopy(locale).intent),"prompt");
 check(send(s,"contact-answered",{})===s,"interim");
 check(smartStartInstruction(locale).includes("60–120 seconds"),"short prompt");
 check(smartStartInstruction(locale).includes("allow up to 180 seconds")&&smartStartInstruction(locale).includes("not a cutoff"),"flexible timing");
 check(smartStartInstruction(locale).includes("respect pauses, do not interrupt")&&smartStartInstruction(locale).includes("Never rush a reply"),"client-paced delivery");
 const fast=send(s,"contact-answered",{finalUserEvidence:true,intentVerified:true,intent:"goal"});check(fast.phase==="offer"&&fast.intent==="goal","verified combined answer");
 check(send(s,"contact-answered",{finalUserEvidence:true,intent:"goal"}).phase==="intent","unverified intent");
 check(send(s,"contact-answered",{intentVerified:true,intent:"goal"})===s,"no shortcut on partial evidence");
 check(send(s,"contact-answered",{finalUserEvidence:true,intentVerified:true,intent:"both"}).phase==="intent","ambiguous intent");
 const i=send(s,"contact-answered",{finalUserEvidence:true});check(i.phase==="intent","contact");
 check(send(i,"intent",{intent:"both",finalUserEvidence:true})===i,"unclear");
 const f=send(i,"intent",{intent:"relax",finalUserEvidence:true});check(f.phase==="offer","intent");
 const o={verified:true,admitted:true,attemptId:"a1",coachId:"mira",locale,scenarioId:"express-relax",release:"rel-v1",quoteId:"q1",credits:2,balance:3,durationSeconds:300,expiresAt:200,direction:"relax"};
 check(smartStartOffers(f,[{...o,scenarioId:"other"},{...o},{...o,coachId:"max"}],100)[0].scenarioId==="express-relax","ranking");
 check(send(f,"offer-verified",{offer:o})===f,"server authority");
 check(send(f,"offer-verified",{serverVerified:true,offer:{...o,balance:0}}).phase==="funding","insufficient");
 check(send(f,"offer-verified",{serverVerified:true,offer:{...o,credits:undefined}}).phase==="blocked","unknown");
 const c=send(f,"offer-verified",{serverVerified:true,offer:o});check(c.phase==="confirm","quote");
 const yes={finalUserEvidence:true,quoteId:"q1",scenarioId:"express-relax",release:"rel-v1",credits:2};
 check(send(c,"confirm",{...yes,finalUserEvidence:false})===c,"no interim");
 check(send(c,"confirm",{...yes,credits:3}).phase==="offer","changed quote");
 check(send(c,"confirm",yes,200).phase==="offer","expired quote");
 check(send(c,"decline",{finalUserEvidence:true}).phase==="offer","decline");
 const a=send(c,"confirm",yes);check(a.phase==="admitting","explicit consent");
 check(send(a,"confirm",yes)===a,"repeat confirmation");
 const receipt={serverVerified:true,quoteId:"q1",scenarioId:"express-relax",release:"rel-v1",coachId:"mira",ok:true,receiptId:"r1"};
 check(send(a,"admission-result",{...receipt,serverVerified:false})===a,"fake receipt");
 check(send(a,"admission-result",{...receipt,quoteId:"q2"})===a,"wrong receipt");
 const h=send(a,"admission-result",receipt);check(h.phase==="handed-off","actual receipt");
 check(send(h,"admission-result",receipt)===h,"terminal replay");
 check(send(a,"admission-result",{...receipt,ok:false}).phase==="blocked","failure");
 check(send(s,"stop",{finalUserEvidence:true}).phase==="closed","free close");
 }
 check(smartStartHistory({verified:true,status:"empty"}).status==="empty","empty");
 check(smartStartHistory({status:"empty"}).status==="unavailable","unverified");
 check(smartStartHistory({verified:true,status:"available",coachId:"max",scenarioId:"clarity",date:"2026-02-31",sessionStatus:"completed"}).status==="unavailable","bad date");
 return count;
}
test('Smart Start localized Director state, offer and final-evidence gates',()=>{if(runCases()!==97)throw Error('assertion count changed')});
