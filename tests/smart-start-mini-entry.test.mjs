import test from 'node:test';
import {COACH_CREDIT_TARIFF,coachCreditTariff,coachCreditMonthlyOffer,coachCreditLabel,coachCreditCourseLabel,applyCoachCreditCatalogPricing} from '../lib/coaching/coach-credit-tariff.mjs';
import {smartStartFullEntries,smartStartProgramTree,smartStartTreeInstruction} from '../lib/coaching/scenario-modules/smart-start-program-tree.mjs';
import {SMART_START_DESCRIPTOR,smartStartHistory,createSmartStart,smartStartCopy,smartStartInstruction,smartStartOffers,smartStartTransition,smartStartArchiveHistory,smartStartNavigationOptions,smartStartTextSelection} from '../lib/coaching/scenario-modules/smart-start.mjs';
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
   {id:"life-coaching",title:"Life",href:"/"+locale+"/my-coach/programs/basic-coaching?coach=mira",program:{id:"basic-coaching",amount:0,available:true}},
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
  check(find("express-coaching").kind===(locale==="es"?"written-analysis":"session")&&find("express-coaching").credits===0,"voice admission or explicit written option");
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

function runTariffTreeCases(){
 let count=0;const check=(v,label)=>{if(!v)throw Error("FAILED "+label);count++};
 check(COACH_CREDIT_TARIFF.creditsPerDollar===10&&COACH_CREDIT_TARIFF.settlementCurrency===null,"no currency assumption");
 check(coachCreditTariff("advanced-anti-stress","paid").credits===10&&coachCreditTariff("advanced-anti-stress","paid").regularCredits===25&&coachCreditTariff("advanced-anti-stress","paid").discountPercent===60,"relax discount");
 check(coachCreditTariff("dreams-coaching","paid").regularCredits===70&&coachCreditTariff("dreams-coaching","paid").discountPercent===86,"dreams discount");
 check(coachCreditTariff("new-paid","paid").credits===10,"new paid tariff automatic");
 check(coachCreditTariff("new-paid","free").credits===0&&coachCreditTariff("new-paid","unknown").credits===null,"free and unknown preserved");
 for(const locale of ["ru","en","es"]){
  const p=coachCreditMonthlyOffer(locale);check(p.credits===100&&p.referenceDollars===10&&p.discountedSessions===10&&!p.autoRenew,"monthly manual top-up");
  const route="/"+locale+"/my-coach/programs/";
  const publicProducts=[
   {id:"express-relax",title:"Express Relax",amount:0,available:true,count:7,durationMinutes:5,artId:"express-relax",price:"Free"},
   {id:"basic-coaching",title:"Life",amount:0,available:true,count:1,durationMinutes:20,price:"Free"},
   {id:"advanced-anti-stress",title:"Relax Pro",amount:20,available:false,count:8,durationMinutes:20,rows:[{id:"advanced_stress_01",title:"Ground"}],variants:[{id:"relaxed-style",title:"Relaxed Style",count:8,durationMinutes:30}]},
   {id:"dreams-coaching",title:"Dreams",amount:10,available:false,count:6,durationMinutes:20,rows:[{id:"dreams_01",title:"Dream"}]},
   {id:"bright-mind-coaching",title:"Bright Mind",amount:50,available:false,traditions:[{id:"tao",title:"Tao",status:"authored",count:4,durationMinutes:30,lessons:[{id:"bright_tao_01",title:"Center"}]},{id:"zen",title:"Zen",status:"planned",lessons:[]}]},
   {id:"personality-assessment",title:"Self",amount:0,available:true,count:16,artId:"self-discovery",price:"Free",rows:[{id:"self01",title:"Body",module:"Body and emotions"}]},
   {id:"future-paid",title:"Future",amount:1,available:false,count:1}
  ];
  const mk=(id,program)=>({id,title:program.title,program,art:program.artId,href:route+program.id+"?coach=mira",count:program.count,duration:program.durationMinutes+" min",status:program.available?null:"Held"});
  const entries=[mk("express-relax",publicProducts[0]),mk("life-coaching",publicProducts[1]),mk("advanced-anti-stress",publicProducts[2]),mk("dreams-coaching",publicProducts[3]),{id:"module_tarot_session_v1",title:"Tarot",priceLabel:"Free",duration:"20 min",sessions:[{id:"module_tarot_session_v1",title:"Tarot",href:"/"+locale+"/coaching/sessions?coach=mira&goalCourse=module_tarot_session_v1"}]}];
  const full=smartStartFullEntries(locale,entries,publicProducts,id=>route+id+"?coach=mira");
  check(full.length===8&&!full.some(e=>e.id==="basic-coaching"),"complete current tree without alias duplicate");
  const options=smartStartNavigationOptions({locale,coachId:"mira",entries:full,relaxHref:"/"+locale+"/coaching/sessions?coach=mira&expressRelax=mira",relaxDurationSeconds:300});
  const tree=smartStartProgramTree(locale,full,options),all=tree.flatMap(g=>g.programs),get=id=>all.find(p=>p.id===id);
  check(all.length===8&&tree.some(g=>g.id==="symbolic")&&tree.some(g=>g.id==="self"),"all programs grouped");
  check(get("advanced-anti-stress").tariff.credits===10&&get("advanced-anti-stress").sections.some(x=>x.id==="relaxed-style"&&x.durationMinutes===30),"Relax Pro variants");
  check(get("bright-mind-coaching").sections.length===2&&get("bright-mind-coaching").sections[1].status==="planned","Bright Mind modules and held distinction");
  check(get("personality-assessment").sections[0].title==="Body and emotions"&&get("personality-assessment").tariff.credits===0,"self discovery modules free");
  check(get("future-paid").tariff.credits===10&&get("future-paid").options.every(o=>!o.href&&o.credits===null),"future paid no premature admission");
  check(get("dreams-coaching").options[0].tariff.regularCredits===70&&!get("dreams-coaching").options[0].href,"tariff separate from admission");
  check(smartStartTreeInstruction(tree,locale).includes("bright_tao_01")&&smartStartInstruction(locale,tree).includes("module_tarot_session_v1"),"dynamic tree in prompt");
  check(coachCreditLabel(get("dreams-coaching").tariff,locale).includes("$1"),"localized price");
  check(coachCreditCourseLabel(get("dreams-coaching").tariff,6,locale).startsWith("60 ")&&coachCreditCourseLabel(get("dreams-coaching").tariff,6,locale).endsWith("$6"),"course total derives from per-session tariff");
  const priced=applyCoachCreditCatalogPricing(publicProducts[2],locale);check(priced.price.startsWith("80 ")&&priced.variants[0].price.endsWith("$8")&&priced.available===false&&priced.amount===20,"catalog price updates without payment or old numeric metadata changes");
  check(applyCoachCreditCatalogPricing(publicProducts[0],locale)===publicProducts[0],"free catalog unchanged");
 }
 return count;
}
test('Smart Start full registry tree, introductory credits and held payment boundary',()=>{if(runTariffTreeCases()!==44)throw Error('tariff/tree assertion count changed')});

