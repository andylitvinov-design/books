import test from 'node:test';
import {SMART_START_DESCRIPTOR,smartStartHistory,createSmartStart,smartStartCopy,smartStartInstruction,smartStartOffers,smartStartTransition,smartStartArchiveHistory,smartStartNavigationOptions} from '../lib/coaching/scenario-modules/smart-start.mjs';
function runCases(){
 const check=(v,label)=>{if(!v)throw Error("FAILED "+label);count++};let count=0;
 check(SMART_START_DESCRIPTOR.credits===0&&SMART_START_DESCRIPTOR.targetSeconds===90&&SMART_START_DESCRIPTOR.advisoryMinSeconds===60&&SMART_START_DESCRIPTOR.typicalMaxSeconds===120&&SMART_START_DESCRIPTOR.advisoryMaxSeconds===180,"free 1–2 minute target with 3-minute flexibility");
 for(const locale of ["ru","en","es"]){
 const opts={attemptId:"a1",coachId:"mira",locale,history:{verified:true,status:"available",coachId:"max",scenarioId:"clarity",date:"2026-12-12",sessionStatus:"completed"}};
 const s=createSmartStart(opts);const ev=(type,more={})=>({type,attemptId:"a1",...more});const send=(x,type,more={},now=100)=>smartStartTransition(x,ev(type,more),now);
 check(s.history.coachId==="max","history");check(smartStartCopy(locale).intent.length>10,"localized");check(smartStartInstruction(locale).includes(smartStartCopy(locale).intent),"prompt");
 check(s.phase==="intent"&&s.intent===null,"start directly at session choice");
 check(SMART_START_DESCRIPTOR.purpose==="session-selection"&&!!SMART_START_DESCRIPTOR.subtitle[locale],"selection descriptor");
 check(!Object.hasOwn(smartStartCopy(locale),"contact"),"no mood question");
 check(send(s,"contact-answered",{finalUserEvidence:true})===s,"no required contact stage");
 check(send(s,"intent",{intent:"relax"})===s,"no interim direction");
 check(smartStartInstruction(locale).includes("60–120 seconds"),"short prompt");
 check(smartStartInstruction(locale).includes("allow up to 180 seconds")&&smartStartInstruction(locale).includes("not a cutoff"),"flexible timing");
 check(smartStartInstruction(locale).includes("respect pauses, do not interrupt")&&smartStartInstruction(locale).includes("Never rush a reply"),"client-paced delivery");
 check(smartStartInstruction(locale).includes("immediately ask the session-choice question")&&smartStartInstruction(locale).includes("Do not routinely ask how they feel"),"choice-first prompt");
 check(send(s,"intent",{intent:"both",finalUserEvidence:true})===s,"unclear");
 const f=send(s,"intent",{intent:"relax",finalUserEvidence:true});check(f.phase==="offer","intent");
 const direct={scenarioId:"tarot-session",scenarioVerified:true,finalUserEvidence:true};
 const named=send(s,"select-scenario",direct);check(named.phase==="offer"&&named.preferredScenarioId==="tarot-session"&&named.intent===null,"direct explicit service choice");
 check(send(s,"select-scenario",{...direct,scenarioVerified:false})===s,"unverified service");
 check(send(s,"select-scenario",{...direct,finalUserEvidence:false})===s,"partial service evidence");
 check(send(s,"select-scenario",{...direct,scenarioId:"smart-start"})===s,"no recursive entry");
 check(send(createSmartStart({...opts,history:null}),"intent",{intent:"goal",finalUserEvidence:true}).phase==="offer","history unavailable does not block selection");
 const o={verified:true,admitted:true,attemptId:"a1",coachId:"mira",locale,scenarioId:"express-relax",release:"rel-v1",quoteId:"q1",credits:2,balance:3,durationSeconds:300,expiresAt:200,direction:"relax"};
 check(smartStartOffers(f,[{...o,scenarioId:"other"},{...o},{...o,coachId:"max"}],100)[0].scenarioId==="express-relax","ranking");
 const namedOffer={...o,scenarioId:"tarot-session",direction:"symbolic",quoteId:"q2"};
 check(smartStartOffers(named,[o,namedOffer],100).length===1&&smartStartOffers(named,[o,namedOffer],100)[0].scenarioId==="tarot-session","exact dynamic direct selection");
 check(send(named,"offer-verified",{serverVerified:true,offer:o}).phase==="blocked","cannot substitute another service");
 const namedConfirm=send(named,"offer-verified",{serverVerified:true,offer:namedOffer});check(namedConfirm.phase==="confirm","direct service still requires confirmation");
 check(send(namedConfirm,"select-scenario",{...direct,scenarioId:"other"}).offer===null,"new selection invalidates quote");
 check(send(namedConfirm,"change",{finalUserEvidence:true}).preferredScenarioId===null,"change clears named selection");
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
test('Smart Start localized Director state, offer and final-evidence gates',()=>{if(runCases()!==127)throw Error('assertion count changed')});

function runNavigationCases(){
 let count=0;const check=(v,label)=>{if(!v)throw Error("FAILED "+label);count++};
 const history=smartStartArchiveHistory({allowed:true,reviewed:{provenance:"client_reviewed_dialogue",personaId:"max",courseSessionId:"clarity_day_1",completedAt:"2026-12-12T12:00:00Z",goal:"never disclose"}});
 check(history.verified&&history.coachId==="max"&&history.date==="2026-12-12"&&history.sessionStatus==="completed"&&!Object.hasOwn(history,"goal"),"minimal reviewed history");
 check(smartStartArchiveHistory({allowed:false,reviewed:history}).status==="unavailable","disabled memory");
 check(smartStartArchiveHistory({allowed:true,blocked:true,reviewed:history}).status==="unavailable","correction barrier");
 check(smartStartArchiveHistory({allowed:true}).status==="empty","verified empty archive");
 check(smartStartArchiveHistory({allowed:true,reviewed:history,draft:{personaId:"mira",courseSessionId:"anti_stress_mini",startedAt:"2026-12-13T12:00:00Z"},newerDraft:true}).sessionStatus==="unfinished","newer draft");
 for(const locale of ["ru","en","es"]){
  const route="/"+locale+"/coaching/sessions?coach=mira",free=({ru:"Бесплатно",en:"Free",es:"Gratis"})[locale];
  const entries=[
   {id:"express-relax",title:"Relax",art:"express-relax",href:route,program:{amount:0,available:true},duration:"5 min"},
   {id:"express-coaching",title:"Analysis",href:"/"+locale+"/coaching/intake?express=1&coach=mira",priceLabel:free},
   {id:"life-coaching",title:"Life",href:route,program:{amount:0,available:true}},
   {id:"paid",title:"Pro",art:"anti-stress",href:route,program:{amount:20,available:false},status:"Held"},
   {id:"new-module",title:"New",priceLabel:free,sessions:[{id:"lesson-1",title:"One",href:route+"&goalCourse=lesson-1"},{id:"lesson-2",title:"Two",href:route+"&goalCourse=lesson-2"}]},
   {id:"wrong-coach",title:"Wrong",href:"/"+locale+"/coaching/sessions?coach=max",program:{amount:0,available:true}},
   {id:"external",title:"External",href:"https://example.org/?coach=mira",program:{amount:0,available:true}},
   {id:"unknown",title:"Unknown",href:route},
   {id:"smart-start",title:"Loop",href:route,program:{amount:0,available:true}}
  ];
  const opts={locale,coachId:"mira",entries,relaxHref:route+"&expressRelax=mira",relaxDurationSeconds:300};
  const rows=smartStartNavigationOptions(opts),find=id=>rows.find(row=>row.id===id);
  check(rows.length===9,"dynamic flattened registry");
  check(find("express-relax").credits===0&&find("express-relax").href.endsWith("&expressRelax=mira"),"exact same coach relax route");
  check(find("express-coaching").kind==="written-analysis"&&find("express-coaching").credits===0,"truthful intake");
  check(find("paid").credits===null&&find("paid").href===null,"no invented tariff or payment");
  check(find("wrong-coach").href===null&&find("external").href===null&&find("unknown").href===null,"unsafe or unknown route blocked");
  check(!find("smart-start"),"no recursion");
  check(rows.filter(row=>row.id==="new-module").length===2,"new module auto projected");
  check(smartStartNavigationOptions({...opts,direction:"relax"})[0].id==="express-relax","rest default");
  check(smartStartNavigationOptions({...opts,direction:"goal",contextScenarioId:"life-coaching"})[0].id==="life-coaching","context precedence");
  check(smartStartNavigationOptions({...opts,relaxHref:null}).find(row=>row.id==="express-relax").credits===null,"unsupported coach blocked");
 }
 return count;
}
test('Smart Start account-scoped history and free catalogue navigation projection',()=>{if(runNavigationCases()!==35)throw Error('navigation assertion count changed')});
