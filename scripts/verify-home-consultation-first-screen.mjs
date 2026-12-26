import {verifyMyCoachHome} from './verify-my-coach-home-entry.mjs'
// Real production-build first-screen acceptance for the owner-approved Samir homepage.
// Only synthetic text; no external chat providers, bookings or payments.
import assert from "node:assert/strict";
import {COACH_COURSE_IDS,coachCourseDefinition,coachCourseEntryHref} from "../lib/coaching/course-catalog.mjs";
import {coachCourseLaunchHref,getCoachCourseLaunch} from "../lib/coach-course-launch.mjs";
import {deepAntiStressCopy} from "../lib/coaching/deep-anti-stress-product.mjs";
import {expressRelaxCatalogCard,expressRelaxCatalogIds} from "../lib/coaching/express-relax-catalog.mjs";
import {expressRelaxSessionHref} from "../lib/coaching/express-relax-completion.mjs";
const homeProgramIds=[...COACH_COURSE_IDS,"psychosomatics","reiki"];
const detailHref=(locale,id)=>id==="reiki"?"/"+locale+"/programs/reiki":coachCourseLaunchHref(locale,id);
import { createRequire } from "node:module";
import { mkdir,writeFile } from "node:fs/promises";
const require=createRequire(import.meta.url);
const {chromium,webkit}=require(process.env.HH_PLAYWRIGHT_PACKAGE||"playwright");
const origin=process.env.HH_PUBLIC_QA_ORIGIN||"http://127.0.0.1:3100";
if(!/^http:\/\/(?:127\.0\.0\.1|localhost):\d+$/.test(origin))throw new Error("Local-only Samir QA");
const output="artifacts/home-first-screen";await mkdir(output,{recursive:true});
const evidence=[];
// Real React interactions, synthetic MediaRecorder and intercepted transcription.
// These tests never open a real microphone or call a speech provider.
async function installDictationMock(page){
 await page.addInitScript(()=>{
  const stats={opened:0,closed:0,started:0,stopped:0};
  window.__hhDictationQA=stats;
  Object.defineProperty(navigator,"mediaDevices",{configurable:true,value:{getUserMedia:async()=>{
   stats.opened++;
   let stopped=false;
   const stream=new MediaStream();
   Object.defineProperty(stream,"getTracks",{value:()=>[{stop(){if(!stopped){stopped=true;stats.closed++;}}}]});
   return stream;
  }}});
  class FakeRecorder{
   static isTypeSupported(type){return type==="audio/mp4";}
   constructor(){this.state="inactive";this.mimeType="audio/mp4";}
   start(){stats.started++;this.state="recording";}
   stop(){
    stats.stopped++;this.state="inactive";
    setTimeout(()=>{
     this.ondataavailable?.({data:new Blob(["synthetic-local-qa-audio"],{type:"audio/mp4"})});
     this.onstop?.();
    },30);
   }
  }
  Object.defineProperty(window,"MediaRecorder",{configurable:true,value:FakeRecorder});
 });
 const calls={count:0};
 await page.route("**/api/holistic-support/audio-storyboard",async route=>{
  calls.count++;
  assert.equal(route.request().method(),"POST");
  assert.match(route.request().headers()["content-type"]||"",/multipart\/form-data/);
  await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({version:"hh-audio-dictation-v1",text:"Я хочу больше денег",charged:false,locallyStored:false})});
 });
 return calls;
}
async function verifyDictation(page,form,marker,calls,baseText,instant=false){
 const input=form.locator("textarea");
 const mic=form.locator(marker);
 const panel=form.locator("[data-hh-dictation-active]");
 const phase=form.locator('[data-hh-dictation-phase="recording"]');
 await mic.waitFor({state:"visible",timeout:30000});
 await form.locator(marker+'[data-hh-dictation-ready="true"]:not([disabled])').waitFor({state:"visible",timeout:30000});
 await page.bringToFront();
 await input.fill(baseText);
 await input.blur();
 await page.evaluate(()=>window.scrollTo(0,0));
 const initialCalls=calls.count;
 let agentTurns=0;
 await mic.click();
 try{await phase.waitFor({state:"visible",timeout:10000});}catch(error){
  console.error("dictation first click diagnostic",await page.evaluate(()=>({fixture:window.__hhDictationQA,hidden:document.hidden,phase:document.querySelector("[data-hh-dictation-phase]")?.getAttribute("data-hh-dictation-phase"),alert:document.querySelector("[data-hh-dictation-active] [role=alert]")?.textContent,button:document.querySelector("[data-hh-composer-dictation-mic]")?.outerHTML})));
  throw error;
 }
 assert.equal(await input.isVisible(),false,"dictation replaces composer input");
 assert.equal(calls.count,initialCalls,"no speech upload before confirm");
 await panel.getByRole("button",{name:"Отменить",exact:true}).click();
 await mic.waitFor({state:"visible"});
 assert.equal(calls.count,initialCalls,"cancel never transmits audio");
 assert.equal(await input.inputValue(),baseText,"cancel preserves draft");
 await mic.click();
 await phase.waitFor({state:"visible",timeout:10000});
 const sendLabel=instant?"Отправить голосовое сообщение":"Распознать запись";
 assert.equal(await panel.getByRole("button",{name:sendLabel,exact:true}).isEnabled(),true);
 if(instant){
  await page.route("**/api/holistic-agent/turn",route=>{
   agentTurns++;
   return route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({reply:"Тестовый ответ без внешней модели.",recommendations:[]})});
  });
  await panel.getByRole("button",{name:"Остановить запись",exact:true}).click();
  await form.locator('[data-hh-dictation-phase="ready"]').waitFor({state:"visible"});
  assert.equal(calls.count,initialCalls,"stop alone does not upload");
 }
 await panel.getByRole("button",{name:sendLabel,exact:true}).click();
 try{await mic.waitFor({state:"visible",timeout:15000});}catch(error){
  console.error("dictation confirm diagnostic",JSON.stringify({requests:calls.count-initialCalls,...await form.evaluate(root=>({phase:root.querySelector("[data-hh-dictation-phase]")?.getAttribute("data-hh-dictation-phase"),alert:root.querySelector("[data-hh-dictation-active] [role=alert]")?.textContent,fixture:window.__hhDictationQA,hidden:document.hidden}))}));
  throw error;
 }
 assert.equal(calls.count,initialCalls+1,"one explicit recording upload");
 if(instant){
  await page.getByText(baseText+" Я хочу больше денег",{exact:true}).waitFor({state:"visible",timeout:15000});
  assert.equal(await input.inputValue(),"","speech is sent to chat, not staged in composer");
  const readyMic=form.locator(marker+'[data-hh-dictation-ready="true"]:not([disabled])');
  async function holdMic(){
   await readyMic.waitFor({state:"visible",timeout:15000});
   await readyMic.scrollIntoViewIfNeeded();
   const box=await readyMic.boundingBox();
   assert.ok(box,"microphone has a real pointer target");
   const x=box.x+box.width/2,y=box.y+box.height/2;
   await page.mouse.move(x,y);
   await page.mouse.down();
   await phase.waitFor({state:"visible",timeout:10000});
   await page.getByText("Отпустите для отправки",{exact:true}).waitFor({state:"visible"});
   // Keep the pointer down long enough to cross the explicit hold threshold.
   await page.waitForTimeout(400);
   return {x,y};
  }
  const p=await holdMic();
  await page.mouse.move(p.x-100,p.y,{steps:5});
  await page.getByText("Отпустите для отмены",{exact:true}).waitFor({state:"visible"});
  await page.mouse.up();
  await readyMic.waitFor({state:"visible"});
  assert.equal(calls.count,initialCalls+1,"slide-to-cancel sends nothing");
  const turnsBeforeGoal=agentTurns;
  await holdMic();
  await page.mouse.up();
  await mic.waitFor({state:"visible",timeout:15000});
  assert.equal(calls.count,initialCalls+2,"hold release uploads exactly once");
  // The standalone dictated goal enters Wave. Sending the recording and
  // choosing a new guest coaching conversation are separate user decisions.
  const recovery=page.locator("[data-hh-wave-recovery]");
  await recovery.waitFor({state:"visible",timeout:15000});
  assert.equal(agentTurns,turnsBeforeGoal,"no model turn before the guest chooses to start");
  await recovery.getByRole("button",{name:"Начать без истории",exact:true}).click();
  await recovery.waitFor({state:"hidden"});
  await page.getByText("Я хочу больше денег",{exact:true}).waitFor({state:"visible",timeout:15000});
  assert.equal(await page.getByText("Я хочу больше денег",{exact:true}).count(),1,"the goal is not duplicated after consent");
  await page.getByText("Что сейчас важнее для достижения цели?",{exact:false}).waitFor({state:"visible"});
  assert.equal(calls.count,initialCalls+2,"starting the goal conversation does not upload the recording again");
  assert.equal(await input.inputValue(),"","hold release auto-sends without confirmation");
 }else assert.equal(await input.inputValue(),baseText+" Я хочу больше денег","home transcription remains editable");
 const stats=await page.evaluate(()=>window.__hhDictationQA);
 assert.equal(stats.opened,stats.closed,"all synthetic microphone tracks released");
 assert.ok(stats.opened>=2,"cancel and confirm each acquired microphone");
 assert.equal(stats.started,stats.opened,"recorder really started after each successful acquisition");
}