function runTextSelectionCases(){
 let count=0;const check=(v,msg)=>{if(!v)throw Error("FAILED "+msg);count++};
 for(const [locale,relax,goal,all,name,negative] of [["ru","хочу отдохнуть","приблизиться к цели","все программы","Таро-сессия","не хочу отдохнуть"],["en","i want to relax","move toward a goal","all programs","Tarot Session","do not relax"],["es","quiero descansar","acercarme a una meta","todos los programas","Sesión de Tarot","no quiero descansar"]]){
  const options=[{id:"express-relax",title:"Express Relax",sessionId:null},{id:"module_tarot_session_v1",title:name,sessionId:"module_tarot_session_v1"},{id:"future-paid",title:"Future Pro",sessionId:null,href:null}];
  check(smartStartTextSelection(relax,locale,options)?.direction==="relax","rest direction");
  check(smartStartTextSelection(goal,locale,options)?.direction==="goal","goal direction");
  check(smartStartTextSelection(all,locale,options)?.direction==="all","all direction");
  check(smartStartTextSelection(name,locale,options)?.sessionId==="module_tarot_session_v1","localized exact service");
  check(smartStartTextSelection("Future Pro",locale,options)?.id==="future-paid","future/held choice remains inspectable");
  check(smartStartTextSelection("module_tarot_session_v1",locale,options)?.kind==="option","registry id");
  check(smartStartTextSelection(negative,locale,options)===null,"do not infer negative direction");
  check(smartStartTextSelection(name+"?",locale,options)===null,"question not a choice");
  check(smartStartTextSelection("yes",locale,options)===null,"no consent inference");
  check(smartStartTextSelection(name,locale,[...options,{id:"another",title:name,sessionId:null}])?.direction==="all","ambiguity asks choice");
 }
 return count;
}
test('Smart Start typed preference, no inference, consent or provider disclosure',()=>{if(runTextSelectionCases()!==30)throw Error('text selection assertion count changed')});

