// Real production-build first-screen acceptance for the owner-approved Samir homepage.
// Only synthetic text; no external chat providers, bookings or payments.
import assert from "node:assert/strict";
import {COACH_COURSE_IDS,coachCourseTitle,coachCourseDefinition,coachCourseDetailsHref,coachCourseEntryHref} from "../lib/coaching/course-catalog.mjs";
const homeProgramIds=[...COACH_COURSE_IDS,"reiki"];
const detailHref=(locale,id)=>id==="reiki"?"/"+locale+"/programs/reiki":coachCourseDetailsHref(locale,id);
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
  await page.route("**/api/holistic-agent/turn",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({reply:"Тестовый ответ без внешней модели.",recommendations:[]})}));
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
  await holdMic();
  await page.mouse.up();
  await mic.waitFor({state:"visible",timeout:15000});
  assert.equal(calls.count,initialCalls+2,"hold release uploads exactly once");
  await page.getByText("Я хочу больше денег",{exact:true}).waitFor({state:"visible",timeout:15000});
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
    page.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,200))});
    try{
     const dictationCalls=locale==="ru"&&width===390?await installDictationMock(page):null;
     const response=await page.goto(origin+path,{waitUntil:"domcontentloaded",timeout:60000});
     assert.equal(response?.status(),200,name);
     const root=page.locator("[data-home-dialogue-entry]");
     await root.waitFor({state:"visible",timeout:30000});
     await page.locator('[data-home-dialogue-entry][data-home-interactive="true"]').waitFor({state:"visible",timeout:20000});
     const head=root.locator("[data-home-dialogue-header]");
     assert.equal((await head.locator("h1").innerText()).trim(),"Holistic House",name);
     assert.equal(await root.locator('[data-home-mode-button]').count(),0,name+": no audience tabs");
     assert.equal(await root.locator("[data-home-intent-form]").count(),1,name+": one composer");
     assert.equal(await root.locator("[data-home-stage-option]").count(),0,name+": no homepage seven-step panel");
     assert.deepEqual(await root.locator("[data-home-intent-option]").evaluateAll(cards=>cards.map(card=>card.dataset.homeIntentOption)),homeProgramIds,name+": courses and Reiki in order");
     for(const id of homeProgramIds){
       const card=root.locator('[data-home-intent-option="'+id+'"]');
       assert.equal(await card.count(),1,name+": "+id);
       assert.equal(await card.locator("strong").innerText(),id==="reiki"?"Reiki Practic":coachCourseTitle(id,locale),name+": localized "+id);
       assert.equal(await card.getAttribute("href"),detailHref(locale,id),name+": "+id+" destination");
     }
     assert.equal(await root.locator("[data-home-ali-greeting-play]").count(),1,name+": real greeting control");
     const hitTargets=await root.locator('[data-home-intent-form] button').evaluateAll(buttons=>buttons.map(button=>{const r=button.getBoundingClientRect();return {width:r.width,height:r.height}}));
     assert.ok(hitTargets.length===2&&hitTargets.every(r=>r.width>=44&&r.height>=44),name+": safe 44px mobile input controls "+JSON.stringify(hitTargets));
     const input=root.locator("[data-home-intent-composer]"),send=root.locator("[data-home-send-to-ali]");
     await input.fill(locale==="ru"?"Хочу разобраться":locale==="es"?"Quiero comprender":"I want clarity");
     assert.equal(await send.isEnabled(),true,name+": editable send");
     await input.blur();
     await page.evaluate(()=>window.scrollTo(0,0));
     const layout=await root.evaluate(element=>{
      const keys=["[data-home-dialogue-hero]","[data-home-intent-form]","[data-home-focus-grid]","[data-home-methods]"];
      return keys.map(key=>{const el=element.querySelector(key);if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x,width:r.width,top:r.top,bottom:r.bottom}})});
     assert.ok(layout.every(Boolean),name+": all graphic sections rendered");
     assert.ok(layout[0].top<layout[1].top&&layout[1].top<layout[2].top&&layout[2].top<layout[3].top,name+": hierarchy");

     assert.ok(layout.every(box=>box.x>=-2&&box.x+box.width<=width+2),name+": sections fit");
     const cards=await root.locator('[data-home-intent-option]').evaluateAll(items=>items.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,right:r.right,top:r.top,bottom:r.bottom,width:r.width,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth}}));
     assert.equal(cards.length,homeProgramIds.length,name+": all rows present");
     assert.ok(cards.every((s,i)=>s.x>=0&&s.right<=width+2&&s.width>=width*.85&&s.scrollWidth<=s.clientWidth+2&&(i===0||s.top>=cards[i-1].bottom)),name+": full width horizontal cards, no overflow");
     const copyFits=await root.locator('[data-home-intent-option] strong, [data-home-intent-option] small').evaluateAll(items=>items.every(el=>el.scrollWidth<=el.clientWidth+2));
     assert.ok(copyFits,name+": no clipped copy");
     // Lazy program art must enter the actual viewport before WebKit fetches it.
     // decode() on an offscreen lazy image may reject before a request starts.
     // Do not change loading=lazy, inject another image, mock network, or swallow
     // decoding errors: verify each real DOM image after a user-like scroll.
     const photos=root.locator('img');
     const photoCount=await photos.count();
     assert.ok(photoCount>0,name+": real photo elements exist");
     const graphics=[];
     for(let i=0;i<photoCount;i++){
       const photo=photos.nth(i);
       const src=await photo.getAttribute("src");
       assert.ok(src,name+": photo source missing at "+i);
       await photo.scrollIntoViewIfNeeded({timeout:15000});
       const handle=await photo.elementHandle({timeout:15000});
       assert.ok(handle,name+": photo detached "+src);
       try{
         await page.waitForFunction(img=>img.complete&&img.naturalWidth>0,handle,{timeout:15000});
         graphics.push(await photo.evaluate(async img=>{
           await img.decode();
           return {url:img.getAttribute("src"),width:img.naturalWidth,height:img.naturalHeight};
         }));
       }catch(error){
         throw new Error(name+": actual photo failed to load/decode "+src,{cause:error});
       }finally{await handle.dispose();}
     }
     assert.equal(graphics.length,photoCount,name+": every photo checked");
     assert.ok(graphics.every(img=>img.width>0&&img.height>0),name+": real photo assets loaded "+JSON.stringify(graphics));
     await page.evaluate(()=>window.scrollTo(0,0));
     assert.equal(await page.locator("iframe").count(),0,name+": no video iframe");
     const dock=page.locator("[data-hh-unified-dock]");
     await dock.waitFor({state:"visible",timeout:30000});
     assert.deepEqual(await dock.locator("[data-unified-dock-item]").evaluateAll(xs=>xs.map(x=>x.getAttribute("data-unified-dock-item"))),
       ["mytube","reiki","coach","ai","services","practice","profile"],name+": seven dock targets");
     await root.locator("[data-home-methods]").evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
     const fold=await page.evaluate(()=>{
       const methods=document.querySelector('[data-home-methods]');
       const nav=document.querySelector('[data-hh-unified-dock]');
       const orb=nav?.querySelector('[data-unified-dock-item="ai"] svg');
       return {methodsBottom:methods?.getBoundingClientRect().bottom,dockTop:nav?.getBoundingClientRect().top,orbTop:orb?.getBoundingClientRect().top};
     });
     assert.ok(fold.methodsBottom<=Math.min(fold.dockTop,fold.orbTop)+2,name+": all five method icons reachable above existing dock "+JSON.stringify(fold));
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1,name+": zero horizontal overflow");
     assert.deepEqual(errors,[],name+": no script errors");
     evidence.push({engine:engine.name(),locale,width,heroY:Math.round(layout[0].top),programWidth:Math.round(layout[2].width)});
     if(engine===webkit&&width===390){await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:output+"/samir-"+locale+"-webkit-390.png",fullPage:false});}
     if(width===390){
      for(const id of homeProgramIds){
       await root.locator('[data-home-intent-option="'+id+'"]').click();
       await page.waitForURL(origin+detailHref(locale,id));
       if(id==="reiki"){
        const overview=page.locator('[data-public-program="reiki"]');
        await overview.waitFor({state:"visible"});
        assert.equal(await overview.locator("[data-program-session]").count(),5,name+": Reiki weeks");
        assert.equal(await overview.locator("[data-reiki-start-free]").count(),1,name+": Reiki start");
       }else{
        const overview=page.locator('[data-coach-course-launch="'+id+'"]');
        await overview.waitFor({state:"visible"});
        assert.equal(await overview.locator("h1").innerText(),coachCourseTitle(id,locale),name+": "+id+" title");
        assert.equal(await overview.locator("[data-course-session-details] li").count(),coachCourseDefinition(id).sessionCount??0,name+": authored sessions");
        const start=overview.locator("[data-course-greeting-start], [data-course-self-guided]");
        assert.equal(await start.count(),1,name+": "+id+" primary action");
        assert.equal(await start.getAttribute("href"),coachCourseEntryHref(locale,id),name+": "+id+" activity");
       }
       assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1,name+": "+id+" no overflow");
       if(engine===webkit)await page.screenshot({path:output+"/program-"+id+"-"+locale+"-webkit-390.png",fullPage:true});
       await page.goto(origin+path,{waitUntil:"domcontentloaded",timeout:60000});
       await page.locator('[data-home-dialogue-entry][data-home-interactive="true"]').waitFor({state:"visible",timeout:20000});
      }
     }
     if(dictationCalls){
      await verifyDictation(page,root.locator("[data-home-intent-form]"),"[data-home-intent-mic]",dictationCalls,"Хочу разобраться");
      assert.equal(new URL(page.url()).pathname,path,"dictation alone does not navigate");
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
console.log("Samir Home Chromium/WebKit first-screen PASS",evidence.length);