for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
  for(const [locale,path] of [["en","/"],["ru","/ru"],["es","/es"]]){
   for(const width of [320,354,390,430]){
    const page=await browser.newPage({viewport:{width,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:"reduce",serviceWorkers:"block"});
    const name=engine.name()+":"+locale+":"+width;const errors=[];
    page.on("pageerror",e=>errors.push(e.message.slice(0,200)));
    page.on("console",m=>{if(m.type()==="error")errors.push((m.text()+" @ "+(m.location().url||page.url())).slice(0,500))});
    try{
     const dictationCalls=locale==="ru"&&width===390?await installDictationMock(page):null;
     const response=await page.goto(origin+path,{waitUntil:"domcontentloaded",timeout:60000});
     assert.equal(response?.status(),200,name);
     await verifyMyCoachHome(page,locale,{checkPortraits:true});
     if(width===320){
      const guest=await page.evaluate(async()=>{const res=await fetch('/api/app/my-coach/catalog-preferences',{cache:'no-store',credentials:'same-origin'});return {status:res.status,cache:res.headers.get('cache-control'),body:await res.json()}});
      assert.equal(guest.status,200,name+': public catalog preferences available even without private app config');
      assert.match(guest.cache,/private.*no-store/);
      assert.deepEqual(guest.body,{guest:true},name+': guest marker contains no account data');
     }
     const dock=page.locator("[data-hh-unified-dock]");
     await dock.waitFor({state:"visible",timeout:30000});
     assert.deepEqual(await dock.locator("[data-unified-dock-item]").evaluateAll(xs=>xs.map(x=>x.getAttribute("data-unified-dock-item"))),
       ["business","services","coach","chats","practice","tests","profile"],name+": seven dock targets");
     assert.equal(await dock.locator('[data-unified-dock-item="coach"]').getAttribute('aria-current'),'page');
     assert.deepEqual(errors,[],name+": no script errors");
     evidence.push({engine:engine.name(),locale,width,myCoachHome:true});
     if(engine===webkit&&width===390)await page.screenshot({path:output+"/my-coach-"+locale+"-webkit-390.png",fullPage:false});
     if(width===390){
      for(const id of homeProgramIds){
       await page.goto(origin+detailHref(locale,id),{waitUntil:'domcontentloaded',timeout:60000});
       await page.waitForURL(origin+detailHref(locale,id));
       if(id==="reiki"){
        const overview=page.locator('[data-public-program="reiki"]');
        await overview.waitFor({state:"visible"});
        assert.equal(await overview.locator("[data-program-session]").count(),5,name+": Reiki weeks");
        assert.equal(await overview.locator("[data-reiki-start-free]").count(),1,name+": Reiki start");
       }else if(id==="express-relax"){
        const overview=page.locator('[data-express-relax-course]');
        await overview.waitFor({state:"visible"});
        assert.equal(await overview.locator("h1").innerText(),({en:"Express Relax",ru:"Экспресс-релакс",es:"Relax exprés"})[locale],name+": "+id+" localized landing title");
        const lessons=overview.locator("[data-express-relax-coach]");
        const expectedCoachIds=expressRelaxCatalogIds(locale);
        assert.ok(expectedCoachIds.length>0,name+": active Express catalogue");
        assert.equal(expectedCoachIds.includes("caesar"),locale!=="es",name+": Caesar guided release admission");
        assert.equal(await lessons.count(),expectedCoachIds.length,name+": Express lessons for the locale");
        assert.deepEqual(await lessons.evaluateAll(rows=>rows.map(row=>row.dataset.expressRelaxCoach)),expectedCoachIds,name+": coach order");
        for(const coachId of expectedCoachIds){
         const lesson=overview.locator('[data-express-relax-coach="'+coachId+'"]');
         const method=expressRelaxCatalogCard(coachId,locale)?.methodId;
         const href=expressRelaxSessionHref(locale,coachId);
         assert.ok(method&&href,name+": published method and entry for "+coachId);
         assert.equal(await lesson.getAttribute("data-express-relax-method"),method,name+": Express method for "+coachId);
         assert.equal(await lesson.getByRole("link").getAttribute("href"),href,name+": Express activity for "+coachId);
         if(coachId==="caesar")assert.equal(method,"releasing-control",name+": Caesar method");
        }
       }else if(id==="self-discovery"){
        // The V14.1 curriculum retains the existing version=13 course URLs.
        const overview=page.locator('[data-coach-course-launch="personality-assessment"]');
        await overview.waitFor({state:"visible"});
        assert.equal(await overview.locator("[data-course-module]").count(),4,name+": four modules");
        assert.equal(await overview.locator("[data-assessment-v13-lesson]").count(),16,name+": sixteen lessons");
        const first=overview.locator('[data-course-module="1"]');
        const lesson=first.locator('[data-assessment-v13-lesson="1"]');
        assert.equal(await first.locator('[data-assessment-v13-lesson]').count(),4,name+': four lesson rows in the first module');
        const programme=overview.locator('[data-course-session-details]');
        assert.equal(await programme.locator('details').count(),4,name+': only modules may disclose content');
        assert.equal(await programme.locator('[data-assessment-v13-test]').count(),0,name+': no individual test rows');
        assert.equal(await programme.locator('[data-assessment-v13-lesson] summary').count(),0,name+': no nested lesson disclosure');
        assert.deepEqual(await programme.locator('[data-course-module]').evaluateAll(groups=>groups.map(group=>group.open)),[false,false,false,false],name+": all four modules start collapsed");
        assert.equal(await lesson.isVisible(),false,name+": first lesson stays hidden until selected");
        await first.locator(':scope > summary').click();
        await lesson.waitFor({state:'visible'});
        assert.equal(await first.evaluate(el=>el.open),true);
        assert.equal(await lesson.getByRole('link').getAttribute('href'),'/'+locale+'/app/daybook/self-discovery?version=13&lesson=1',name+': preserve canonical V13 first lesson');
        await first.locator(':scope > summary').click();
        await lesson.waitFor({state:'hidden'});
        assert.equal(await first.evaluate(el=>el.open),false);
        if(locale==='ru'){
         assert.equal(await overview.locator('[data-assessment-v13-first-start]').getAttribute('href'),'/ru/app/daybook/self-discovery/wellbeing',name+': separate native wellbeing practice remains available');
        }
        const headerStart=overview.locator("[data-course-landing-start]");
        assert.equal(await headerStart.count(),1,name+": marked header action");
        const startLabel=(await headerStart.innerText()).trim();
        assert.equal((await overview.locator("h1").innerText()).trim(),{en:"Self-discovery",ru:"Самопознание",es:"Autoconocimiento"}[locale],name+": localized course name");
        const facts=overview.locator("[data-assessment-v13-about]");
        assert.equal(await facts.getAttribute("data-assessment-version"),"personality-assessment-v14.1",name+": accurate course version");
        assert.deepEqual(await facts.locator("strong").allTextContents(),["4","16","56"],name+": planned modules, lessons and methods");
        const hub="/"+locale+"/app/daybook/self-discovery?version=13";
        const lessonLinks=await programme.locator("[data-assessment-v13-lesson] a").evaluateAll(links=>links.map(a=>a.getAttribute("href")));
        assert.deepEqual(lessonLinks,Array.from({length:16},(_,i)=>hub+"&lesson="+(i+1)),name+": preserve all lesson destinations");
        assert.equal(await overview.locator('a[href*="tab=results"]').getAttribute("href"),hub+"&tab=results",name+": results for this curriculum");
        assert.equal(startLabel,{en:"Start free",ru:"Начать бесплатно",es:"Empezar gratis"}[locale],name+": approved localized enrollment action");
        const starts=overview.getByRole("link",{name:startLabel,exact:true});
        assert.equal(await starts.count(),2,name+": two primary actions");
        for(const start of await starts.all())assert.equal(await start.getAttribute("href"),"/"+locale+"/app/daybook/self-discovery?version=13",name+": existing protected V13 hub");
        assert.equal(await overview.locator('[data-assessment-v13-hub]').getAttribute('href'),"/"+locale+"/app/daybook/self-discovery?version=13");
       }else{
        const overview=page.locator('[data-coach-course-launch="'+id+'"]');
        await overview.waitFor({state:"visible"});
        const {course}=getCoachCourseLaunch(locale,id);
        assert.equal(await overview.locator("h1").innerText(),course.title,name+": "+id+" title");
        if(id==="anti-stress"){
         const plan=overview.locator("[data-deep-antistress-session-plan]");
         await plan.waitFor({state:"visible"});
         const cards=plan.locator(":scope > li");
         const deep=deepAntiStressCopy(locale);
         assert.equal(await cards.count(),3,name+": authored Deep sessions");
         assert.deepEqual(await cards.evaluateAll(nodes=>nodes.map(node=>node.id)),["course-session-deep-1","course-session-deep-2","course-session-deep-3"],name+": Deep session order");
         assert.deepEqual(await cards.locator("h3").allTextContents(),deep.sessions.map(session=>session.title),name+": localized Deep session titles");
         const minuteLabel=locale==="ru"?"15 мин":"15 min";
         for(let i=0;i<deep.sessions.length;i++){
          const card=cards.nth(i),session=deep.sessions[i];
          assert.equal(await card.getByText(minuteLabel,{exact:true}).count(),1,name+": Deep duration "+(i+1));
          for(const content of [session.question,session.description,session.result])assert.equal(await card.getByText(content,{exact:true}).count(),1,name+": Deep authored content");
         }
         const actions=overview.getByRole("link",{name:deep.start,exact:true});
         assert.equal(await actions.count(),2,name+": Deep Daybook actions");
         for(const action of await actions.all())assert.equal(await action.getAttribute("href"),coachCourseEntryHref(locale,id),name+": Deep Daybook route");
        }else if(id==="anti-stress-skills"){
         // The catalogue deliberately has no fixed live session count for the 14 self-paced OPORA lessons.
         const lessons=overview.locator("[data-course-session-details] li");
         assert.equal(await lessons.count(),14,name+": fourteen self-guided OPORA lessons");
         assert.deepEqual(await lessons.evaluateAll(nodes=>nodes.map(node=>node.id)),Array.from({length:14},(_,index)=>"course-session-day-"+(index+1)),name+": OPORA lesson order");
        }else assert.equal(await overview.locator("[data-course-session-details] li").count(),course.previewOnly?course.rows.length:coachCourseDefinition(id).sessionCount??0,name+": "+id+" authored sessions");
        const start=overview.locator("[data-course-greeting-start], [data-course-self-guided]");
        if(course.previewOnly){
         assert.equal(course.rows.length,7,name+": seven preview sessions");
         assert.equal(await start.count(),0,name+": preview has no enrollment action");
        }else{
         assert.equal(await start.count(),1,name+": "+id+" primary action");
         assert.equal(await start.getAttribute("href"),coachCourseEntryHref(locale,id),name+": "+id+" activity");
        }
       }
       assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1,name+": "+id+" no overflow");
      }
     }
     if(dictationCalls){
      await page.goto(origin+"/ru/app/messages?section=ai",{waitUntil:"domcontentloaded",timeout:60000});
      const form=page.locator("[data-hh-ai-chat-composer]");
      await verifyDictation(page,form,"[data-hh-conversation-mic]",dictationCalls,"Моя цель",true);
      assert.equal(new URL(page.url()).pathname,"/ru/app/messages","dictation alone stays in chat");
      assert.equal(await form.locator("[data-hh-ai-voice-consent]").count(),0,"no old continuous-mode consent gate");
      evidence.push({engine:engine.name(),locale,width,manualDictation:true,cancel:true,confirmed:true,requests:dictationCalls.count});
     }
    }finally{await page.close()}
   }
  }
 }finally{await browser.close()}
}
await writeFile(output+"/samir-first-screen-results.json",JSON.stringify(evidence,null,2));
console.log("My Coach Home Chromium/WebKit first-screen PASS",evidence.length);