import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {getVisibleCoachPrograms} from '../lib/coach-program-comparison.mjs'
import {coachCourseMenuEntries} from '../lib/coaching/my-coach-course-menu.mjs'
import {coachCourseLaunchHref} from '../lib/coach-course-launch.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {expressRelaxSessionHref,expressRelaxExercisesHref} from '../lib/coaching/express-relax-completion.mjs'
import {expressSessionPractice} from '../lib/coaching/express-relax-practice.mjs'
import {pageAuthReturnPath} from '../lib/app/page-auth-continuation.mjs'
import {smartStartRankedOptions,smartStartLifeEntry} from '../lib/coaching/scenario-modules/smart-start.mjs'

function catalogue(locale,coachId,practiceOnly=false){
 const products=getVisibleCoachPrograms(locale).programs
 const entries=smartStartFullEntries(locale,coachCourseMenuEntries(locale,coachId,products),products,id=>coachCourseLaunchHref(locale,id,coachId))
 return smartStartNavigationOptions({locale,coachId,entries,relaxHref:expressRelaxSessionHref(locale,coachId),relaxDurationSeconds:practiceOnly?180:300,practiceOnly})
}
test('actual coach catalogue recommends an actionable matching format and preserves the selected coach through login',()=>{
 for(const [lang,both] of [['ru','и то и другое'],['en','both'],['es','ambas cosas']])for(const id of PUBLIC_COACH_PERSONA_IDS){
  const all=catalogue(lang,id)
  const goal=smartStartRankedOptions(all,'goal')[0]
  assert.equal(goal.id,'life-coaching')
  assert.equal(goal.kind,'session')
  const withoutLife=all.filter(row=>row.id!=='life-coaching')
  const fallback=smartStartRankedOptions(withoutLife,'goal').find(row=>row.href)
  assert.equal(fallback.id,withoutLife.some(row=>row.id==='express-coaching'&&row.href)?'express-coaching':'personality-assessment')
  const tarot=withoutLife.find(row=>row.sessionId==='module_tarot_session_v1'&&row.href)
  if(tarot)assert.equal(smartStartRankedOptions(withoutLife,'goal',tarot.sessionId)[0],tarot)
  assert.equal(pageAuthReturnPath(goal.href,'my-coach-action',lang),goal.href)
  const query=new URL(goal.href,'https://local.invalid').searchParams
  assert.ok(smartStartLifeEntry(query,id))
  assert.ok(!query.has('clarityDay')&&!query.has('courseRunId'))
  for(const bad of ['goalCourse=another','coach=other','start=life-coaching','greetingTopic=introductory','entry=written-chat','courseRunId=other']){
   assert.equal(smartStartLifeEntry(new URLSearchParams(query+'&'+bad),id),false)
  }
  assert.equal(smartStartTextSelection(both,lang,all).direction,'both')
  const rest=smartStartRankedOptions(all,'relax','module_tarot_session_v1').find(row=>row.href)
  assert.equal(rest?.href??null,expressRelaxSessionHref(lang,id)||'/'+lang+'/my-coach/programs/new-year-dream-session?coach='+id)
  const practice=smartStartRankedOptions(catalogue(lang,id,true),'relax').find(row=>row.href)
  assert.equal(practice?.href??null,expressRelaxExercisesHref(lang,id)||'/'+lang+'/my-coach/programs/new-year-dream-session?coach='+id)
  if(practice?.id==='express-relax'){
   assert.equal(practice.kind,'practice')
   assert.equal(expressSessionPractice(lang,id).durationSeconds,180)
   assert.match(practice.duration,/^3 /)
  }
  assert.equal(all.find(r=>r.id==='personality-assessment').href,'/'+lang+'/app/daybook/self-discovery?version=13')
  for(const item of all){
   if(item.status||item.tariff.access!=='free')assert.equal(item.href,null)
   if(item.kind==='guided-meditation'){
    assert.equal(item.credits,0)
    assert.equal(item.href,'/'+lang+'/my-coach/programs/'+item.id+'?coach='+id)
    assert.equal(pageAuthReturnPath(item.href,'my-coach-action',lang),item.href)
   }else if(item.href)assert.doesNotMatch(item.href,/my-coach\/programs|smart-start/)
   if(item.sessionId&&item.href)assert.equal(item.href,'/'+lang+'/coaching/sessions?coach='+id+'&goalCourse='+item.sessionId)
  }
  const analysis=all.find(row=>row.id==='express-coaching'&&row.href)
  if(analysis)assert.equal(smartStartRankedOptions(all,'goal',analysis.id)[0],analysis)
 }
})

test('actual confirmation dispatch requires a trusted tap, current account, exact free choice and no pending recovery',()=>{
 const gate=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
 const code=gate.slice(gate.indexOf(' function dismissSmartStart('),gate.indexOf(' // Keep discovery URLs separate'))
 const run=Function('scope','id','sessionId','trusted','with(scope){'+code+';return navigateSmartStart(id,sessionId,trusted)}')
 const invoke=(params,...args)=>{
  const visit={key:params.smartStartScope}
  return run({...params,smartStartScope:visit,smartStartVisit:{current:visit},card:{runId:null},allowNewLife:true,clarityLiveReady:true,resumeLookupReady:true,
    resumeError:false,ACTIVE_CLARITY_DIALOGUE_RELEASE:'measured',BASIC_GOAL_MEASURED_RELEASE:'measured',clarityCourseId:()=>params.selectedTopic,
    ANTI_STRESS_MINI_SESSION_ID:'mini',openNativeVoice:(program,topic,voice,handoff)=>{calls.push([program,topic,voice,typeof handoff]);return true}},...args)
 }
 const calls=[]
 const scope={smartStartAllowed:true,smartStartKey:'current',smartStartScope:'current',relaxBusy:false,resumeBusy:false,entryPending:false,
  entryRecoveryVisible:false,gate:{busy:false},chosen:{current:false},switching:{current:false},smartStartChoices:catalogue('ru','mira'),
  accountSaving:true,accountId:'owner',nativeOwnerPending:false,nativeOwner:false,quickLanding:true,primaryDisabled:false,launchIntent:{kind:'session'},
  clarityCourseDay:()=>1,selectedTopic:'clarity_day_1',mainEntry:{kind:'new'},nativeClarityEntry:true,clarityPreparationFailed:false,
  setSmartStartScope:()=>{},openRelax:(...args)=>calls.push(args),chooseSession:(...args)=>calls.push(args),router:{push:href=>calls.push(href)}}
 for(const block of [{entryPending:true},{entryRecoveryVisible:true},{chosen:{current:true}},{smartStartScope:'other'},{gate:{busy:true}},{switching:{current:true}}]){
  assert.equal(invoke({...scope,...block},'life-coaching',null,true),false)
 }
 assert.equal(invoke(scope,'advanced-anti-stress',null,true),false)
 assert.equal(invoke(scope,'life-coaching','stale-id',true),false)
 assert.equal(invoke(scope,'express-relax',null,false),false)
 assert.deepEqual(calls,[])
 assert.ok(invoke(scope,'life-coaching',null,true))
 assert.deepEqual(calls.pop(),['clarity_day_1',{smartStart:true,startVoice:false},scope.mainEntry])
 const course={...scope,quickLanding:false,greetingStarted:true}
 for(const block of [{greetingStarted:false},{primaryDisabled:true},{clarityPreparationFailed:true},{mainEntry:{kind:'resume'}}]){
  assert.equal(invoke({...course,...block},'life-coaching',null,true),false)
 }
 assert.deepEqual(calls,[])
 assert.ok(invoke(course,'life-coaching',null,true))
 assert.deepEqual(calls.pop(),['clarity_day_1',{smartStart:true,startVoice:false},course.mainEntry])
 assert.ok(invoke({...scope,nativeOwner:true},'express-relax',null,true))
 assert.deepEqual(calls.pop(),['anti-stress','mini',false,'symbol'])
 const guest={...scope,lang:'es',accountSaving:false,accountId:null,nativeOwner:false,smartStartChoices:catalogue('es','mira',true),
  gate:{busy:false,begin:request=>calls.push(request)},ANTI_STRESS_MINI_SESSION_ID:'mini'}
 assert.ok(invoke(guest,'express-relax',null,true))
 assert.deepEqual(calls.pop(),{id:'mini',locale:'es'})
 assert.ok(invoke({...guest,accountSaving:true,accountId:'owner'},'express-relax',null,true))
 assert.equal(calls.pop(),expressRelaxExercisesHref('es','mira'))
 assert.ok(invoke({...scope,accountSaving:false},'life-coaching',null,true))
 assert.match(calls.pop(),/^\/ru\/coaching\/sessions\?coach=mira&greetingProgram=clarity&start=life-coaching$/)
})

test('no ambiguous coach, fragment, wrong locale, wrong module or conflicting price can open a session',()=>{
 for(const locale of ['ru','en','es']){
  const root='/'+locale+'/coaching/sessions'
  const good=root+'?coach=mira&expressRelax=mira'
  const express={id:'express-relax',title:'Relax',program:{amount:0,available:true}}
  const check=(relaxHref,entry=express)=>smartStartNavigationOptions({locale,coachId:'mira',entries:[entry],relaxHref})[0]
  assert.equal(check(good).href,good)
  for(const href of [good+'&coach=max',root+'?coach=max&coach=mira&expressRelax=mira',good+'&coach=mira',good+'&%63oach=max',
   root+'?expressRelax=mira#x&coach=mira',root+'?coach=mira%20&expressRelax=mira',good+'&goalCourse=another',good+'#coach=max',
   '/'+locale+'/../en/coaching/sessions?coach=mira&expressRelax=mira','//other.invalid'+good,good.replace('expressRelax=mira','expressRelax=max'),
   good.replace('/'+locale+'/',locale==='en'?'/ru/':'/en/'),good+'&expressRelax=mira']){
    assert.equal(check(href).href,null)
    assert.equal(check(href).credits,null)
  }
  assert.equal(check(good,{...express,access:'paid'}).href,null)
  const lesson={id:'lesson',title:'Lesson',href:root+'?coach=mira&goalCourse=other'}
  assert.equal(check(null,{id:'course',title:'Test',priceLabel:'Free',sessions:[lesson]}).href,null)
 }
})

import {portraitCoachChatHref} from '../lib/coaching/scenario-modules/smart-start.mjs'
import {smartStartCatalog} from '../lib/coaching/smart-start-guide.mjs'

test('Caesar and every current RU/EN coach use the common free five-minute portrait and Smart Start route',()=>{
 for(const locale of ['ru','en','es'])for(const coachId of ['mira','max','harry','genie','alex','sofia','merlin','caesar']){
  const entry=coachCourseMenuEntries(locale,coachId,getVisibleCoachPrograms(locale).programs).find(e=>e.id==='express-relax')
  const relaxHref=expressRelaxSessionHref(locale,coachId)
  const args={locale,coachId,entry,relaxHref}
  const row=smartStartCatalog(locale,coachId,null,{nativeOwner:true}).choices.find(c=>c.id==='express-relax')
  if(locale!=='es'){
   const url=new URL(relaxHref,'https://example.test')
   assert.equal(url.pathname,'/'+locale+'/coaching/sessions')
   assert.equal(url.searchParams.get('coach'),coachId)
   assert.equal(url.searchParams.get('expressRelax'),coachId)
   assert.equal(url.searchParams.has('coachFormat'),false)
   assert.equal(row.href,relaxHref)
   assert.equal(row.credits,0)
   assert.equal(row.kind,'session')
   assert.match(row.duration,/^5 /)
  }else assert.equal(row.kind,'practice')
  assert.equal(portraitCoachChatHref(args),relaxHref)
  assert.equal(portraitCoachChatHref({...args,entry:{...entry,status:'Held'}}),null)
  assert.equal(portraitCoachChatHref({...args,entry:{...entry,access:'paid'}}),null)
  for(const wrong of ['/'+locale+'/coaching/sessions?coach='+coachId+'&coachFormat=express-relax',relaxHref+'&coach='+coachId,relaxHref+'&goalCourse=bad'])
   assert.equal(portraitCoachChatHref({...args,relaxHref:wrong}),null)
  const privateChoice=smartStartCatalog(locale,coachId,null,{nativeOwner:false}).choices.find(c=>c.id==='express-relax')
  assert.equal(privateChoice.href,expressRelaxExercisesHref(locale,coachId))
  if(coachId==='caesar')assert.equal(privateChoice.credits,null)
 }
 for(const [locale,coachId] of [['es','caesar'],['en','dion'],['ru','not-registered']]){
  const entry={id:'express-relax',title:'Relax',program:{amount:0,available:true}}
  assert.equal(portraitCoachChatHref({locale,coachId,entry,relaxHref:'/'+locale+'/coaching/sessions?coach='+coachId+'&expressRelax='+coachId}),null)
 }
})
