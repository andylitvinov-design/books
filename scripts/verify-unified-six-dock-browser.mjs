import assert from "node:assert/strict";
import {getDiscoverableCoachPrograms} from "../lib/coach-program-comparison.mjs";
import {coachCourseLaunchHref} from "../lib/coach-course-launch.mjs";
import {COACH_PRACTICE_VIDEO_CSP} from "../lib/coaching/coach-practice-videos.mjs";
import {mkdirSync,writeFileSync} from "node:fs";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
const {chromium,webkit,expect}=require(process.env.HH_PLAYWRIGHT_PACKAGE||"playwright");
const origin=process.env.HH_PUBLIC_QA_ORIGIN||"http://127.0.0.1:3100";
const url=new URL(origin);
if(!["localhost","127.0.0.1"].includes(url.hostname)||
 !["http:","https:"].includes(url.protocol))throw Error("Use an isolated local QA server");
const folder="artifacts/unified-six-dock";
mkdirSync(folder,{recursive:true});
const results=[];
const ids=["business","services","coach","chats","practice","tests","profile"];
const labels={
  en:["Consulting","Resources","AI Coach","Chats","Academy","My Tests","Profile"],
  ru:["Консалтинг","Ресурсы","ИИ-коуч","Чаты","Академия","Мои тесты","Профиль"],
  es:["Consultoría","Recursos","Coach IA","Chats","Academia","Mis tests","Perfil"],
};
const compactLabels={
  ru:["Цели","Ресурсы","Коуч","Чаты","Академ.","Тесты","Профиль"],
  en:["Goals","Resources","Coach","Chats","Academy","Tests","Profile"],
  es:["Metas","Recursos","Coach","Chats","Academia","Tests","Perfil"],
};

// The fixed dock belongs to the ROOT shell, not to individual pages. Check
// every user-reported route: guest public Studio/Practice/Master, public MyTube,
// and the signed-out shell for protected AI Messenger/Profile. Authenticated
// iPhone E2E is a separate acceptance requirement, never impersonated here.
async function assertPinnedSixDock(page, id, active) {
  const dock=page.locator("[data-hh-unified-dock]");
  try { await dock.waitFor({state:"visible",timeout:30000}); }
  catch(error) {
    console.error("Pinned dock diagnostic",id,await page.evaluate(()=>{
      const el=document.querySelector("[data-hh-unified-dock]");
      return {path:location.pathname,width:innerWidth,height:innerHeight,viewport:visualViewport?.height,
        display:el?getComputedStyle(el).display:null,keyboard:el?.getAttribute("data-keyboard-open"),
        editorial:el?.getAttribute("data-hh-editorial-dock"),
        immersive:!!document.querySelector("main[data-energywork-ai-learner],[data-my-coach-immersive-session]")};
    }));
    throw error;
  }
  if(active)await page.waitForFunction(expected=>{
    const node=document.querySelector("[data-hh-unified-dock]");
    return !!node?.querySelector('[data-unified-dock-item="'+expected+'"][aria-current="page"]');
  },active,{timeout:15000});
  const buttons=await dock.locator("[data-unified-dock-item]").evaluateAll(
    els=>els.map(el=>el.dataset.unifiedDockItem));
  assert.deepEqual(buttons,ids,id+" one consistent seven-item navigation");
  if ((page.viewportSize()?.width ?? 999) < 760) {
    const visual = await dock.evaluate(node=>{
      const style=getComputedStyle(node),rect=node.getBoundingClientRect();
      const links=[...node.querySelectorAll('[data-unified-dock-item]')];
      return {height:rect.height,background:style.backgroundImage,radius:style.borderTopLeftRadius,
        labels:links.map(link=>{
          const label=link.querySelector('[data-dock-compact-label]'),box=link.getBoundingClientRect();
          const visualLabel=label&&getComputedStyle(label,'::after');
          const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
          const value=label?.dataset.dockCompactLabel||'';
          ctx.font=visualLabel?`${visualLabel.fontWeight} ${visualLabel.fontSize} ${visualLabel.fontFamily}`:'9px sans-serif';
          const textWidth=ctx.measureText(value).width+(parseFloat(visualLabel?.letterSpacing)||0)*value.length;
          return {width:box.width,height:box.height,textWidth,color:getComputedStyle(link).color,expected:label?.dataset.dockCompactLabel,
            rendered:visualLabel?.content,font:parseFloat(visualLabel?.fontSize||'0'),whiteSpace:label&&getComputedStyle(label).whiteSpace,
            aria:link.getAttribute('aria-label'),icon:link.querySelector('svg')?.getBoundingClientRect().width};
        })};
    });
    assert.match(visual.background,/linear-gradient\(145deg, rgb\(11, 98, 70\), rgb\(3, 55, 42\)\)/,id+" same emerald reference");
    assert.equal(visual.radius,"23px",id+" same reference radius");
    assert.ok(visual.height>=66&&visual.height<=102,id+" compact height including safe area");
    assert.ok(visual.labels.every((entry,index)=>entry.width>=44&&entry.height>=44&&entry.aria&&
      entry.rendered===JSON.stringify(entry.expected)&&entry.font>=9&&entry.whiteSpace==="nowrap"&&
      entry.textWidth<=entry.width-2&&
      entry.color==="rgb(255, 248, 232)"&&entry.icon===(index===3?44:20)),id+" consistent accessible icons and compact labels "+JSON.stringify(visual));
  }
  const oldDock='[data-support-mobile-bottom-nav]:visible,'+
    '[data-mandala-support-bottom-nav]:visible,.hh-mobile-app-nav:visible,'+
    '.hh-practice-inner-dock:visible,[data-legacy-practice-bottom-nav]:visible,'+
    '.mobile-bottom-navigation:visible';
  assert.equal(await page.locator(oldDock).count(),0,id+" no duplicated legacy footer");
  for(const point of ["top","middle","bottom","top"]){
    await page.evaluate(async point=>{
      const root=document.scrollingElement||document.documentElement;
      const max=Math.max(0,root.scrollHeight-window.innerHeight);
      const top=point==="bottom"?max:point==="middle"?max/2:0;
      window.scrollTo({top,behavior:"instant"});
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    },point);
    const position=await dock.evaluate(node=>{
      const rect=node.getBoundingClientRect(),v=window.visualViewport;
      const style=window.getComputedStyle(node);
      return {css:style.position,bottom:style.bottom,rectBottom:rect.bottom,
        visibleBottom:v?v.offsetTop+v.height:window.innerHeight,
        staleInset:document.body.style.getPropertyValue("--hh-unified-viewport-inset"),
        height:rect.height};
    });
    assert.equal(position.css,"fixed",id+" "+point+" dock is fixed");
    assert.ok(Number.isFinite(Number.parseFloat(position.bottom)) &&
      Math.abs(Number.parseFloat(position.bottom))<=320,
      id+" "+point+" bounded Safari visual-viewport correction");
    assert.equal(position.staleInset,"",id+" "+point+" no stale JS correction");
    assert.ok(position.height>=52,id+" "+point+" accessible dock height");
    assert.ok(Math.abs(position.rectBottom-position.visibleBottom)<=3,
      id+" "+point+" dock stays at the visual bottom: "+JSON.stringify(position));
  }
}

async function assertCompactGoal(page,locale,id,exerciseStages=false){
  const main=page.locator('main[data-business-active-tab="personal-goal"]');
  await expect(main.locator("[data-goal-program-landing]")).toBeVisible({timeout:30000});
  const dock=page.locator("[data-hh-unified-dock]");
  await expect(dock).toBeVisible();
  const links=dock.locator("[data-unified-dock-item]");
  await expect(links).toHaveCount(7);
  const labelsOnPage=await links.evaluateAll(els=>els.map(el=>{
    const spans=el.querySelectorAll("span"),label=spans[0],rect=el.getBoundingClientRect();
    return {count:spans.length,text:label?.textContent,aria:el.getAttribute("aria-label"),
      compact:label?.dataset.dockCompactLabel,visible:label?getComputedStyle(label,"::after").content:null,
      size:label?getComputedStyle(label).fontSize:null,width:rect.width,height:rect.height};
  }));
  assert.deepEqual(labelsOnPage.map(x=>x.text),labels[locale],id+" single original localized label");
  assert.deepEqual(labelsOnPage.map(x=>x.compact),compactLabels[locale],id+" approved compact copy");
  assert.ok(labelsOnPage.every(x=>x.count===1&&x.aria&&x.aria.startsWith(x.text)&&
    x.visible===JSON.stringify(x.compact)&&x.size==="0px"&&x.width>=44&&x.height>=44),id+" compact visual labels, full accessible names and 44px targets");
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),id+" no horizontal document overflow");
  const hero=main.locator("[data-goal-program-landing]");
  await expect(hero.locator("[data-program-request-trigger]")).toHaveCount(1);
  const brochureLocale=locale==="ru"?"ru":"en";
  const brochure=hero.locator("[data-personal-goal-report-pdf]");
  await expect(brochure).toHaveCount(1);
  await expect(brochure).toBeVisible();
  await expect(brochure).toHaveAttribute("href","/reports/egyptian-goal-program/"+brochureLocale+"-a4-20261225.pdf");
  await expect(brochure).toHaveAttribute("download","egyptian-coaching-program-"+brochureLocale+"-20261225.pdf");
  await expect(brochure).toHaveAttribute("hreflang",brochureLocale);
  if(locale==="es")await expect(brochure).toContainText("EN");
  await page.evaluate(()=>document.fonts.ready);
  const ctaGeometry=await hero.evaluate(root=>{
    const a=root.querySelector("[data-program-request-trigger]").getBoundingClientRect();
    const b=root.querySelector("[data-personal-goal-report-pdf]").getBoundingClientRect();
    return {fits:a.left>=0&&b.right<=innerWidth+1&&a.height>=44&&b.height>=44,row:Math.abs(a.top-b.top)<=2&&a.right<=b.left+1&&a.width>b.width};
  });
  assert.ok(ctaGeometry.fits&&ctaGeometry.row,id+" compact personal goal CTA with adjacent brochure "+JSON.stringify(ctaGeometry));
  await expect(main.locator("[data-goal-register],[data-goal-vector-entry],[data-goal-final-start]")).toHaveCount(0);
  await hero.locator("[data-program-request-trigger]").click();
  await expect(hero.locator("[data-messenger-only-channel=telegram]")).toBeVisible();
  await expect(hero.locator("[data-messenger-only-channel=whatsapp]")).toBeVisible();
  await hero.locator("[data-program-request-trigger]").click();
  const steps=main.locator("[data-goal-step]");
  await expect(steps).toHaveCount(8);
  await expect(main.locator("[data-goal-landing-screen]")).toHaveCount(0);
  await expect(main.locator("[data-goal-compact-session]")).toHaveCount(0);
  if(exerciseStages){
    for(let n=1;n<=8;n++){
      const step=main.locator('[data-goal-step="'+n+'"]');
      await step.click();
      await expect(step).toHaveAttribute("aria-expanded","true");
      const detail=main.locator('[data-goal-compact-session="'+n+'"]');
      await expect(detail).toBeVisible();
      await expect(main.locator("[data-goal-compact-session]")).toHaveCount(1);
      await expect(detail.locator('[data-goal-description-start]')).toHaveCount(0);
      await expect(detail.locator('[data-goal-session-channel]')).toHaveCount(0);
      await step.click();
      await expect(step).toHaveAttribute("aria-expanded","false");
      await expect(main.locator("[data-goal-compact-session]")).toHaveCount(0);
    }
  }
  results.push({id,compactGoal:true,localizedLabels:7,stages:8,exerciseStages});
}

async function inspect(browserType,locale,width){
 const browser=await browserType.launch({headless:true});
 const context=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:1,
  locale:locale==="ru"?"ru-RU":locale==="es"?"es-ES":"en-US"});
 const page=await context.newPage();
 const id=browserType.name()+":"+locale+":"+width;
 try{
  await page.goto(origin+"/"+locale+"/mytube",{waitUntil:"domcontentloaded",timeout:75000});
  await page.locator("[data-mytube-page]").waitFor({timeout:45000});
  assert.equal(await page.locator("[data-sitewide-antistress-banner]").count(),0,
    id+" video feed must not display the global free-review promotion");
  const dock=page.locator("[data-hh-unified-dock]");
  await dock.waitFor({state:"visible",timeout:20000});
  await page.waitForFunction(()=>{
    const page=document.querySelector("[data-mytube-page]");
    return page && getComputedStyle(page).backgroundColor==="rgb(15, 15, 15)";
  },null,{timeout:20000});
  const dockPalette=await dock.evaluate(el=>{
    const ai=el.querySelector('[data-unified-dock-item="chats"] svg');
    const current=getComputedStyle(el);
    return {background:current.backgroundImage,
      aiBackground:ai?getComputedStyle(ai).backgroundImage:""};
  });
  assert.match(dockPalette.background,/linear-gradient\(145deg, rgb\(11, 98, 70\), rgb\(3, 55, 42\)\)/,
    id+" approved compact emerald dock");
  assert.match(dockPalette.aiBackground,/radial-gradient/,
    id+" teal illuminated Chats button visible above the dock");
  const moreFilters=page.locator("[data-mytube-filter-toggle]");
  const rail=page.locator("[data-mytube-category-rail]");
  const refined=page.locator("#mytube-refine-controls");
  const moreControls=page.locator("#mytube-more-controls");
  assert.equal(await moreFilters.getAttribute("aria-expanded"),"false",
    id+" deeper filters are initially collapsed");
  assert.equal(await rail.isVisible(),true,
    id+" selected direction is always directly visible");
  assert.equal(await refined.isVisible(),false,
    id+" deeper taxonomy must not push videos down by default");
  assert.deepEqual(
    await page.locator("[data-mytube-format-tabs] button").evaluateAll(els=>els.map(el=>el.dataset.mytubeFormatMode)),
    ["all","practices","courses","videos","masters"],id+" five approved MyTube content modes are visible");
  const filterBounds=await moreFilters.boundingBox();
  assert.ok(filterBounds&&filterBounds.height>=44&&filterBounds.height<=60,
    id+" single slim accessible taxonomy bar");
  const links=dock.locator("[data-unified-dock-item]");
  assert.deepEqual(await links.evaluateAll(els=>els.map(el=>el.dataset.unifiedDockItem)),ids,id);
  assert.deepEqual((await links.locator("span").allTextContents()).map(label=>label.trim()),
    labels[locale],id+" approved localized labels");
  const bounds=await links.evaluateAll(els=>els.map(el=>{
   const r=el.getBoundingClientRect();return {left:r.left,right:r.right,height:r.height};
  }));
  assert.ok(bounds.every(b=>b.height>=44),id+" 44px touch height");
  assert.ok(bounds.every(b=>b.right-b.left>=44),id+" 44px touch width even with seven tabs");
  assert.ok(bounds.every((b,i)=>i===0||b.left>=bounds[i-1].right-1),id+" no dock overlap");
  const geometry=await dock.evaluate(el=>{
   const r=el.getBoundingClientRect(),v=window.visualViewport;
   return {bottom:r.bottom,visibleBottom:v?v.offsetTop+v.height:innerHeight,
     position:getComputedStyle(el).position};
  });
  assert.equal(geometry.position,"fixed",id+" six-tab dock must never scroll in page flow");
  assert.ok(Math.abs(geometry.bottom-geometry.visibleBottom)<=3,id+" footer must be pinned to Safari visual viewport");
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
  await page.waitForFunction(()=>{
    const el=document.querySelector("[data-hh-unified-dock]");
    if(!el)return false;
    const v=window.visualViewport;
    return Math.abs(el.getBoundingClientRect().bottom-(v?v.offsetTop+v.height:innerHeight))<=3;
  },null,{timeout:10000});
  // Regression for iPhone Safari URL-bar resizing: viewport geometry changes
  // must not leave the six-tab dock stranded above the bottom edge.
  if(browserType===webkit&&locale==="ru"&&width===390){
   for(const height of [720,844]){
    await page.setViewportSize({width,height});
    await page.waitForFunction(()=>{
     const el=document.querySelector("[data-hh-unified-dock]");
     if(!el)return false;
     const v=window.visualViewport;
     return Math.abs(el.getBoundingClientRect().bottom-(v?v.offsetTop+v.height:innerHeight))<=3;
    },null,{timeout:10000});
   }
  }
  // The dock is tested after a bottom scroll. Return to the top before testing
  // the filter controls; a sticky masthead cannot be the click target.
  await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
  await page.waitForFunction(()=>window.scrollY<=3,null,{timeout:10000});
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  assert.ok(overflow<=2,id+" horizontal overflow "+overflow);
  // Exactly All plus the four canonical category names must fit without a swipe.
  const categories=page.locator('[data-mytube-category-rail] [data-mytube-category]');
  assert.equal(await categories.count(),5,id+" All plus four real categories");
  const categoryGeometry=await categories.evaluateAll(els=>els.map(el=>{
    const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom};
  }));
  assert.ok(categoryGeometry.every((b,i)=>b.left>=0&&b.right<=width+1&&
    Math.abs(b.top-categoryGeometry[0].top)<=2),id+" all category chips fit in one row");
  assert.ok(await rail.evaluate(el=>el.scrollWidth<=el.clientWidth+2),
    id+" categories are never hidden by horizontal scrolling");
  await page.waitForFunction(()=>{
    const button=document.querySelector("[data-mytube-category]");
    return !!button&&Object.keys(button).some(key=>key.startsWith("__reactProps$"));
  },null,{timeout:15000});
  const topicRail=page.locator("[data-mytube-subcategory-rail]");
  assert.equal(await topicRail.count(),0,id+" no subcategories before category selection");
  const quickLanguage=page.locator("[data-mytube-language-control]");
  assert.equal(await quickLanguage.isVisible(),true,id+" original audio languages at top");
  const helpLauncher=page.locator("[data-hh-ihelp-trigger]");
  assert.equal(await helpLauncher.count(),1,id+" iHelp launcher preserved");
  const [languageBounds,helpBounds]=await Promise.all([quickLanguage.boundingBox(),helpLauncher.boundingBox()]);
  assert.ok(languageBounds&&helpBounds,id+" iHelp and language controls measurable");
  const overlapsHelp=languageBounds.x<helpBounds.x+helpBounds.width&&
    languageBounds.x+languageBounds.width>helpBounds.x&&
    languageBounds.y<helpBounds.y+helpBounds.height&&
    languageBounds.y+languageBounds.height>helpBounds.y;
  assert.equal(overlapsHelp,false,id+" floating iHelp must not block original-language choices");
  const languageSelect=quickLanguage.locator("select");
  assert.equal(await languageSelect.inputValue(),locale,id+" original audio defaults to site language");
  const searchToggle=page.locator("[data-mytube-search-toggle]");
  const header=page.locator("[data-mytube-header]");
  assert.equal(await header.locator("[data-mytube-language-control]").count(),1,id+" language in masthead");
  assert.equal(await header.locator("[data-mytube-search-toggle]").count(),1,id+" search in masthead");
  assert.equal(await header.locator("[data-mytube-filter-toggle]").count(),1,id+" settings in masthead");
  assert.equal(await page.locator("[data-mytube-search]").isVisible(),false,id+" search collapsed");
  for(const value of ["ru","en","es","all"]){
    await languageSelect.selectOption(value);
    assert.equal(await languageSelect.inputValue(),value,id+" language "+value);
    if(value!=="all"){
      await page.waitForFunction(language=>Array.from(document.querySelectorAll("[data-mytube-video-language]")).every(el=>el.getAttribute("data-mytube-video-language")===language),value,{timeout:15000});
    }
  }
  if(browserType===webkit&&locale==="ru"&&width===390){
   await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
   await page.screenshot({path:folder+"/mytube-webkit-ru-390.png",fullPage:false});
  }
  // Five mutually exclusive modes; no invented videos required for acceptance.
  for(const mode of ["all","practices","courses","videos","masters"]){
    const control=page.locator('[data-mytube-format-mode="'+mode+'"]');
    await control.click();
    assert.equal(await control.getAttribute("aria-pressed"),"true",id+" selected "+mode);
    assert.equal(await languageSelect.inputValue(),"all",id+" language preserved across tabs");
    assert.equal(await page.locator('[data-mytube-course-navigation]').isVisible(),mode==="courses",
      id+" course-type navigation belongs only to Courses");
  }
  // Four-category taxonomy is a Practices subfilter; restore it before testing.
  await page.locator('[data-mytube-format-mode="practices"]').click();
  await rail.waitFor({state:"visible",timeout:15000});
  await moreFilters.click();
  assert.equal(await moreFilters.getAttribute("aria-expanded"),"true",id+" icon expands filters");
  await moreControls.waitFor({state:"visible",timeout:15000});
  assert.ok(await moreControls.locator("select").count()>=1,id+" sort remains accessible");
  const quickDuration=page.locator("[data-mytube-duration]");
  assert.equal(await quickDuration.count(),1,id+" duration moved into advanced filters");
  if(await quickDuration.isEnabled()){
    await moreControls.locator("details summary").first().click();
    await quickDuration.selectOption("under4");
    assert.equal(await quickDuration.inputValue(),"under4",id+" verified-duration selection");
    await quickDuration.selectOption("all");
  }
  assert.equal(await quickLanguage.isVisible(),true,id+" EN/RU switch still visible");
  assert.equal(await refined.isVisible(),false,id+" deeper taxonomy hidden by default");
  const area=page.locator('[data-mytube-category="energy-confidence"]');
  await area.click();
  assert.equal(await area.getAttribute("aria-pressed"),"true",id+" selected category");
  assert.equal(await topicRail.count(),0,id+" removed second taxonomy menu stays absent");
  assert.equal(await refined.isVisible(),false,id+" no duplicate subcategory panel");
  // Product collections are based only on approved PsiMaster originals.
  // A CI fixture with no reviewed recordings must not invent placeholders.
  const realCollections=page.locator('[data-mytube-practice-collection]');
  const realCount=await realCollections.count();
  if(realCount>0){
    const firstCollection=realCollections.first();
    await firstCollection.click();
    assert.equal(await firstCollection.getAttribute("aria-pressed"),"true",
      id+" real collection filters the existing feed");
    await firstCollection.click();
    assert.equal(await firstCollection.getAttribute("aria-pressed"),"false",
      id+" tapping an active collection clears its filter");
  }else{
    assert.equal(await page.locator('[data-mytube-practice-collections]').count(),0,
      id+" no made-up collection without published source");
  }
  await page.locator('[data-mytube-category="all"]').click();
  assert.equal(await topicRail.count(),0,id+" old taxonomy menu does not reappear");
  assert.equal(await refined.isVisible(),false,id+" related filters reset");
  await moreFilters.click();
  assert.equal(await moreFilters.getAttribute("aria-expanded"),"false",id+" advanced filters close");
  assert.equal(await refined.isVisible(),false,id+" advanced filters collapsed");
  assert.equal(await rail.isVisible(),true,id+" category row stays visible");
  await searchToggle.click();
  assert.equal(await page.locator("[data-mytube-search]").isVisible(),true,id+" search opens on demand");
  const cards=page.locator('[data-video-layout="mytube"] article');
  const publishedCount=await cards.count();
  // A local CI server without approved database content must show an honest
  // empty state. It must not invent public media just to satisfy browser QA.
  if(process.env.HH_REQUIRE_APPROVED_PLAYBACK==="1")
    assert.ok(publishedCount>0,id+" published-video fixture required by release QA");
  let playerClick=false;
  if(publishedCount===0){
    assert.equal(await page.locator('[data-mytube-empty="true"]').count(),1,
      id+" honest empty reviewed catalog");
    assert.equal(await page.locator('[data-mytube-empty="true"]').isVisible(),true,
      id+" visitor sees verified empty state");
    assert.equal(await page.locator('iframe[src*="youtube-nocookie.com"]').count(),0,
      id+" no phantom/unapproved playback");
    const search=page.locator("[data-mytube-search]");
    await search.fill("source-backed-video");
    assert.equal(await search.inputValue(),"source-backed-video");
    assert.equal(await cards.count(),0,id+" empty source remains empty under search");
    await search.fill("");
  }else{
    const first=cards.first();
    const title=(await first.locator("h2").innerText()).trim();
    const search=page.locator("[data-mytube-search]");
    await search.fill(title.slice(0,Math.min(6,title.length)));
    assert.ok(await cards.count()>=1,id+" search");
    await search.fill("");
    const visual=await first.locator("[data-mytube-video-frame]").first().boundingBox();
    assert.ok(visual&&Math.abs(visual.width/visual.height-16/9)<.015,id+" exact 16:9 poster");
    assert.ok(visual&&Math.abs(visual.width-width)<=2&&Math.abs(visual.x)<=2,id+" mobile video edge to edge");
    assert.equal(await page.locator('iframe[src*="youtube-nocookie.com"]').count(),0,id+" no autoplay or pre-consent embed");
    await first.locator("button").first().click();
    await page.locator('iframe[src*="youtube-nocookie.com/embed/"]').first().waitFor({timeout:12000});
    playerClick=true;
  }
  if(browserType===webkit&&locale==="ru"&&width===390)
   await page.screenshot({path:folder+"/mytube-webkit-ru-390-filtered.png",fullPage:false});
  results.push({id,bottom:geometry.bottom,visibleBottom:geometry.visibleBottom,
    overflow,publishedCards:publishedCount,playerClick,approvedCatalogEmpty:publishedCount===0});
  // Route matrix reuses the existing WebKit/Chromium context, avoiding another
  // runner or browser launch. Exercise Safari scrolling at 320/390/430 in RU,
  // and check EN/ES at 390. My Page is localized; legacy ES Profile keeps
  // its existing EN account route.
  if(locale==="ru" || width===390){
    const prefix="/"+locale;
    const routeCases=[
      ["practice",prefix+"/shamanica","practice"],
      ["business",prefix+"/business","business"],
      ["reiki-legacy",prefix+"/academy/principles-of-energywork","practice"],
      ["video-profile",prefix+"/holistic-support/mandala","profile"],
      ["ai",prefix+"/app/messages?section=ai",null],
      ["chats",prefix+"/app/messages?section=chats","chats"],
      ["tests",prefix+"/my-coach/programs/personality-assessment","tests"],
      ["test-catalog",prefix+"/client/tests","tests"],
      ["coach",prefix+"/my-coach","coach"],
      ["profile",prefix+"/my-page","profile"],
      ["legacy-profile","/"+(locale==="es"?"en":locale)+"/app/portrait","profile"],
      ["development-vectors",prefix+"/development-vectors","profile"],
      ["services",prefix+"/services","services"],
      ["services-review",prefix+"/services/free-situation-review","services"],
    ];
    // Give the guest Chats page its signed-out response before hydration.
    // The isolated Library app has no private services configured.
    await page.addInitScript(chatsPath=>{
      if(location.pathname+location.search!==chatsPath)return;
      const fetchSession=window.fetch.bind(window);
      window.fetch=(input,options)=>input==="/api/app/session"
        ?Promise.resolve(Response.json({error:"SIGN_IN_REQUIRED"},{status:401}))
        :fetchSession(input,options);
    },prefix+"/app/messages?section=chats");
    for(const [caseName,path,active] of routeCases){
      const marker=id+":"+caseName;
      await page.goto(origin+path,{waitUntil:"domcontentloaded",timeout:75000});
      if(caseName==="ai"){
        // The untouched AI landing intentionally hides the dock. Verify the
        // exact exception and real accessible navigation, not a visible footer.
        const landing=page.locator("[data-hh-ai-landing]");
        await expect(landing).toBeVisible({timeout:30000});
        await expect(page.locator("[data-hh-unified-dock]")).toHaveCount(1);
        await expect(page.locator("[data-hh-unified-dock]")).toBeHidden();
        // The shared opening nests the legacy formats in a native disclosure.
        // Prove the control is not visible while closed, then exercise the
        // real accessible summary before checking all three original choices.
        const formats=landing.locator("details").filter({has:page.locator("[data-hh-genie-persona-shortcut]")});
        await expect(formats).toHaveCount(1);
        await expect(formats.locator(":scope > summary")).toBeVisible();
        if(!await formats.evaluate(el=>el.open)){
          await expect(formats.locator("[data-hh-genie-persona-shortcut]")).toBeHidden();
          await formats.locator(":scope > summary").click();
        }
        await expect(formats).toHaveAttribute("open","");
        await expect(formats.locator("[data-hh-genie-persona-shortcut]")).toBeVisible();
        await expect(formats.locator("[data-hh-genie-path-choice]")).toHaveCount(3);
        for(const choice of ["therapy","consultation","goal"]){
          await expect(formats.locator('[data-hh-genie-path-choice="'+choice+'"]')).toBeVisible();
        }
        const extra=landing.locator("[data-hh-genie-extra-directions]");
        if(!await extra.evaluate(el=>el.open))await extra.locator("summary").click();
        for(const section of ["ai","page","orders","clients"]){
          await expect(extra.locator('[data-hh-chat-shortcut="'+section+'"]')).toBeVisible();
        }
        await expect(extra.locator('[data-hh-chat-shortcut="orders"]')).toHaveAttribute("href",prefix+"/app/messages?section=orders");
        results.push({id:marker,immersive:true,dockHidden:true,route:path,authenticated:false});
      }else{
        await assertPinnedSixDock(page,marker,active);
        if(caseName==="chats"){
          const personal=page.locator("[data-personal-chats]");
          await expect(personal).toBeVisible();
          await expect(page.locator("[data-orders-clients-hub]")).toHaveAttribute("data-section","chats");
          await expect(personal.locator("#personal-chats-panel-coaches")).toBeVisible();
          await expect(personal.locator('a[href="'+prefix+'/my-coach"]')).toBeVisible({timeout:30000});
          await personal.locator("#personal-chats-tab-courses").click();
          const courses=personal.locator("#personal-chats-panel-courses");
          await expect(courses).toBeVisible();
          await expect(courses.locator('[data-course-chat-open="self-discovery"]')).toBeVisible({timeout:30000});
          await expect(courses.locator('[data-course-chat-open="business-efficiency"]')).toBeVisible();
          await expect(courses.locator('a[href="'+prefix+'/academy/reiki/free-practitioner-course"]')).toBeVisible();
          const coursePicker=personal.locator('[data-chat-new-picker="courses"]');
          await expect(coursePicker).toBeHidden();
          await personal.locator('[data-chat-new="courses"]').click();
          await expect(coursePicker).toBeVisible();
          await expect(coursePicker.locator('a[href="'+prefix+'/app/daybook/self-discovery?version=13"]')).toBeVisible();
          await expect(coursePicker.locator('a[href="'+prefix+'/academy/reiki/free-practitioner-course"]')).toBeVisible();
          await page.keyboard.press("Escape");
          await expect(coursePicker).toBeHidden();
          await expect(personal.locator("#personal-chats-panel-coaches")).toBeHidden();
          await personal.locator("#personal-chats-tab-coaches").click();
          await expect(personal.locator("#personal-chats-panel-coaches")).toBeVisible();
        }
        if(caseName==="development-vectors"){
          const root=page.locator("main[data-daybook-vectors]");
          await expect(root).toHaveAttribute("data-cabinet-theme","daybook");
          const stage=root.locator('a[href*="/app/daybook?start=vector"]');
          await expect(stage).toBeVisible();
          const geometry=await stage.evaluate(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,display:getComputedStyle(el).display,clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth}));
          assert.equal(geometry.display,"flex",marker+" stage action is a real wrapping block");
          assert.ok(geometry.height>=44&&geometry.width<=geometry.clientWidth,marker+" stage action fits");
          assert.ok(geometry.scrollWidth<=geometry.clientWidth+1,marker+" no document overflow");
        }
        results.push({id:marker,pinned:true,route:path,authenticated:false});
      }
      if(browserType===webkit && locale==="ru" && width===390)
        await page.screenshot({path:folder+"/"+active+"-webkit-ru-390-guest.png",fullPage:false});
    }
    if(width===390){
      // Verify the identical sitewide dock on three ordinary editorial pages.
      for(const section of ["about","library","tests",...(locale==="es"?[]:["client"])]){
        const route=prefix+"/"+section;
        await page.goto(origin+route,{waitUntil:"domcontentloaded",timeout:75000});
        await assertPinnedSixDock(page,id+":editorial:"+section,section==="tests"?"tests":null);
        assert.equal(await page.locator("[data-hh-unified-dock]").getAttribute("data-hh-editorial-dock"),"true");
        results.push({id:id+":editorial:"+section,pinned:true,route,authenticated:false});
      }
    }
  }
  // Reuse the existing browser matrix; no new workflow, browser or provider call.
  await page.goto(origin+"/"+locale+"/business?tab=personal-goal",{waitUntil:"domcontentloaded",timeout:75000});
  await assertCompactGoal(page,locale,id+":personal-goal",browserType===webkit&&locale==="ru"&&width===390);
  // Owner-approved 07 Nov Ideas → Voice Warm Peach color QA. Same real
  // public Studio/editor, never a painted mock or an extra test server.
  if(browserType===webkit && (width===390 || (locale==="ru" && width===320))){
    await page.goto(origin+"/"+locale+"/holistic-support/mandala",{
      waitUntil:"domcontentloaded",timeout:75000,
    });
    // SSR can paint the audience buttons before React binds their handlers.
    // Wait for the real Studio hydration contract, then perform one user click.
    await expect(page.locator('[data-video-studio-hydrated]'))
      .toHaveAttribute("data-video-studio-hydrated","true",{timeout:60000});
    const ideaButton=page.locator('[data-video-quick-control="phrases"]');
    // Follow the same visible Magic Mirror path as the existing voice E2E.
    // Selecting the format does not generate a video or spend credits.
    if(!await ideaButton.isVisible()){
      const mirror=page.locator('[data-hh-mirror-goals]');
      const entry=mirror.locator('[data-hh-mirror-enter="me"]');
      await expect(entry).toBeVisible({timeout:30000});
      await entry.click();
      // Current owner-approved sequence: audience → format → topic → purpose.
      // Selecting Basic is only a planning preference; it never renders media.
      await expect(mirror).toHaveAttribute("data-hh-mirror-screen","format");
      await mirror.locator('[data-hh-mirror-video-format="basic"]').click();
      await expect(mirror).toHaveAttribute("data-hh-mirror-screen","topic");
      await expect(mirror).toHaveAttribute("data-hh-mirror-step","1");
      await expect(mirror.locator('[data-hh-mirror-goal-choice]')).toHaveCount(4);
      await mirror.locator('[data-hh-mirror-goal-choice="stress"]').click();
      await expect(mirror).toHaveAttribute("data-hh-mirror-step","2");
      await mirror.locator('[data-hh-mirror-subcategory="vital-energy"]').click();
      await expect(mirror).toHaveAttribute("data-hh-mirror-step","3");
      await mirror.locator('[data-hh-mirror-topic="low-energy"]').click();
      await expect(mirror).toHaveAttribute("data-hh-mirror-screen","purpose");
      const goal=mirror.locator('[data-hh-mirror-purpose-step]');
      await goal.locator('[data-video-ideas-goal-choice="rest"]').click();
      const next=goal.locator('[data-video-ideas-goal-next]');
      await expect(next).toBeEnabled();
      await next.click();
      await expect(page.locator('[data-mandala-free-video]'))
        .toHaveAttribute("data-active-workspace","editor",{timeout:15000});
    }
    await ideaButton.waitFor({state:"visible",timeout:30000});
    await page.waitForFunction(()=>{
      const link=document.querySelector('[data-video-quick-control="phrases"]');
      return link&&Object.keys(link).some(k=>k.startsWith("__reactProps$"));
    },null,{timeout:20000});
    await ideaButton.click();
    // The approved Magic Mirror sequence is Goal → Personalization → Concept.
    // Test the REAL visitor's choice instead of assuming the retired
    // Personalization-first interface, especially on 320px iPhone Safari.
    const goalTab=page.locator('[data-video-ideas-tab="goal"]');
    await expect(goalTab).toHaveAttribute("aria-pressed","true",{timeout:15000});
    const goalPicker=page.locator('[data-video-ideas-goal-picker]');
    await goalPicker.waitFor({state:"visible",timeout:30000});
    const goalChoice=goalPicker.locator('[data-video-ideas-goal-choice]').first();
    await goalChoice.click();
    await expect(goalChoice).toHaveAttribute("aria-pressed","true",{timeout:15000});
    const goalNext=goalPicker.locator('[data-video-ideas-goal-next]');
    await expect(goalNext).toBeEnabled();
    await goalNext.click();
    const personalizationTab=page.locator('[data-video-ideas-tab="personalization"]');
    await expect(personalizationTab).toHaveAttribute("aria-pressed","true",{timeout:15000});
    // Advanced voice is hidden by design until the visitor opens its visible
    // audio-guidance shortcut. Do not bypass the UI or force hidden controls.
    const voiceShortcut=page.locator('[data-video-phrase-audio-shortcut]');
    await voiceShortcut.waitFor({state:"visible",timeout:30000});
    await voiceShortcut.click();
    const advancedVoice=page.locator('details[data-video-ideas-advanced-voice]');
    await advancedVoice.waitFor({state:"visible",timeout:30000});
    assert.equal(await advancedVoice.getAttribute("open"),"",
      id+" advanced Voice opens from an actual visible audio shortcut");
    const voiceButton=advancedVoice.locator('[data-video-ideas-voice-mode="voice"]');
    await voiceButton.waitFor({state:"visible",timeout:30000});
    await voiceButton.click();
    assert.equal(await voiceButton.getAttribute("aria-pressed"),"true",
      id+" real Voice mode is selected");
    const voice=page.locator('[data-ideas-subtab="voice"] [data-hypno-voice]');
    await voice.waitFor({state:"visible",timeout:30000});
    const palette=await page.evaluate(()=>{
      const root=document.querySelector('[data-mandala-mode="video"]');
      const card=document.querySelector('[data-ideas-subtab="voice"] [data-hypno-voice]');
      const picker=document.querySelector('[data-ideas-subtab="voice"] [data-video-affirmation-voice]');
      const phrase=document.querySelector('[data-ideas-subtab="voice"] [data-video-affirmation-phrase]');
      const selected=document.querySelector('[data-video-ideas-tab="personalization"]');
      const c=node=>node?getComputedStyle(node):null;
      return {background:c(root)?.backgroundImage||"",card:c(card)?.backgroundColor||"",
        border:c(card)?.borderTopColor||"",ink:c(picker)?.color||"",
        pickerBackground:c(picker)?.backgroundColor||"",
        pickerBorder:c(picker)?.borderTopColor||"",
        phrase:c(phrase)?.backgroundColor||"",
        selected:c(selected)?.backgroundImage||"",
        width:document.documentElement.scrollWidth,
        viewport:window.innerWidth,
        dockCount:document.querySelectorAll('[data-hh-unified-dock]').length};
    });
    assert.match(palette.background,/rgb\(255,\s*247,\s*243\)/,
      id+" Voice page must use peach-ivory canvas");
    assert.equal(palette.card,"rgb(255, 252, 250)",
      id+" Voice neutral card must be warm near-white");
    assert.equal(palette.border,"rgb(234, 223, 217)",
      id+" neutral card border must not be sage green");
    assert.equal(palette.ink,"rgb(20, 43, 61)",
      id+" original voice picker has Studio ink");
    assert.equal(palette.pickerBackground,"rgb(255, 252, 250)",
      id+" the nested TTS picker must not inherit green sage gradient");
    assert.equal(palette.pickerBorder,"rgb(234, 223, 217)",
      id+" TTS picker neutral border is warm not green");
    assert.equal(palette.phrase,"rgb(255, 249, 245)",
      id+" phrase inset stays warm, not green");
    assert.match(palette.selected,/rgb\((?:18,\s*169,\s*135|3,\s*121,\s*96)\)/,
      id+" active Ideas Personalization tab preserves accessible emerald");
    assert.ok(palette.width<=palette.viewport+2,
      id+" Ideas Voice has no horizontal document overflow");
    assert.equal(palette.dockCount,1,id+" one fixed Holistic House dock");
    await voice.scrollIntoViewIfNeeded({timeout:15000});
    await page.screenshot({
      path:folder+"/ideas-voice-warm-peach-"+locale+"-"+width+"-webkit.png",
      fullPage:false,animations:"disabled",
    });
    results.push({id:id+":ideas-voice-color",palette,passed:true});
  }
  // Design Bible §10.13: inspect the REAL six-workspace Studio DOM in one
  // WebKit RU390 session without calling any TTS/video render provider.
  if(browserType===webkit && locale==="ru" && width===390){
    for(const tab of ["video","phrases","editor","effects","pro","ready"]){
      const nav=page.locator('[data-video-quick-control="'+tab+'"]');
      // In the approved compact Video/Magic Mirror entrance the workspace
      // rail closes after a real tool selection. It is reopened only by a
      // visible "More goals" tap, never via forced clicks or DOM mutation.
      if(!await nav.isVisible()){
        const studio=page.locator('[data-mandala-free-video]');
        assert.equal(await studio.getAttribute("data-active-workspace"),"video",
          "Only the compact Magic Mirror Video entrance may hide the tool rail");
        const mirror=page.locator('[data-hh-mirror-goals]');
        const legacyMore=mirror.locator('[data-hh-mirror-more-goals]');
        if(await legacyMore.isVisible()){
          await legacyMore.click();
        }else{
          const entry=mirror.locator('[data-hh-mirror-enter="me"]');
          if(await entry.isVisible())await entry.click();
          const format=mirror.locator('[data-hh-mirror-video-format="basic"]');
          if(await format.isVisible())await format.click();
          const purposeBack=mirror.locator('[data-hh-mirror-back-purpose]');
          if(await purposeBack.isVisible())await purposeBack.click();
          await expect(mirror).toHaveAttribute("data-hh-mirror-screen","topic");
          for(let step=0;step<3&&await mirror.getAttribute("data-hh-mirror-step")!=="1";step++){
            const back=mirror.locator('[data-hh-mirror-back]');
            await expect(back).toBeVisible();
            await back.click();
          }
          await expect(mirror).toHaveAttribute("data-hh-mirror-step","1");
          const description=mirror.locator('[data-hh-mirror-own-description]');
          if(!await description.evaluate(node=>node.open))await description.locator(':scope > summary').click();
          const composer=mirror.locator('[data-hh-mirror-composer]');
          await expect(composer).toBeVisible();
          const advanced=composer.locator('[data-hh-mirror-open-advanced]');
          await expect(advanced).toBeVisible();
          await expect(advanced).toBeEnabled();
          await advanced.click();
        }
        await expect(studio).toHaveAttribute("data-hh-mirror-advanced","true",{timeout:15000});
        await nav.waitFor({state:"visible",timeout:15000});
      }
      await nav.click({timeout:30000});
      await page.waitForFunction(expected=>{
        return document.querySelector('[data-active-workspace]')?.getAttribute("data-active-workspace")===expected;
      },tab,{timeout:20000});
      const palette=await page.evaluate(tab=>{
        const root=document.querySelector('[data-mandala-mode="video"]');
        const studio=document.querySelector('[data-active-workspace="'+tab+'"]');
        const active=document.querySelector('[data-video-quick-control="'+tab+'"]');
        const computed=studio?getComputedStyle(studio):null;
        return {background:root?getComputedStyle(root).backgroundImage:"",
          surface:computed?.getPropertyValue("--hh-studio-surface").trim()||"",
          ink:computed?.getPropertyValue("--hh-studio-ink").trim()||"",
          border:computed?.getPropertyValue("--hh-studio-border").trim()||"",
          muted:computed?.getPropertyValue("--hh-studio-muted").trim()||"",
          primary:computed?.getPropertyValue("--hh-studio-primary").trim()||"",
          active:active?.getAttribute("aria-pressed"),
          activeInk:active?getComputedStyle(active).color:"",
          width:document.documentElement.scrollWidth, viewport:innerWidth,
          dockCount:document.querySelectorAll("[data-hh-unified-dock]").length,
        };
      },tab);
      assert.match(palette.background,/rgb\(255,\s*247,\s*243\)/,
        id+" "+tab+" warm Studio canvas");
      assert.deepEqual(
        [palette.surface,palette.ink,palette.border,palette.muted,palette.primary],
        ["#FFFCFA","#142B3D","#EADFD9","#5D6A71","#087E61"],
        id+" "+tab+" inherits the SAME Design Bible palette");
      assert.equal(palette.active,"true",id+" "+tab+" is the selected real workspace");
      assert.equal(palette.activeInk,"rgb(255, 255, 255)",
        id+" "+tab+" active control remains readable");
      assert.ok(palette.width<=palette.viewport+2,id+" "+tab+" no document overflow");
      assert.equal(palette.dockCount,1,id+" "+tab+" one fixed Holistic House dock");
      // Switching workspaces can retire/collapse the original rail after
      // its real click. The selected workspace surface remains visible:
      // capture THAT rendered view, not the detached/hidden old tab node.
      const visibleStudio=page.locator('[data-mandala-free-video][data-active-workspace="'+tab+'"]');
      await visibleStudio.waitFor({state:"visible",timeout:15000});
      await visibleStudio.scrollIntoViewIfNeeded({timeout:15000});
      await page.screenshot({
        path:folder+"/studio-palette-"+tab+"-ru-390-webkit.png",
        fullPage:false,animations:"disabled",
      });
      results.push({id:id+":studio-"+tab,palette,passed:true});
    }
  }
  if(browserType===webkit && locale==="ru" && width===390){
    // Simulates navigator.standalone, not Safari View Controller on a phone.
    await page.addInitScript(()=>Object.defineProperty(navigator,"standalone",{
      configurable:true,value:true,
    }));
    await page.goto(origin+"/ru/holistic-support/mobile",{waitUntil:"domcontentloaded",timeout:75000});
    await page.locator("[data-hh-unified-dock]").waitFor({state:"visible"});
    // The root dock is server-rendered; wait until React owns the click
    // before testing same-document navigation (no pre-hydration hard link).
    await page.waitForFunction(()=>{
      const link=document.querySelector('[data-unified-dock-item="business"]');
      return link && Object.keys(link).some(key=>key.startsWith("__reactProps$"));
    },null,{timeout:15000});
    await expect(page.locator("body")).toHaveAttribute("data-csp-class","public-video");
    const coachMedia=COACH_PRACTICE_VIDEO_CSP.split(" ");
    let popups=0;
    page.on("popup",()=>{popups++});
    for(const [tab,path,cspClass,crossesPolicy] of [
      ["business","/ru/business","public-video",false],
      ["coach","/ru/my-coach","coach-practice-media",true],
      ["services","/ru/services","public-video",true],
      ["practice","/ru/shamanica","public-video",false],
    ]){
      const before=await page.evaluate(()=>performance.timeOrigin);
      const navigation=crossesPolicy? page.waitForResponse(response=>
        response.request().isNavigationRequest() && response.frame()===page.mainFrame() &&
        new URL(response.url()).pathname.replace(/\/$/,"")===path,{timeout:45000}) : null;
      const [,response]=await Promise.all([page.locator('[data-unified-dock-item="'+tab+'"]').click(),navigation]);
      await page.waitForURL(url=>url.pathname===path||url.pathname===path+"/",{timeout:45000});
      await expect(page.locator("body")).toHaveAttribute("data-csp-class",cspClass);
      const after=await page.evaluate(()=>performance.timeOrigin);
      if(!crossesPolicy){
        assert.equal(after,before,tab+" standalone navigation within one CSP must retain the document");
        continue;
      }
      assert.notEqual(after,before,tab+" must receive a fresh document when its CSP changes");
      assert.equal(response.status(),200);
      const media=(response.headers()["content-security-policy"]||"").split(";")
        .map(directive=>directive.trim().split(/\s+/u)).find(([name])=>name==="media-src");
      assert.ok(media?.includes("'self'"),tab+" needs an explicit media policy");
      for(const source of coachMedia){
        assert.equal(media.includes(source),tab==="coach",tab+" coach media permission for "+source);
      }
    }
    assert.equal(popups,0,"standalone public tabs must not open another page");
    results.push({journey:"Simulated iOS standalone Practice → Business → My Coach → Services → Practice",
      sameDocumentWithinPolicy:true,freshDocumentAcrossPolicy:true});
  }
 }finally{
  // WebKit may dispose a context as part of a crash/teardown race after the
  // scenario has completed. Treat an already-disposed context as closed, but
  // surface every other cleanup error and always close the owning browser.
  try{await context.close();}
  catch(error){
    if(!/Failed to find context with id|Target page, context or browser has been closed/.test(String(error?.message)))throw error;
  }
  try{await browser.close();}
  catch(error){
    if(!/Target page, context or browser has been closed|Browser has been closed/.test(String(error?.message)))throw error;
  }
 }
}
for(const locale of ["ru","en","es"]){
 for(const width of [320,390,430])await inspect(webkit,locale,width);
}
await inspect(chromium,"ru",390);
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.goto(origin+"/ru/mytube",{waitUntil:"domcontentloaded",timeout:75000});
 const dock=page.locator("[data-hh-unified-dock]");
 await dock.waitFor({state:"visible"});
 await dock.locator('[data-unified-dock-item="business"]').click();
 await page.waitForURL(/\/ru\/business\/?$/,{timeout:45000});
 await expect(page.locator('[data-unified-dock-item="business"]')).toHaveAttribute("aria-current","page");
 await expect(page.locator("[data-business-landing] [data-profile-business]")).toBeVisible({timeout:30000});
 await expect(page.locator("[data-business-view-tabs] a")).toHaveText(["Кратко","Подробно","Записаться"]);
 await expect(page.locator("[data-business-report-pdf]")).toHaveCount(1);
 await expect(page.locator("[data-business-report-pdf]")).toBeVisible();
 await expect(page.locator("[data-business-report-pdf]")).toHaveAttribute("href","/reports/business-program/ru-a4-20261215.pdf");
 await page.locator('[data-business-view-tab="details"]').click();
 await expect(page.locator("[data-business-report-pdf]")).toBeVisible();
 await page.locator('[data-business-view-tab="summary"]').click();
 await expect(page.locator("[data-business-benefits]")).toBeVisible();
 await expect(page.locator("[data-business-book-consultation]")).toBeVisible();
 await expect(page.locator("[data-business-report-pdf]")).toBeVisible();
 await expect(page.locator("[data-business-top-tabs] a")).toHaveText(["Бизнес-цель","Личная цель"]);
 await expect(page.locator('[data-business-landing]')).toHaveAttribute("data-business-format","basic");
 await page.locator('[data-business-format-tab="advanced"]').click();
 await expect(page.locator('[data-business-format-tab="advanced"]')).toHaveAttribute("aria-current","page");
 await expect(page.locator("[data-goal-program-landing]")).toBeVisible();
 await assertCompactGoal(page,"ru","chromium:business-tab-switch",true);
 await expect(page.locator("[data-goal-format-tabs]")).toHaveCount(0);
 await expect(page.locator("[data-potential-program]")).toHaveCount(0);
 await expect(page.locator('[data-business-tab="extra-support"]')).toHaveCount(0);
 await page.locator('[data-business-tab="consulting"]').click();
 await expect(page.locator('[data-business-landing]')).toHaveAttribute("data-business-format","basic");
 await expect(page.locator("[data-profile-business]")).toBeVisible();
 await expect(dock.locator("span")).toHaveText(labels.ru);
 assert.ok(await dock.locator("span").evaluateAll(els=>els.every(el=>getComputedStyle(el,"::after").content===JSON.stringify(el.dataset.dockCompactLabel))),"ordinary Business keeps the common compact visual labels");
 await page.goto(origin+"/ru/services",{waitUntil:"domcontentloaded",timeout:75000});
 const resources=page.locator("[data-resources-menu]");
 const resourceTabs=resources.locator("[data-goal-format-tabs]");
 await expect(resourceTabs.locator("[data-goal-format-tab] strong")).toHaveText(["Алхимия","Терапия","Артефакты"]);
 await expect(page.locator("[data-profile-course-catalog]")).toHaveCount(0);
 await expect.poll(() => page.evaluate(() => history.pushState.toString().includes("__NA")), {timeout:30000}).toBe(true);
 const alchemy=resourceTabs.locator('[data-goal-format-tab="advanced"]');
 await alchemy.click();
 await expect(alchemy).toHaveAttribute("aria-pressed","true");
 await expect(resources.locator("[data-potential-program]")).toHaveCount(1);
 await expect(resources.locator("[data-business-pro-part]")).toHaveCount(0);
 const tracks=resources.locator("[data-alchemy-track-tabs]");
 await expect(tracks.locator("[data-alchemy-track-tab] strong")).toHaveText(["О методе","Здоровье","Душа","Цели"]);
 for(const [track,sessions] of [["wu-xing",[1,2]],["personality",[3,4]],["goal",[5,6,7,8]]]){
   const tab=tracks.locator('[data-alchemy-track-tab="'+track+'"]');
   const target="/ru/services?track="+track;
   await expect(tab).toHaveAttribute("href",target);
   await tab.click();
   await expect(page).toHaveURL(origin+target);
   await expect(tab).toHaveAttribute("aria-current","page");
   await expect(resources.locator("[data-business-pro-slide]")).toHaveCount(sessions.length);
   await expect(resources.locator('[data-business-pro-track="'+track+'"]')).toHaveCount(sessions.length);
   await expect(resources.locator("[data-business-pro-outcome]")).toHaveCount(sessions.length);
   for(const session of sessions) await expect(resources.locator('[data-business-pro-slide="'+session+'"]')).toBeVisible();
   await expect(resources.locator("[data-support-individual-therapy] [data-support-psychotherapy]")).toBeHidden();
 }
 const dreams=resourceTabs.locator('[data-goal-format-tab="dreams"]');
 await dreams.click();
 await expect(resources.locator('[data-author-approach="dreams"]')).toBeVisible();
 await expect(resources.locator("[data-support-psychotherapy] [data-therapy-slide]")).toHaveCount(2);
 const artifacts=resourceTabs.locator('[data-goal-format-tab="pro"]');
 await artifacts.click();
 await expect(artifacts).toHaveAttribute("aria-current","page");
 const shelf=resources.locator('[data-resources-artifacts-view="grid"]');
 await expect(shelf.locator("[data-artifact-option]")).toHaveCount(4);
 const drawer=resources.locator("details#artifact-talismans");
 await drawer.locator(":scope > summary").click();
 await expect(drawer).toHaveAttribute("open","");
 await expect(drawer.locator("#resources-talisman-title")).toHaveText("Энергокоррекция");
 await expect(drawer.locator("[data-resources-reiki-book]")).toHaveAttribute("href","/ru/services/remote-energy-support");
 await expect(drawer.locator("[data-resources-reiki-learn]")).toHaveAttribute("href","/ru/academy/principles-of-energywork");
 await expect(drawer.locator("[data-tao-talisman-order]").first()).toBeVisible();
 await page.goto(origin+"/ru/academy/principles-of-energywork?section=mysteries",{waitUntil:"domcontentloaded",timeout:75000});
 await expect(page.locator('[data-academy-secondary="mysteries"]')).toHaveAttribute("aria-current","page");
 await expect(page.locator("[data-potential-program]")).toHaveCount(0);
 const temple=page.locator("[data-temple-mysteries]");
 await expect(temple).toBeVisible();
 await expect(temple.locator("[data-temple-benefit]")).toHaveCount(3);
 await expect(temple.locator("[data-temple-stage]")).toHaveCount(7);
 // Keep the retired duplicate offers out of the initiation overview.
 await expect(page.locator("[data-extra-help]")).toHaveCount(0);
 await expect(page.locator("[data-express-part]")).toHaveCount(0);
 await expect(page.locator("[data-profile-business]")).toHaveCount(0);
 const templeRequest=temple.locator("[data-temple-request-link]");
 await expect(templeRequest).toHaveAttribute("href","#temple-mysteries-request");
 await templeRequest.click();
 await expect(page.locator("#temple-mysteries-request h1")).toHaveText("Храмовые мистерии");
 await expect(page.locator("#temple-mysteries-request")).toBeInViewport();
 await page.goto(origin+"/ru/academy/principles-of-energywork",{waitUntil:"domcontentloaded",timeout:75000});
 await expect(page.locator('[data-energywork-screen="intro"]')).toBeVisible({timeout:30000});
 await page.locator('[data-unified-dock-item="profile"]').click();
 await page.waitForURL(/\/ru\/my-page\/?$/,{timeout:45000});
 const myVideo=page.locator('[data-my-page-my-video]');
 await expect(myVideo).toBeVisible({timeout:45000});
 await expect(myVideo).toHaveAttribute("href","/ru/holistic-support/mandala");
 await myVideo.click();
 await page.waitForURL(/\/ru\/holistic-support\/mandala\/?$/,{timeout:45000});
 await expect(page.locator('[data-unified-dock-item="profile"]')).toHaveAttribute("aria-current","page");
 assert.equal(await page.locator('dialog[data-profile-auth-dialog]:visible').count(),0);
 results.push({journey:"MyTube → Consulting Business Goal/Personal Goal → Resources three tabs → legacy Reiki → Profile → MyVideo",passed:true});
 await page.locator("[data-hh-unified-dock]").waitFor({state:"visible"});
 const videoHeader=page.locator("[data-video-hypno-scroll-start]");
 await videoHeader.waitFor({state:"visible",timeout:45000});
 // The approved compact video-first header deliberately hides its older
 // standalone title and shows the branded studio identity instead. Assert
 // the ACTUAL visible mobile design, not a retired screenshot-era label.
 const studioIdentity=videoHeader.locator('[data-hh-site-brand="ru"]');
 assert.equal((await studioIdentity.innerText()).replace(/\s+/g," ").trim(),"Holistic House ВИДЕОСТУДИЯ",
   "Video has the current clickable Holistic House studio identity");
 assert.equal(await studioIdentity.getAttribute("href"),"/ru/my-coach",
   "the studio brand must link directly to the localized My Coach homepage");
 assert.equal(await videoHeader.locator('[class*="quickBrandMobileTitle"]').isVisible(),false,
   "the retired alternate mobile title stays hidden to avoid double heading");
 assert.equal(await page.locator("[data-mandala-legacy-header]:visible").count(),0,
   "no duplicate end-of-page header");
 assert.equal(await page.locator("[data-mandala-support-bottom-nav]:visible").count(),0,
   "no legacy footer alongside the unified dock");
 assert.equal(await page.locator("[data-hh-unified-dock]:visible").count(),1);
 await page.waitForFunction(()=>{
   const el=document.querySelector("[data-hh-unified-dock]");
   if(!el)return false;
   const v=window.visualViewport;
   return Math.abs(el.getBoundingClientRect().bottom-(v?v.offsetTop+v.height:innerHeight))<=3;
 },null,{timeout:10000});
 // Owner-approved iHelp first turn: browser geometry is checked on the real
 // Video Studio route, not a static mock. No media render or external AI call.
 const helpMirror=page.locator('[data-hh-mirror-goals]');
 const headerHelp=page.locator('[data-video-ihelp-header-trigger]');
 await expect(page.locator('[data-video-studio-hydrated]'))
   .toHaveAttribute("data-video-studio-hydrated","true",{timeout:60000});
 await expect(helpMirror).toHaveAttribute('data-hh-mirror-screen','landing');
 await expect(headerHelp).toHaveCount(1);
 await expect(headerHelp).toBeHidden();
 const helpEntry=helpMirror.locator('[data-hh-mirror-enter="me"]');
 await expect(helpEntry).toBeVisible();
 await expect(helpEntry).toBeEnabled();
 await helpEntry.click();
 await expect(helpMirror).toHaveAttribute('data-hh-mirror-screen','format');
 await helpMirror.locator('[data-hh-mirror-video-format="basic"]').click();
 await expect(helpMirror).toHaveAttribute('data-hh-mirror-screen','topic');
 await expect(helpMirror).toHaveAttribute('data-hh-mirror-step','1');
 await expect(headerHelp).toBeVisible();
 await expect(headerHelp).toBeEnabled();
 await headerHelp.click();
 const iHelpDialog=page.locator('[data-video-director-chat-details][role="dialog"]');
 await iHelpDialog.waitFor({state:'visible',timeout:30000});
 const iHelpWelcome=iHelpDialog.locator('[data-video-chat-welcome]');
 await iHelpWelcome.waitFor({state:'visible',timeout:30000});
 for(const width of [320,390,430]){
   await page.setViewportSize({width,height:844});
   const geometry=await page.evaluate(()=>{
     const root=document.querySelector('[data-video-director-chat]');
     const thread=root?.querySelector('[class*="thread"]');
     const welcome=root?.querySelector('[data-video-chat-welcome]');
     const form=welcome?.querySelector('form[data-video-chat-composer]');
     const nav=root?.querySelector('[data-video-chat-top-tabs]');
     const hero=welcome?.querySelector('h2');
     if(!root||!thread||!welcome||!form||!nav||!hero)return null;
     const a=thread.getBoundingClientRect(),b=form.getBoundingClientRect(),
       c=nav.getBoundingClientRect(),d=hero.getBoundingClientRect();
     return {width:root.getBoundingClientRect().width,formCount:root.querySelectorAll('form[data-video-chat-composer]').length,
       topicIds:[...welcome.querySelectorAll('[data-video-chat-welcome-goal]')].map(x=>x.getAttribute('data-video-chat-welcome-goal')),
       formVisible:b.height>=43&&b.top>=a.top-2&&b.bottom<=a.bottom+3,
       titleVisible:d.top>=a.top-3&&d.top<a.bottom-20,
       navBottom:c.top>=a.bottom-3,
       horizontalOverflow:root.scrollWidth-root.clientWidth};
   });
   assert.ok(geometry,'IHELP_MOBILE_GEOMETRY_NOT_READY_'+width);
   assert.ok(geometry.width<=width+2,'IHELP_MOBILE_WINDOW_OVERFLOW_'+width);
   assert.equal(geometry.formCount,1,'IHELP_ONE_REAL_COMPOSER_'+width);
   assert.deepEqual(geometry.topicIds,['body','energy','love','business','stress'],
     'IHELP_TOPIC_CHIPS_MUST_FOLLOW_REFERENCE_'+width);
   assert.ok(geometry.formVisible,'IHELP_INPUT_MUST_BE_VISIBLE_ABOVE_DOCK_'+width);
   assert.ok(geometry.titleVisible,'IHELP_HERO_MUST_START_IN_VIEW_'+width);
   assert.ok(geometry.navBottom,'IHELP_TABS_MUST_FOLLOW_WELCOME_'+width);
   assert.ok(geometry.horizontalOverflow<=2,'IHELP_OVERFLOW_'+width);
   if(width===390)await page.screenshot({path:folder+'/ihelp-approved-welcome-390.png'});
 }
 await page.setViewportSize({width:390,height:844});
 await iHelpWelcome.locator('[data-video-chat-welcome-create]').click();
 await iHelpDialog.locator('[data-chat-inline-choices]').waitFor({state:'visible',timeout:15000});
 assert.equal(await iHelpDialog.locator('form[data-video-chat-composer]').count(),1,
   'IHELP_COMPOSER_STAYS_SINGLE_AFTER_START');
 await iHelpDialog.locator('[data-video-ihelp-header] button').click();
 await iHelpDialog.waitFor({state:'hidden',timeout:15000});
 results.push({journey:"Owner iHelp screenshot → visible composer and category chips at 320/390/430 → real Director choices",passed:true});
 await page.locator('[data-unified-dock-item="tests"]').click();
 await page.waitForURL(/\/ru\/my-coach\/programs\/personality-assessment\/?$/,{timeout:30000});
 const selfDiscovery=page.locator('[data-course-landing="personality-assessment"]');
 await expect(selfDiscovery).toBeVisible({timeout:30000});
 await expect(selfDiscovery.locator('[data-course-module]')).toHaveCount(4);
 await expect(selfDiscovery.locator('[data-assessment-v13-lesson]')).toHaveCount(16);
 await expect(page.locator('[data-unified-dock-item="tests"]')).toHaveAttribute("aria-current","page");
 await assertPinnedSixDock(page,"reference:personality-assessment","tests");
 // The raised Chats entry opens the existing personal folder, not AI or Clients.
  await page.locator('[data-unified-dock-item="chats"]').click();
  await page.waitForURL(url=>url.pathname.replace(/\/$/, "")==="/ru/app/messages" && url.searchParams.get("section")==="chats",{timeout:30000});
  await expect(page.locator('[data-orders-clients-hub]')).toHaveAttribute("data-section","chats");
  await expect(page.locator('[data-unified-dock-item="chats"]')).toHaveAttribute("aria-current","page");
  await expect(page.locator('[data-personal-chats]')).toBeVisible();
  // Exercise the independent existing AI welcome route.
 await page.goto(origin+"/ru/app/messages?section=ai",{waitUntil:"domcontentloaded",timeout:75000});
 // The shared welcome has AI, Chats, Clients and News. Orders lives inside Chats.
 // The header disclosure adds News; the global dock stays hidden.
 const messengerTabs=page.locator("[data-chat-top-tabs]");
 const messengerMenu=page.locator("[data-hh-ai-chat-menu]");
 const firstLanding=page.locator("[data-hh-ai-landing]");
 await expect(firstLanding).toBeVisible({timeout:30000});
 await expect(firstLanding.locator("[data-hh-assistant-start]")).toBeVisible();
 await expect(page.locator("[data-hh-unified-dock]")).toBeHidden();
 await expect(messengerMenu).toBeVisible();
 await expect(messengerMenu).toHaveAttribute("aria-expanded","false");
 await expect(messengerTabs).toBeVisible();
 for(const panel of ["ai","clients"]){
   await expect(messengerTabs.locator('[aria-controls="hh-'+panel+'-panel"]')).toBeVisible();
 }
 await expect(messengerTabs.locator('[aria-controls="hh-personal-chats-panel"]')).toBeVisible();
  const firstNewsTab=messengerTabs.locator('[aria-controls="hh-news-panel"]');
 await expect(firstNewsTab).toBeHidden();
 await messengerMenu.click();
 await expect(messengerMenu).toHaveAttribute("aria-expanded","true");
 await expect(firstNewsTab).toBeVisible();
 await messengerMenu.click();
 await expect(messengerMenu).toHaveAttribute("aria-expanded","false");
 await expect(firstNewsTab).toBeHidden();
 const firstSections=firstLanding.locator("[data-hh-genie-extra-directions]");
 assert.equal(await firstSections.evaluate(node=>node.open),false);
 await firstSections.locator(":scope > summary").click();
 const ordersShortcut=firstSections.locator('[data-hh-chat-shortcut="orders"]');
 await expect(ordersShortcut).toBeVisible();
 await ordersShortcut.click();
 await expect(page.locator('[data-orders-clients-hub][data-section="orders"]')).toBeVisible({timeout:30000});
 await expect(page.locator("#hh-orders-panel")).toBeVisible();
 await expect(messengerTabs).toBeVisible();
 assert.deepEqual(await messengerTabs.getByRole("tab").evaluateAll(nodes=>nodes.map(node=>node.getAttribute("aria-controls"))),
   ["hh-ai-panel","hh-personal-chats-panel","hh-clients-panel","hh-news-panel"],
   "Messenger retains four named top-level destinations without a duplicate Orders tab");
 await expect(messengerTabs.locator('[aria-controls="hh-orders-panel"]')).toHaveCount(0);
 await expect(messengerTabs.locator('[aria-controls="hh-personal-chats-panel"]')).toHaveAttribute("aria-selected","true");
 const nestedOrders=page.locator('#hh-personal-chats-panel #personal-chats-tab-orders');
 await expect(nestedOrders).toBeVisible();
 await expect(nestedOrders).toHaveAttribute("aria-selected","true");
 await expect(nestedOrders).toHaveAttribute("aria-controls","hh-orders-panel");
 await expect(page.locator("#hh-orders-panel")).toHaveAttribute("aria-labelledby","personal-chats-tab-orders");
 const news=page.locator('[data-chat-top-tabs] button[aria-controls="hh-news-panel"]');
 assert.equal(await news.count(),1,"News tab is visible and uniquely addressable");
 await news.click();
 await page.locator('[data-orders-clients-hub][data-section="news"]').waitFor({state:"visible",timeout:30000});
 await page.locator("#hh-news-panel").waitFor({state:"visible",timeout:30000});
 assert.equal(await page.locator("#hh-ai-panel").isVisible(),false,
   "the private News panel does not overlay the AI conversation");
 await page.locator('[data-chat-top-tabs] button[aria-controls="hh-ai-panel"]').click();
 await page.locator("#hh-ai-panel").waitFor({state:"visible",timeout:30000});
 const chat=page.locator("[data-hh-agent-preview]");
 await chat.waitFor({state:"visible",timeout:30000});
 assert.equal(await page.locator("[data-chat-menu-rail]").count(),0,
   "obsolete five-button rail must not consume transcript space");
 await chat.locator('[data-hh-ai-landing]').waitFor({state:"visible",timeout:15000});
 const log=chat.locator('[role="log"]');
 const journeyLabels=["Поговорить и снять напряжение","Понять, что происходит","Найти и достичь цель"];
 const journeyChoices=chat.locator('[data-hh-genie-path-choice]');
 assert.deepEqual(await journeyChoices.evaluateAll(nodes=>nodes.map(node=>node.getAttribute("data-hh-genie-path-choice"))),
   ["therapy","consultation","goal"],"the first choice is the person's need");
 for(let i=0;i<3;i++)await expect(journeyChoices.nth(i)).toHaveText(journeyLabels[i]);
 const projectGrid=chat.locator('[data-hh-messenger-six-projects]');
 // Inner Alchemist begins with an inviting question, not a wall of service cards.
 // Keep the entire canonical six-project catalogue available after user intent.
 const alchemistTools=chat.locator('[data-hh-alchemist-tools]');
 await alchemistTools.waitFor({state:"attached",timeout:15000});
 assert.equal(await alchemistTools.evaluate(node=>node.open),false,
   "six legacy service cards are tucked away until requested");
 assert.equal(await chat.locator('[data-hh-alchemist-topic]').count(),4,
   "four optional topic suggestions remain available in More topics");
 const extraDirections=chat.locator('[data-hh-genie-extra-directions]');
 // Initial collapse was verified on firstLanding before opening Orders.
 // Returning from Orders/News may preserve the user's intentionally opened
 // native details element. Exercise an actual close and reopen in that case.
 if(await extraDirections.evaluate(node=>node.open)){
   await extraDirections.locator(':scope > summary').click();
 }
 await expect(extraDirections.locator(':scope > summary')).toBeVisible();
 assert.equal(await extraDirections.evaluate(node=>node.open),false,
   "optional topic suggestions can be collapsed after returning to AI");
 await extraDirections.locator(':scope > summary').click();
 assert.equal(await extraDirections.evaluate(node=>node.open),true,
   "optional topic suggestions reopen on explicit user action");
 const moreTopics=chat.locator('[data-hh-alchemist-more-topics]');
 await moreTopics.click();
 assert.equal(await chat.locator('[data-hh-alchemist-topic]').count(),8,
   "More topics reveals the remaining four conversational suggestions");
 await moreTopics.click();
 await expect(chat.locator('[data-hh-alchemist-topic]')).toHaveCount(4);
 await extraDirections.locator(':scope > summary').click();
 await chat.locator('[data-hh-ai-chat-composer] textarea').waitFor({state:"visible",timeout:15000});
 assert.equal(await chat.locator('[data-hh-ai-chat-composer]').count(),1,
   "first screen owns one real pinned message composer");
 // "More ways Ali can help" is nested in the real composer More actions menu.
 // Verify both disclosures start closed, then open them through visible summaries.
 const composerMore=chat.locator('[data-hh-ai-more]');
 await composerMore.waitFor({state:"visible",timeout:15000});
 assert.equal(await composerMore.evaluate(node=>node.open),false,
   "More actions starts collapsed to keep the first-screen composer compact");
 await composerMore.locator(':scope > summary').click();
 await alchemistTools.waitFor({state:"visible",timeout:15000});
 await alchemistTools.locator(':scope > summary').click();
 await projectGrid.waitFor({state:"visible",timeout:15000});
 const projects=chat.locator('[data-hh-messenger-six-projects] [data-hh-ai-project]');
 const six=["hint","test","mytube","sessions","practice","ai-video"];
 assert.deepEqual(await projects.evaluateAll(nodes=>nodes.map(node=>node.getAttribute("data-hh-ai-project"))),
   six,"Messenger shows the six current project entries in canonical order");
 assert.equal(await chat.locator("iframe").count(),0,"approved introduction video needs a deliberate Play click");
 for(const id of six){
   const item=chat.locator('[data-hh-ai-project="'+id+'"]');
   await item.waitFor({state:"visible",timeout:15000});
   const rect=await item.boundingBox();
   assert.ok(rect&&rect.width>=44&&rect.height>=44,id+" accessible project card");
 }
 // The former generic quick-action landing is intentionally retired; its
 // hidden links must not be mistaken for the six visible project cards.
 assert.equal(await chat.locator('[data-hh-ai-quick-actions] [data-hh-ai-choice]:visible').count(),0,
   "retired generic quick actions remain hidden");
 // AI-Video opens the existing in-chat format selector through the approved
 // six-project entry. No generation, payment or external request occurs here.
 await chat.locator('[data-hh-ai-project="ai-video"]').click();
 const initialContentKinds=chat.locator('[data-hh-content-step="kind"] [data-hh-content-kind]');
 await initialContentKinds.first().waitFor({state:"visible",timeout:15000});
 assert.deepEqual(await initialContentKinds.evaluateAll(nodes=>nodes.map(node=>
   node.getAttribute("data-hh-content-kind"))),["video","audio","meditation","message"],
   "Video opens the four approved formats inside the same chat");
  assert.equal(await chat.locator('[data-hh-ai-quick-actions] [data-hh-ai-choice]').count(),0,"landing yields to the original one chat transcript");
 // The current Create Content entry deliberately asks format -> source -> short
 // personal idea BEFORE the canonical video goal tree. Earlier browser QA
 // expected the retired one-tap goal branch and timed out without testing it.
 const contentKinds=chat.locator('[data-hh-content-step="kind"] [data-hh-content-kind]');
 await contentKinds.first().waitFor({state:"visible",timeout:15000});
 assert.deepEqual(await contentKinds.evaluateAll(nodes=>nodes.map(node=>
   node.getAttribute("data-hh-content-kind"))),
   ["video","audio","meditation","message"],
   "Create Content exposes four real formats before video planning");
 assert.equal(await chat.locator("[data-hh-video-sign-in]").count(),0,
   "no Google login at content-format choice");
 await chat.locator('[data-hh-content-step="kind"] [data-hh-content-kind="video"]').click();
 const contentSources=chat.locator('[data-hh-content-step="source"] [data-hh-content-source]');
 await contentSources.first().waitFor({state:"visible",timeout:15000});
 assert.deepEqual(await contentSources.evaluateAll(nodes=>nodes.map(node=>
   node.getAttribute("data-hh-content-source"))),
   ["text","voice"],"video supports the two approved input methods");
 await chat.locator('[data-hh-content-step="source"] [data-hh-content-source="text"]').click();
 await chat.locator('[data-hh-content-step="brief"]').waitFor({state:"attached",timeout:15000});
 await chat.locator("textarea").fill("Хочу больше спокойствия и уверенности");
 await chat.locator('button[type="submit"]').click();
 await chat.locator('[data-hh-video-chat-step="category"]').waitFor({state:"visible",timeout:15000});
 // Personal-video creation has the exact MyTube four-goal hierarchy, no
 // unrelated ready-made-video CTA and no Google wall before the brief.
 const videoGoals=chat.locator("[data-hh-video-chat-options] [data-hh-video-chat-choice]");
 await videoGoals.first().waitFor({state:"visible"});
 assert.deepEqual(await videoGoals.evaluateAll(nodes=>nodes.map(node=>
   node.getAttribute("data-hh-video-chat-choice"))),
   ["stress-anxiety","love-relationships","goals-money","energy-confidence"]);
 assert.equal(await chat.locator("[data-hh-guest-ready-videos]").count(),0,
   "personal video branch must not offer ready-made videos");
 assert.equal(await chat.locator("[data-hh-video-sign-in]").count(),0,
   "guest prepares the personal video without premature Google login");
 const personal=chat.locator("[data-hh-personal-video-request]");
 assert.equal(await personal.isDisabled(),true,"pick a video goal before continuing");
 await videoGoals.nth(1).click();
 assert.equal(await personal.isEnabled(),true,"selected video goal enables personal brief");
 await personal.click();
 await chat.locator('[data-hh-video-chat-step="subcategory"]').waitFor({state:"visible"});
 const subcategoryChoices=chat.locator('[data-hh-video-chat-step="subcategory"] [data-hh-video-chat-choice]');
 assert.equal(await subcategoryChoices.count(),4,"chosen category owns four exclusive subcategories");
 await subcategoryChoices.first().click();
 await chat.locator('[data-hh-video-chat-step="mytube-topic"]').waitFor({state:"visible"});
 const canonicalTopics=chat.locator('[data-hh-video-chat-step="mytube-topic"] [data-hh-video-chat-choice]');
 assert.equal(await canonicalTopics.count(),4,"chosen subcategory owns four exact canonical topics");
 await canonicalTopics.first().click();
 await chat.locator('[data-hh-video-chat-step="topic"]').waitFor({state:"visible"});
 await page.waitForFunction(()=>{
   const el=document.querySelector('[data-hh-agent-preview] [role="log"]');
   return !!el&&el.scrollHeight-el.scrollTop-el.clientHeight<12;
 },null,{timeout:10000});
 assert.equal(await chat.locator("[data-hh-video-sign-in]").count(),0,
   "no login before the creative questionnaire");
 const agentComposer=chat.locator("textarea");
 await agentComposer.waitFor({state:"visible"});
 assert.equal((await agentComposer.inputValue()).trim(),"",
   "clicking Video asks a question in chat, not a fake prepared send");
 // Assert a fresh assistant turn, not one fixed/repetitive greeting.
 const beforeGreeting=await chat.locator(
   '[data-hh-ai-assistant-message], [data-hh-chat-turn="assistant"]').count();
 await agentComposer.fill("Привет Ау");
 await chat.locator('button[type="submit"]').click();
 await page.waitForFunction(previous=>{
   const thread=document.querySelector('[data-hh-agent-preview] [role="log"]');
   const replies=thread?.querySelectorAll(
     '[data-hh-ai-assistant-message], [data-hh-chat-turn="assistant"]');
   return Boolean(replies&&replies.length>previous&&
     replies[replies.length-1]?.textContent?.trim());
 },beforeGreeting,{timeout:15000});
 await page.waitForFunction(()=>[...document.querySelectorAll(
   '[data-hh-agent-preview] [data-hh-chat-turn="user"]')]
   .some(node=>node.textContent?.includes("Привет Ау")),null,{timeout:10000});
 const latestGreeting=chat.locator(
   '[data-hh-ai-assistant-message], [data-hh-chat-turn="assistant"]').last();
 assert.ok((await latestGreeting.innerText()).trim().length>1,
   "a new visible, nonempty assistant answer follows the guest greeting");
 assert.equal(await chat.locator("video").count(),0,
   "no completed video is claimed before rendering");

 // Language follows the message, not the /en route. Keep both turns in one
 // transcript and verify the composer/region language changes without navigation.
 await page.goto(origin+"/en/app/messages?section=ai",{waitUntil:"domcontentloaded",timeout:75000});
 await chat.locator('[data-hh-ai-landing]').waitFor({state:"visible",timeout:30000});
 // Explicit guest entry is part of the existing recovery contract, not an implicit start.
 const confirmGuestWaveStart=async()=>{
   const recovery=chat.locator('[data-hh-wave-recovery]');
   await expect(recovery).toBeVisible();
   const start=recovery.getByRole('button',{name:'Начать без истории',exact:true});
   await expect(start).toHaveCount(1);
   await expect(start).toBeEnabled();
   await start.click();
   await expect(recovery).toHaveCount(0);
 };
 const bilingualInput=chat.locator("textarea");
 const bilingualLog=chat.locator('[role="log"]');
 await bilingualInput.fill("Хочу денег");
 await chat.locator('button[type="submit"]').click();
 await page.waitForFunction(()=>document.querySelector('[data-hh-agent-preview]')?.getAttribute("lang")==="ru",null,{timeout:15000});
 await page.waitForFunction(()=>document.querySelector('[data-hh-agent-preview] textarea')?.getAttribute("aria-label")==="Что сейчас для вас важно?",null,{timeout:10000});
 await expect(bilingualLog.locator('[data-hh-chat-turn="user"]')).toHaveCount(0);
 await confirmGuestWaveStart();
 await page.waitForFunction(()=>[...document.querySelectorAll('[data-hh-agent-preview] [data-hh-chat-turn="user"]')]
   .some(node=>node.textContent?.includes("Хочу денег")),null,{timeout:10000});
 // The exact owner screenshot phrase must open the real menu, not just appear in the transcript.
 const moneyWishMenu=chat.locator('[data-hh-wave-goal-menu]');
 await expect(moneyWishMenu).toBeVisible();
 await expect(moneyWishMenu.locator('[data-hh-wave-goal-step]')).toHaveCount(7);
 await expect(moneyWishMenu.locator('[data-hh-wave-goal-closing]')).toHaveText("Можем начать с 1 пункта.");
 await bilingualInput.fill("I want to discuss my income");
 await chat.locator('button[type="submit"]').click();
 await page.waitForFunction(()=>document.querySelector('[data-hh-agent-preview]')?.getAttribute("lang")==="en",null,{timeout:15000});
 await page.waitForFunction(()=>document.querySelector('[data-hh-agent-preview] textarea')?.getAttribute("aria-label")==="What's on your mind?",null,{timeout:10000});
 assert.equal(new URL(page.url()).pathname,"/en/app/messages",
   "switching dialogue language does not navigate away from the original route");
 const retainedTurns=await bilingualLog.locator('[data-hh-chat-turn="user"]').allTextContents();
 assert.ok(retainedTurns.some(text=>text.includes("Хочу денег")),"Russian turn remains in the same transcript");
 assert.ok(retainedTurns.some(text=>text.includes("I want to discuss my income")),"English turn is appended, not substituted");
 assert.equal(await bilingualLog.locator('[data-hh-chat-turn="user"]').count(),2,
   "two language changes preserve exactly the two submitted user turns");
 results.push({journey:"English Messenger route → Russian message → English message; transcript retained without route navigation",passed:true});
 // The bilingual journey deliberately ends in English. Begin a separate RU
 // project-entry journey so project-link assertions verify locale propagation,
 // not the stale locale from the prior test case.
 await page.goto(origin+"/ru/app/messages?section=ai",{waitUntil:"domcontentloaded",timeout:75000});
 await chat.waitFor({state:"visible",timeout:30000});
 await expect.poll(()=>chat.getAttribute("lang")).toBe("ru");
 await chat.locator('[data-hh-ai-landing]').waitFor({state:"visible",timeout:15000});
 // Exercise the six current project cards and their one-question / four-choice
 // flows. The retired generic data-hh-ai-choice links stay hidden by design.
 const resetViaMore=async()=>{
   const more=chat.locator('details[data-hh-ai-more]');
   await more.waitFor({state:"visible",timeout:15000});
   if(await more.evaluate(node=>!node.open)) await more.locator(":scope > summary").click();
   // The More menu also contains legitimate voice/psychologist actions.
   // Require exactly one accessible Reset, not exactly one button total.
   const resetButtons=more.getByRole("button",{name:"Новый разговор",exact:true});
   await expect(resetButtons).toHaveCount(1);
   await resetButtons.click();
   if(await more.evaluate(node=>node.open)) await more.locator(":scope > summary").click();
   await chat.locator('[data-hh-ai-landing]').waitFor({state:"visible",timeout:15000});
   await expect.poll(()=>chat.locator('[data-hh-chat-turn="user"]').count()).toBe(0);
 };
 // Owner screenshot regression, on this isolated guest WebKit session only.
 const assistantReplies=log.locator('[data-hh-ai-assistant-message], [data-hh-chat-turn="assistant"]');
 const sendDialogue=async(text,confirmStart=false)=>{
   const before=await assistantReplies.count();
   await chat.locator('[data-hh-ai-chat-composer] textarea').fill(text);
   await chat.locator('[data-hh-ai-chat-composer] button[type="submit"]').click();
   if(confirmStart)await confirmGuestWaveStart();
   await expect.poll(()=>assistantReplies.count()).toBeGreaterThan(before);
 };
 for(const path of ["therapy","consultation","goal"]){
   await resetViaMore();
   const pathChoice=chat.locator('[data-hh-genie-path-choice="'+path+'"]');
   const legacyMenu=pathChoice.locator('xpath=ancestor::details[1]');
   await expect(legacyMenu).toHaveCount(1);
   if(await legacyMenu.evaluate(node=>!node.open)) await legacyMenu.locator(':scope > summary').click();
   await expect(pathChoice).toBeVisible();
   await pathChoice.click();
   await confirmGuestWaveStart();
   if(path==="goal")await expect(chat.locator('[data-hh-wave-goal-menu]')).toBeVisible();
   else{
     await expect(assistantReplies.last()).toContainText(path==="therapy"?"выслушать":"разберёмся");
     await expect(chat.locator('[data-hh-wave-goal-menu]')).toHaveCount(0);
   }
 }
 await resetViaMore();
 await sendDialogue("Привет");
 const entryMenu=chat.locator('[data-hh-wave-entry-menu]');
 await expect(entryMenu).toBeVisible();
 assert.deepEqual(await entryMenu.locator('[data-hh-wave-journey]').allTextContents(),journeyLabels);
 await entryMenu.locator('[data-hh-wave-journey="consultation"]').click();
 await confirmGuestWaveStart();
 await expect(assistantReplies.last()).toContainText("разберёмся");
 for(let step=1;step<=7;step++){
   await resetViaMore();
   await sendDialogue(step%2===1?"Хочу денег":"Дай денег",true);
   const menu=chat.locator('[data-hh-wave-goal-menu]');
   await expect(menu).toBeVisible();
   await expect(menu.locator('[data-hh-wave-goal-step]')).toHaveCount(7);
   await expect(menu.locator('[data-hh-wave-goal-closing]')).toHaveText("Можем начать с 1 пункта.");
   const choice=menu.locator('[data-hh-wave-goal-step="'+step+'"]');
   const rect=await choice.boundingBox();
   assert.ok(rect&&rect.height>=44,"goal step "+step+" remains touch accessible");
   await choice.click();
   await expect(assistantReplies.last()).toContainText(/финанс/iu);
   await expect(choice).toBeDisabled();
 }
 await resetViaMore();
 await sendDialogue("Хочу денег",true);
 await sendDialogue("Да");
 await expect(assistantReplies.last()).toContainText("Понять, что происходит, и выбрать цель");
 await sendDialogue("Доход");
 await expect(chat.locator('[data-hh-wave-goal-menu]')).toHaveCount(1);
 results.push({journey:"Three needs → money → seven real clickable stages and Yes → retained financial conversation",passed:true});
 await resetViaMore();
 const openProject=async(id)=>{
   await resetViaMore();
   // The six legacy projects are intentionally inside a collapsed accessible
   // “More ways Ali can help” disclosure on the conversation-first landing.
   // Test the real disclosure, rather than waiting for a hidden button.
   const tools=chat.locator("details[data-hh-alchemist-tools]");
   const more=chat.locator("details[data-hh-ai-more]");
   await more.waitFor({state:"visible",timeout:15000});
   if(await more.evaluate(node=>!node.open))await more.locator(":scope > summary").click();
   await tools.waitFor({state:"visible",timeout:15000});
   if(await tools.evaluate(node=>!node.open))await tools.locator(":scope > summary").click();
   await chat.locator('[data-hh-ai-project="'+id+'"]').waitFor({state:"visible",timeout:15000});
   await chat.locator('[data-hh-ai-project="'+id+'"]').click();
   // Sessions has a goal-first two-step intake; other projects use one-step choices.
   const options=id==="sessions"?
     chat.locator("[data-hh-session-goal-options]"):
     chat.locator('[data-hh-project-step="'+id+'"]');
   await options.waitFor({state:"visible",timeout:15000});
   const choices=id==="sessions"?
     chat.locator("[data-hh-session-goal-choice]"):
     chat.locator("[data-hh-project-choice]");
   assert.ok(await choices.count()<=4,
     id+" must expose no more than four short choices");
 };
 await openProject("practice");
 await chat.locator('[data-hh-project-choice="stress"]').click();
 const practiceLink=chat.locator('[data-hh-ihelp-link]');
 await practiceLink.waitFor({state:"visible",timeout:15000});
 await expect.poll(()=>chat.getAttribute("lang")).toBe("ru");
 assert.equal(await practiceLink.getAttribute("href"),"/ru/courses/antistress",
   "Practice route follows the Russian conversation language");

 await openProject("hint");
 await chat.locator('[data-hh-project-choice="life"]').click();
 await expect.poll(()=>chat.locator('[data-hh-ai-assistant-message]').count()).toBeGreaterThan(0);
 assert.equal(await chat.locator("textarea").evaluate(node=>document.activeElement===node),
   true,"Get a hint asks one question and focuses the same unsent composer");

 await openProject("test");
 await chat.locator('[data-hh-project-choice="stress"]').click();
 const testJourney=chat.locator('[data-hh-messenger-test-chat]');
 await testJourney.waitFor({state:"visible",timeout:15000});

 await openProject("mytube");
 await chat.locator('[data-hh-project-choice="calm"]').click();
 const mytubeLink=chat.locator('[data-hh-ihelp-link]');
 await mytubeLink.waitFor({state:"visible",timeout:15000});
 assert.equal(await mytubeLink.getAttribute("href"),"/ru/mytube?goal=stress",
   "MyTube uses the existing topic-filtered catalogue in Russian");

 await openProject("sessions");
 await chat.locator('[data-hh-session-goal-choice="personal"]').click();
 const sessionComposer=chat.locator("textarea");
 await sessionComposer.fill("Хочу разобраться в сложном личном выборе и понять, как поступить дальше.");
 await chat.locator('button[type="submit"]').click();
 const sessionLink=chat.locator('[data-hh-session-offer="free-review"]');
 await sessionLink.waitFor({state:"visible",timeout:15000});
 assert.equal(await sessionLink.getAttribute("href"),"/ru/services/free-situation-review",
   "Sessions asks for a goal and outcome before offering the free review route in Russian");

 // iPhone keyboard regression: after the goal-first Sessions dialogue and the
 // actual assistant's response, keep the whole reply visible above the composer.
 const fullAssistantReply=chat.locator('[data-hh-ai-assistant-message]').last();
 await fullAssistantReply.waitFor({state:"visible",timeout:15000});
 await expect(sessionComposer).toBeEnabled({timeout:15000});
 await sessionComposer.focus();
 await expect(sessionComposer).toBeFocused({timeout:10000});
 await page.setViewportSize({width:390,height:360});
 await page.waitForFunction(()=>{
   const thread=document.querySelector('[data-hh-agent-preview] [role="log"]');
   const replies=thread?.querySelectorAll('[data-hh-ai-assistant-message]');
   const reply=replies?.[replies.length-1];
   if(!thread||!reply)return false;
   const bounds=thread.getBoundingClientRect(),bubble=reply.getBoundingClientRect();
   // The end of the latest answer must be visible above the composer.
   // A user-action card can follow the answer, so requiring the entire
   // transcript to be at its scroll tail rejects a usable, focused chat.
   return thread.clientHeight>0&&bubble.height>0&&
     bubble.bottom<=bounds.bottom+2&&bubble.bottom>=bounds.top+8;
 },null,{timeout:15000});
 assert.equal(await fullAssistantReply.evaluate(node=>getComputedStyle(node).flexShrink),"0",
   "iPhone keyboard must not shrink or clip the assistant reply");
 await sessionComposer.blur();
 await page.setViewportSize({width:390,height:844});
 await page.waitForFunction(()=>document.querySelector('.hh-messages-page')?.dataset.hhMobileKeyboardOpen==='false');
 results.push({journey:"Sessions goal-first → keyboard viewport → full AI reply visible",passed:true});

 // After the goal-first Sessions exchange, Ali's mobile sections remain
 // a deliberate disclosure. Expand them with a real user tap before Orders.
 await messengerMenu.waitFor({state:"visible",timeout:30000});
 if(!(await messengerTabs.isVisible())){
   assert.equal(await messengerMenu.getAttribute("aria-expanded"),"false",
     "Ali menu must report collapsed state after the Sessions conversation");
   await messengerMenu.click();
 }
 await messengerTabs.waitFor({state:"visible",timeout:30000});
 assert.equal(await messengerMenu.getAttribute("aria-expanded"),"true",
   "Chats and Clients stay behind the mobile menu until expanded");
 await page.locator('[data-chat-top-tabs] button[aria-controls="hh-personal-chats-panel"]').click();
 await page.locator('#personal-chats-tab-orders').click();
 await page.locator("#hh-orders-panel").waitFor({state:"visible"});
 await page.locator('[data-chat-top-tabs] button[aria-controls="hh-clients-panel"]').click();
 await page.locator("#hh-clients-panel").waitFor({state:"visible"});
 await page.locator("[data-hh-unified-dock]").waitFor({state:"visible",timeout:15000});
 assert.equal(await page.locator("[data-hh-unified-dock]:visible").count(),1);
 await page.locator("[data-unified-dock-item=practice]").click();
 await page.waitForURL(/\/ru\/shamanica\/?$/,{timeout:30000});

 const shamanicaHome=page.locator("[data-shamanica-mobile]");
 await shamanicaHome.waitFor({state:"visible",timeout:30000});
 // The approved first viewport is a six-object alchemist cabinet; the
 // unchanged three-step quiz and film open only when the user expands details.
 await page.evaluate(async()=>{
  window.scrollTo({top:0,behavior:"instant"});
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
 });
 const mirrorScreen=await page.evaluate(()=>{
  const cards=[...document.querySelectorAll("[data-shamanica-service]")];
  const answers=[...document.querySelectorAll("[data-shamanica-answer]")];
  const video=document.querySelector("[data-shamanica-mobile] video");
  return {
   cards:cards.length,choices:answers.length,
   photoCards:answers.every(a=>!!a.querySelector("img")),
   video:!!video&&video.getAttribute("preload")==="none",
   next:!!document.querySelector("[data-shamanica-next]"),
   promo:!!document.querySelector("[data-sitewide-antistress-banner]"),
   overflowX:document.documentElement.scrollWidth-innerWidth
  };
 });
 assert.equal(mirrorScreen.cards,6,"Shamanic retains all six photographic service entrances");
 assert.equal(mirrorScreen.choices,4,"Shamanic initial question keeps four real goals");
 assert.ok(mirrorScreen.photoCards&&mirrorScreen.video&&mirrorScreen.next,
  "Shamanic must show playable media, visual answers and Next: "+JSON.stringify(mirrorScreen));
 assert.equal(mirrorScreen.promo,false,"Shamanic must not show the redundant promo ribbon");
 assert.ok(mirrorScreen.overflowX<=2,"Shamanic must not scroll horizontally: "+JSON.stringify(mirrorScreen));
 await page.screenshot({path:folder+"/shamanica-first-screen-ru-390-webkit.png",fullPage:false,animations:"disabled"});
 results.push({journey:"Shamanic six-shelf alchemist first screen",mirrorScreen,passed:true});
 // #5813 and #5859 approved artifact heroes for personal and business.
 // #5833 routes both header help buttons to the existing shared consultant.
 const verifyShamanicHelp=async(root)=>{
   const trigger=root.locator('[data-shamanica-ihelp-trigger]');
   await expect(trigger).toBeVisible();
   await expect(trigger).toHaveAttribute("aria-haspopup","dialog");
   await expect(trigger).toHaveAttribute("aria-controls","hh-ihelp-panel");
   await trigger.click();
   const dialog=page.locator('[data-hh-ihelp-dialog]:visible');
   await dialog.waitFor({state:"visible",timeout:15000});
   await dialog.locator('header button[aria-label]').first().click();
   await dialog.waitFor({state:"hidden",timeout:15000});
 };
 const verifyArtifactHero=async(root,audience)=>{
   const previous=page.viewportSize();
   const folds=[];
   for(const width of [320,353,390,430]){
     await page.setViewportSize({width,height:768});
     await page.evaluate(async()=>{
       window.scrollTo({top:0,behavior:"instant"});
       await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
     });
     const hero=root.locator('[data-shamanic-artifact-hero]');
     await expect(hero).toBeVisible();
     await expect(hero.locator('#shamanica-hero-title')).not.toBeEmpty();
     const explore=hero.locator('[data-shamanic-explore-artifacts]');
     const request=hero.locator('[data-shamanic-request-session]');
     await expect(explore).toBeVisible();
     await expect(request).toBeVisible();
     assert.equal(await explore.getAttribute('href'),audience==='self'?'#shamanic-artifact-list':'#business-artifact-list');
     const fold=await page.evaluate(()=>{
       const hero=document.querySelector('[data-shamanic-artifact-hero]');
       const image=hero?.firstElementChild;
       const rect=hero?.getBoundingClientRect();
       const dock=document.querySelector('[data-hh-unified-dock]')?.getBoundingClientRect();
       const actions=[...hero.querySelectorAll('[data-shamanic-explore-artifacts], [data-shamanic-request-session]')].map(el=>el.getBoundingClientRect());
       return {left:rect?.left,right:rect?.right,top:rect?.top,dockTop:dock?.top,actionsBottom:Math.max(...actions.map(rect=>rect.bottom)),
         image:image?getComputedStyle(image).backgroundImage:'',
         overflowX:document.documentElement.scrollWidth-innerWidth};
     });
     assert.ok(fold.left>=-2&&fold.right<=width+2&&fold.top>=0&&fold.top<768,
       "Approved artifact hero must fit the viewport at "+width+": "+JSON.stringify(fold));
     assert.ok(fold.actionsBottom<=fold.dockTop-4,"Artifact actions must clear the dock at "+width+": "+JSON.stringify(fold));
     assert.ok(fold.overflowX<=2,"No sideways overflow at "+width+": "+JSON.stringify(fold));
     assert.ok(fold.image.includes(audience==='self'?'shamanic-owner-artifact-hero-20261127.webp':'report-lighthouse-coast.webp'),
       "Approved hero photo for "+audience+": "+JSON.stringify(fold));
     folds.push({width,left:fold.left,right:fold.right,top:fold.top});
   }
   if(previous)await page.setViewportSize(previous);
   const request=root.locator('[data-shamanic-request-session]');
   assert.equal(await request.getAttribute('aria-expanded'),'false');
   await request.click();
   assert.equal(await request.getAttribute('aria-expanded'),'true');
   const contact=root.locator('[data-shamanic-session-contact]');
   await expect(contact).toBeVisible();
   for(const channel of ['whatsapp','telegram']){
     const link=contact.locator('[data-messenger-only-channel="'+channel+'"]');
     await expect(link).toBeVisible();
     assert.match(await link.getAttribute('href'),/^https:\/\//);
   }
   await request.click();
   await expect(contact).toBeHidden();
   return folds;
 };
 await verifyShamanicHelp(shamanicaHome);
 const personalFolds=await verifyArtifactHero(shamanicaHome,'self');
 const personalCards=shamanicaHome.locator('[data-shamanica-service]');
 assert.equal(await personalCards.count(),6,"Personal keeps six working service entrances");
 const personalPhotos=await personalCards.evaluateAll(cards=>cards.map(card=>
   getComputedStyle(card.firstElementChild).backgroundImage));
 assert.equal(personalPhotos.filter(src=>src.includes('shamanic-owner-category-crops-20261127.webp')).length,4,
   "Four owner-approved personal photo crops remain");
 assert.equal(personalPhotos.filter(src=>src.includes('shamanic-genie-cards-personal.webp')).length,2,
   "Energy and Academy retain their existing photos");
 results.push({journey:"Shamanic personal artifact hero, help and six photo entrances",folds:personalFolds,passed:true});
 const mainNav=shamanicaHome.locator('[data-academy-navigation]');
 await expect(mainNav).toBeVisible();
 assert.deepEqual(await mainNav.locator('[data-academy-primary]').evaluateAll(nodes=>nodes.map(node=>node.dataset.academyPrimary)),
   ['diagnostics','study','mysteries','myvideo']);
 assert.deepEqual(await mainNav.locator('[data-academy-secondary]').evaluateAll(nodes=>nodes.map(node=>node.dataset.academySecondary)),
   ['tao-advice','free-reading','deep-analyses']);
 await expect(mainNav.locator('[data-academy-primary="diagnostics"]')).toHaveAttribute('aria-current','true');
 const reikiBase='/ru/academy/principles-of-energywork';
 for(const [id,href] of [['tao-advice','/ru/shamanica/guidance'],['free-reading',reikiBase+'?section=free-reading'],['deep-analyses',reikiBase+'?section=deep-analyses']]){
   await expect(mainNav.locator('[data-academy-secondary="'+id+'"]')).toHaveAttribute('href',href);
 }
 await mainNav.locator('[data-academy-secondary="deep-analyses"]').click();
 await page.waitForURL(url=>url.pathname===reikiBase&&url.searchParams.get('section')==='deep-analyses',{timeout:45000});
 await expect(page.locator('[data-reiki-service-panel="readings"]')).toBeVisible();
 await expect(page.locator('[data-reading-option="iching"]')).toHaveCount(0);
 await expect(page.locator('[data-academy-secondary="deep-analyses"]')).toHaveAttribute('aria-current','page');
 await page.locator('[data-academy-secondary="free-reading"]').click();
 await expect(page.locator('[data-reading-option="iching"]')).toBeVisible();
 await expect(page.locator('[data-readings-personalized]')).toHaveCount(0);
 await page.locator('[data-academy-primary="study"]').click();
 await expect(page.locator('[data-academy-secondary]')).toHaveCount(4);
 await expect(page.locator('[data-academy-secondary="free"]')).toHaveAttribute('aria-current','page');
 await page.locator('[data-academy-primary="mysteries"]').click();
 await expect(page.locator('[data-academy-secondary]')).toHaveCount(8);
 await page.locator('[data-academy-secondary="mysteries-egyptian"]').click();
 await expect(page.locator('[data-temple-tradition-panel="egyptian"]')).toBeVisible();
 await page.locator('[data-academy-secondary="mysteries-energy"]').click();
 await page.locator('main[data-academy-section="mysteries-energy"] a[href="/ru/services?resource=artifacts"]').click();
 await expect(page.locator('[data-artifact-option="god-channels"]')).toBeVisible();
 await page.locator('[data-resources-artifacts-view="grid"] a[href="/ru/services?resource=artifacts&tradition=taoist"]').click();
 await expect(page.locator('[data-artifact-option="daoist-scrolls"]')).toBeVisible();
 await expect(page.locator('[data-artifact-option="god-channels"]')).toHaveCount(0);
 await page.goto(origin+reikiBase+"?section=taoist",{waitUntil:"domcontentloaded",timeout:75000});
 await page.waitForURL(url=>url.pathname==="/ru/services"&&url.searchParams.get("tradition")==="taoist");
 await expect(page.locator('[data-artifact-option="daoist-scrolls"]')).toBeVisible();
 await page.goto(origin+reikiBase,{waitUntil:"domcontentloaded",timeout:75000});
 await page.locator('[data-academy-primary="myvideo"]').click();
 await expect(page.locator('[data-academy-video]')).toBeVisible();
 assert.deepEqual(await page.locator('[data-academy-video-topic]').evaluateAll(nodes=>nodes.map(node=>node.dataset.academyVideoTopic)),['energy','money','egypt','greek']);
 await expect(page.locator('[data-academy-video-mode="practices"]')).toHaveAttribute('aria-current','page');
 await expect(page.locator('[data-mytube-format-tabs]')).toHaveCount(0);
 await expect(page.locator('[data-mytube-category-rail]')).toHaveCount(0);
 await page.locator('[data-academy-video-mode="courses"]').click();
 await expect(page.locator('[data-academy-video-courses]')).toBeVisible();
 for(const topic of ['energy','money','egypt','greek']){
   const topicLink=page.locator('[data-academy-video-topic="'+topic+'"]');
   await topicLink.click();
   // The feed mode is already active during a soft topic navigation. Wait
   // for the *selected topic* and URL, not merely the unchanged courses tab.
   await page.waitForURL(url=>url.searchParams.get('topic')===topic&&url.searchParams.get('feed')==='courses');
   await expect(topicLink).toHaveAttribute('aria-current','page');
   await expect(page.locator('[data-academy-video-mode="courses"]')).toHaveAttribute('aria-current','page');
   const cards=page.locator('[data-academy-video-course]');
   await expect(cards.first()).toBeVisible();
   // Observe one committed DOM snapshot: separate queries can compare IDs
   // from the old topic with images from the new topic.
   const snapshot=await cards.evaluateAll(nodes=>nodes.map(node=>({id:node.dataset.academyVideoCourse,images:node.querySelectorAll('img').length,headings:node.querySelectorAll('h2').length})));
   const ids=snapshot.map(card=>card.id);
   assert.ok(ids.length>0&&ids.every(Boolean),'nonempty course cards: '+topic);
   assert.equal(ids.length,new Set(ids).size,'one card per whole course: '+topic);
   for(const card of snapshot){assert.equal(card.images,1,'one image per course: '+topic+'/'+card.id);assert.equal(card.headings,1,'one heading per course: '+topic+'/'+card.id);}
 }
 await page.locator('[data-academy-video-mode="practices"]').click();
 await expect(page.locator('[data-academy-video-courses]')).toHaveCount(0);
 await expect(page.locator('[data-academy-video-topic="greek"]')).toHaveAttribute('aria-current','page');
 await page.goto(origin+'/ru/shamanica',{waitUntil:'domcontentloaded',timeout:75000});
 await expect(shamanicaHome.locator('[data-academy-primary="diagnostics"]')).toBeVisible();
 await shamanicaHome.locator('[data-shamanic-business-link]').click();
 await page.waitForURL(/\/ru\/shamanica\/business\/?$/,{timeout:45000});
 const businessCabinet=page.locator("[data-shamanica-business] [data-business-cabinet-shelves]");
 await businessCabinet.waitFor({state:"visible",timeout:30000});
 await verifyShamanicHelp(shamanicaHome);
 const businessFolds=await verifyArtifactHero(shamanicaHome,'business');
 const artifactCards=businessCabinet.locator('[data-business-artifact-category]');
 assert.equal(await artifactCards.count(),4,"Business keeps the four approved artifact categories");
 assert.equal(await artifactCards.locator('img').count(),4,"Each approved category has a real photo");
 const businessCards=businessCabinet.locator("[data-business-shelf]");
 assert.equal(await businessCards.count(),6,"Six existing business services remain available");
 const moreServices=businessCards.first().locator('xpath=ancestor::details[1]');
 assert.equal(await moreServices.count(),1);
 if(await moreServices.evaluate(node=>!node.open))await moreServices.locator(':scope > summary').click();
 assert.deepEqual(await businessCards.evaluateAll(nodes=>nodes.map(node=>node.dataset.businessShelf)),
   ["express","remedies","strategy","artifacts","energy","energywork"],
   "Business keeps all six distinct existing services");
 await page.screenshot({path:folder+"/shamanica-business-artifacts-ru-390-webkit.png",fullPage:false,animations:"disabled"});
 await businessCards.first().click();
 const businessExpress=businessCabinet.locator('[data-business-second-level="express"]');
 await businessExpress.waitFor({state:"visible",timeout:15000});
 const expressChoices=await businessExpress.locator("[data-business-subservice]").allTextContents();
 assert.equal(expressChoices.length,5,"Express business opens five real pricing choices");
 for(const price of ["FREE","45 CAD","75 CAD","200 CAD","300 CAD"]){
   assert.ok(expressChoices.some(label=>label.includes(price)),"Approved business offer price: "+price);
 }
 assert.equal(await businessCabinet.locator('[data-business-get-details="express"]').count(),1,
   "Express options retain their existing WhatsApp/Telegram Get details handoff");
 await businessCabinet.locator("[data-business-back-to-shelves]").click();
 assert.equal(await businessCabinet.locator("[data-business-shelf]").count(),6,
   "Business Back returns to the six categories");
 // Both audiences retain the same shared iHelp interaction in all locales.
 for(const locale of ['en','es']){
   for(const suffix of ['', '/business']){
     await page.goto(origin+'/'+locale+'/shamanica'+suffix,{waitUntil:'domcontentloaded',timeout:75000});
     await shamanicaHome.waitFor({state:'visible',timeout:30000});
     assert.equal(await shamanicaHome.getAttribute('lang'),locale);
     await verifyShamanicHelp(shamanicaHome);
     await expect(shamanicaHome.locator('#shamanica-hero-title')).not.toBeEmpty();
   }
 }
 await page.goto(origin+'/ru/shamanica/business',{waitUntil:'domcontentloaded',timeout:75000});
 await page.locator('[data-shamanica-mobile] nav[aria-label="Audience"] a[href="/ru/shamanica"]').click();
 await page.waitForURL(/\/ru\/shamanica\/?$/,{timeout:45000});
 await shamanicaHome.waitFor({state:"visible",timeout:30000});
 results.push({journey:"Shamanic Business artifact hero → existing services → five prices → Back → Personal",
   folds:businessFolds,passed:true});

 const originalShamanicaViewport=page.viewportSize();
 await shamanicaHome.locator("[data-shamanica-extras] > summary").click();
 await page.setViewportSize({width:353,height:768});
 await page.evaluate(async()=>{
  window.scrollTo({top:0,behavior:"instant"});
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
 });
 const readablePhone=await page.evaluate(()=>{
  const answers=[...document.querySelectorAll("[data-shamanica-answer]")];
  const services=[...document.querySelectorAll("[data-shamanica-service]")];
  const labels=[...document.querySelectorAll("[data-hh-unified-dock] [data-unified-dock-item] span")];
  const measure=element=>element?parseFloat(getComputedStyle(element).fontSize):0;
  return {
   minAnswerFont:Math.min(...answers.map(measure)),
   minAnswerPhoto:Math.min(...answers.map(x=>x.querySelector("img")?.getBoundingClientRect().height??0)),
   minServiceHeading:Math.min(...services.map(x=>measure(x.querySelector("strong")))),
   minDockLabel:Math.min(...labels.map(el=>parseFloat(getComputedStyle(el,"::after").fontSize))),
   overflowX:document.documentElement.scrollWidth-innerWidth
  };
 });
 assert.ok(readablePhone.minAnswerFont>=12.5,"Shamanic choices must remain readable: "+JSON.stringify(readablePhone));
 assert.ok(readablePhone.minAnswerPhoto>=60,"Shamanic option photos must remain visible: "+JSON.stringify(readablePhone));
 assert.ok(readablePhone.minServiceHeading>=12,"Shamanic categories must remain readable: "+JSON.stringify(readablePhone));
 assert.ok(readablePhone.minDockLabel>=10,"Shamanic dock labels must remain readable: "+JSON.stringify(readablePhone));
 assert.ok(readablePhone.overflowX<=2,"Shamanic phone has no horizontal overflow: "+JSON.stringify(readablePhone));
 // Selection is explicit. No old automatic jump on card tap.
 await shamanicaHome.locator('[data-shamanica-answer="relationships"]').click();
 assert.equal(await shamanicaHome.locator("[data-shamanica-quiz]").getAttribute("data-quiz-step"),"1");
 assert.equal(await shamanicaHome.locator('[data-shamanica-answer="relationships"]').getAttribute("aria-pressed"),"true");
 await shamanicaHome.locator("[data-shamanica-next]").click();
 assert.equal(await shamanicaHome.locator("[data-shamanica-quiz]").getAttribute("data-quiz-step"),"2");
 await shamanicaHome.locator('[data-shamanica-quiz] button[aria-label="Назад"]').click();
 assert.equal(await shamanicaHome.locator("[data-shamanica-quiz]").getAttribute("data-quiz-step"),"1");
 await page.screenshot({path:folder+"/shamanica-readable-353x768-webkit.png",fullPage:false,animations:"disabled"});
 results.push({journey:"Shamanic readable photo quiz with explicit Next and back",readablePhone,passed:true});
 if(originalShamanicaViewport)await page.setViewportSize(originalShamanicaViewport);
 assert.equal(await shamanicaHome.locator("[data-shamanica-service]").count(),6,
   "Shamanic has exactly six approved functional shelves");
 // The approved Shamanic category is an in-page two-stage selector, not
 // the old immediate navigation. Exercise category → subcategories → the
 // unchanged three concrete priced Details/Order offers without quiz answers.
 const energyEntrance=shamanicaHome.locator('[data-shamanica-service="energy"]');
 assert.equal(await energyEntrance.evaluate(node=>node.tagName),"BUTTON",
   "Category is an interactive in-page selector, not a stale direct href");
 await energyEntrance.click();
 const energySubcategories=shamanicaHome.locator('[data-shamanica-subcategories="energy"]');
 await energySubcategories.waitFor({state:"visible",timeout:30000});
 assert.equal(new URL(page.url()).pathname,"/ru/shamanica",
   "Category tap reveals a local second level, not another page");
 assert.equal(await shamanicaHome.locator("[data-shamanica-service]").count(),0,
   "Subcategory choices replace the six category buttons");
 assert.equal(await energySubcategories.locator("[data-shamanica-subcategory]").count(),3,
   "Energy shows three real next-step service choices");
 assert.equal(await energySubcategories.locator('[data-shamanica-subcategory="energy-0"]').getAttribute("href"),
   "/ru/services/remote-energy-support",
   "First energy choice opens the existing booking service");
 const energyAll=energySubcategories.locator('a[href="/ru/shamanica/results?category=energy"]');
 assert.equal(await energyAll.count(),1,
   "All-services action keeps the original three priced offer page reachable");
 await energySubcategories.locator("button").click();
 assert.equal(await shamanicaHome.locator("[data-shamanica-service]").count(),6,
   "Back restores all six category buttons");
 await shamanicaHome.locator('[data-shamanica-service="academy"]').click();
 const academySubcategories=shamanicaHome.locator('[data-shamanica-subcategories="academy"]');
 await academySubcategories.waitFor({state:"visible",timeout:15000});
 assert.equal(await academySubcategories.locator("[data-shamanica-subcategory]").count(),4,
   "Academy keeps the four existing course pathways");
 await academySubcategories.locator("button").click();
 const guidanceEntrance=shamanicaHome.locator('nav[data-shamanic-practice-library] a[href="/ru/shamanica/guidance"]');
 await expect(guidanceEntrance).toHaveAttribute("href","/ru/shamanica/guidance");
 await guidanceEntrance.click();
 await expect(page).toHaveURL(origin+"/ru/shamanica/guidance");
 const tao=page.locator('[data-taoist-advice]');
 await expect(tao.locator("textarea")).toBeVisible();
 await expect(page.locator('[data-academy-secondary="tao-advice"]')).toHaveAttribute("aria-current","page");
 await tao.locator("textarea").fill("Как выбрать направление в работе?");
 await tao.locator('form button[type="submit"]').click();
 await expect(tao.locator('[data-ideas-aphorism-id]')).toHaveCount(3);
 await expect(tao.locator('[data-ideas-dao]')).toBeVisible();
 await tao.locator('[data-ideas-dao] button').click();
 await expect(tao.locator('[data-ideas-dao-expanded]')).toBeVisible();
 await expect(tao.locator('[data-ideas-dao-meaning] article')).toHaveCount(3);
 await expect(tao.locator('[data-ideas-dao-reading] h3')).toBeVisible();
 await page.goBack({waitUntil:"domcontentloaded"});
 await expect(page).toHaveURL(origin+"/ru/shamanica");
 await expect(guidanceEntrance).toBeVisible();
 await shamanicaHome.locator('[data-shamanica-service="energy"]').click();
 await shamanicaHome.locator('[data-shamanica-subcategories="energy"] a[href="/ru/shamanica/results?category=energy"]').click();
 await page.waitForURL(url => url.pathname==="/ru/shamanica/results" &&
   url.searchParams.get("category")==="energy",{timeout:45000});
 const categoryOffers=page.locator('[data-shamanica-category-offers="energy"]');
 await categoryOffers.waitFor({state:"visible",timeout:30000});
 assert.equal(await categoryOffers.locator("[data-support-uniform-card]").count(),3);
 assert.equal(await categoryOffers.locator("[data-service-price]").count(),3);
 assert.equal(await categoryOffers.locator("[data-support-uniform-photo] img").count(),3);
 assert.equal(await categoryOffers.locator("[data-service-card-controls]").count(),3);
 assert.equal(await page.locator("[data-recommended-service]").count(),0,
   "Clicking a category shows only that category's concrete offers, not quiz priorities");
 const firstOffer=categoryOffers.locator("[data-support-uniform-card]").first();
 await firstOffer.locator("[data-service-card-controls] button").first().click();
 assert.equal(await firstOffer.locator("[data-service-card-details]:visible").count(),1);
 await firstOffer.locator("[data-service-card-controls] button").nth(1).click();
 assert.equal(await firstOffer.locator("[data-service-card-order]:visible").count(),1);
 assert.ok(await firstOffer.locator("[data-messenger-only-channel]").count()>=1,
   "Order must expose a real messenger handoff");
 // The 320px first-fold acceptance measures the compact, *collapsed* list.
 // First prove the real Order panel and messenger handoff, then close it using
 // the same accessible user control; do not fake visibility or change styles.
 await firstOffer.locator("[data-service-card-controls] button").nth(1).click();
 assert.equal(await firstOffer.locator('[data-service-card-controls] button').nth(1).getAttribute("aria-expanded"),"false",
   "Order control must collapse back to the one-screen service cards");
 assert.equal(await firstOffer.locator("[data-service-card-order]:visible").count(),0,
   "Expanded Order panel must close before compact first-fold acceptance");
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),
   "Shamanic service list must not overflow mobile width");
 // The 3 compact offers AND their category heading must fit above the fixed
 // dock in the collapsed state on a normal iPhone (including the owner 353px).
 const originalCategoryViewport=page.viewportSize();
 for(const width of [320,353,390,430]){
   await page.setViewportSize({width,height:768});
   await page.evaluate(async()=>{
     window.scrollTo({top:0,behavior:"instant"});
     await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
   });
   const geometry=await page.evaluate(()=>{
     const boxes=[...document.querySelectorAll('[data-shamanica-category-offers="energy"] [data-support-uniform-card]')];
     const nav=document.querySelector("[data-hh-unified-dock]");
     const title=document.querySelector("[data-shamanica-results-title]");
     const tabs=document.querySelector("[data-shamanica-category-nav]");
     const inside=(child,parent)=>{
       const a=child?.getBoundingClientRect(),b=parent?.getBoundingClientRect();
       return !!a&&!!b&&a.left>=b.left-2&&a.right<=b.right+2&&a.top>=b.top-2&&a.bottom<=b.bottom+2;
     };
     return {
       titleTop:title?.getBoundingClientRect().top,
       tabsBottom:tabs?.getBoundingClientRect().bottom,
       dockTop:nav?.getBoundingClientRect().top,
       overflowX:document.documentElement.scrollWidth-innerWidth,
       cards:boxes.map(el=>({
         top:el.getBoundingClientRect().top,bottom:el.getBoundingClientRect().bottom,
         buttonsInside:inside(el.querySelector("[data-service-card-controls]"),el),
         photoInside:inside(el.querySelector("[data-support-uniform-photo]"),el),
         priceInside:inside(el.querySelector("[data-service-price]"),el)
       }))
     };
   });
   assert.equal(geometry.cards.length,3,"Category always contains three real services");
   assert.ok(geometry.cards.every(c=>c.buttonsInside&&c.photoInside&&c.priceInside),
     "Compact Shamanic controls/photos/prices must remain inside their own cards: "+
       width+" "+JSON.stringify(geometry));
   assert.ok(geometry.titleTop>=-1 && geometry.cards[2].bottom<=geometry.dockTop-4,
     "Shamanic category header + all three cards must clear fixed dock at "+width+
     "x768: "+JSON.stringify(geometry));
   assert.ok(geometry.overflowX<=2,
     "Shamanic category has no page overflow at "+width+": "+JSON.stringify(geometry));
   await page.screenshot({path:folder+"/shamanica-category-energy-"+width+"-webkit.png",
     fullPage:false,animations:"disabled"});
 }
 if(originalCategoryViewport)await page.setViewportSize(originalCategoryViewport);
 for(const lang of ["en","es"]){
   await page.goto(origin+"/"+lang+"/shamanica/results?category=learning",
     {waitUntil:"domcontentloaded",timeout:75000});
   await page.locator('[data-shamanica-category-offers="learning"]').waitFor({state:"visible",timeout:30000});
   assert.equal(await page.locator("[data-support-uniform-card]").count(),3,
     "Localized Shamanic category must contain three offers in "+lang);
 }
 await page.goto(origin+"/ru/shamanica",{waitUntil:"domcontentloaded",timeout:75000});
 await shamanicaHome.waitFor({state:"visible",timeout:30000});
 results.push({journey:"Shamanic category → three live priced offers → Details/Order; EN/ES routes",passed:true});

 await shamanicaHome.locator("[data-shamanica-extras] > summary").click();
 const shamanicaQuiz=shamanicaHome.locator("[data-shamanica-quiz]");
 await expect(shamanicaQuiz).toHaveAttribute("data-quiz-step","1");
 assert.equal(await shamanicaQuiz.locator("[data-shamanica-answer]").count(),4,
   "Shamanica asks the four requested goals in a compact 2-by-2 mobile quiz");
 await shamanicaQuiz.locator('[data-shamanica-answer="energy"]').click();
 await expect(shamanicaQuiz).toHaveAttribute("data-quiz-step","1");
 await expect(shamanicaQuiz.locator('[data-shamanica-answer="energy"]')).toHaveAttribute("aria-pressed","true");
 await shamanicaQuiz.locator("[data-shamanica-next]").click();
 await expect(shamanicaQuiz).toHaveAttribute("data-quiz-step","2");
 await shamanicaQuiz.locator('[data-shamanica-answer="learning"]').click();
 await expect(shamanicaQuiz.locator('[data-shamanica-answer="learning"]')).toHaveAttribute("aria-pressed","true");
 await shamanicaQuiz.locator("[data-shamanica-next]").click();
 await expect(shamanicaQuiz).toHaveAttribute("data-quiz-step","3");
 await shamanicaQuiz.locator('[data-shamanica-answer="free"]').click();
 await expect(shamanicaQuiz.locator('[data-shamanica-answer="free"]')).toHaveAttribute("aria-pressed","true");
 await shamanicaQuiz.locator("[data-shamanica-next]").click();
 await page.waitForURL(/\/ru\/shamanica\/results(?:\?|\/$)/,{timeout:45000});
 await page.locator("[data-shamanica-results]").waitFor({state:"visible",timeout:30000});
 assert.equal(await page.locator("[data-recommended-service]").count(),2,
   "Shamanica shows exactly two personal directions on a separate screen");
 // The previous Academy and its five-question learning quiz remain available
 // through their explicit legacy address; the new dock no longer targets it.
 await page.goto(origin+"/ru/holistic-support/mobile",{waitUntil:"domcontentloaded",timeout:75000});
 // Legacy Study offers the approved five-question learning quiz above the three Academy schools.
 // Verify the first question requires a real choice before advancing.
 const studyEntry=page.locator("[data-holistic-study-academy]");
 await studyEntry.waitFor({state:"visible",timeout:30000});
 assert.equal(await studyEntry.locator("[data-study-school-nav]").count(),3,
   "Practice opens three approved Academy learning pathways");
 assert.equal(await studyEntry.locator("[data-study-academy-group]").count(),3,
   "Practice lists the three grouped Academy programs");
 assert.equal(await studyEntry.locator("[data-study-academy-course]").count(),8,
   "Practice links to eight source-backed courses");
 const academyQuiz=studyEntry.locator('[data-study-mobile-quiz] [data-study-personalized-path]');
 await academyQuiz.waitFor({state:"visible",timeout:30000});
 assert.equal(await academyQuiz.getAttribute("data-study-step"),"1",
   "Approved Academy quiz starts at the first question");
 assert.equal(await academyQuiz.locator('[aria-current="step"]').count(),1,
   "The quiz exposes exactly one active step");
 const choices=academyQuiz.locator('[role="group"]').first().locator('button[aria-pressed]');
 assert.equal(await choices.count(),4,
   "The active first question offers four genuine choices, excluding the four recommendation-tab buttons");
 const nextStep=academyQuiz.locator('[data-study-next]');
 // Academy intentionally presets the published stress goal. Verify that
 // the selected choice enables Next and a real different answer replaces it.
 await expect(choices.first()).toHaveAttribute("aria-pressed","true");
 await expect(nextStep).toBeEnabled();
 await choices.nth(1).click();
 await expect(choices.first()).toHaveAttribute("aria-pressed","false");
 await expect(choices.nth(1)).toHaveAttribute("aria-pressed","true");
 await expect(nextStep).toBeEnabled();
 await nextStep.click();
 assert.equal(await academyQuiz.getAttribute("data-study-step"),"2",
   "Only a genuine selected first answer advances the Academy quiz");
 await studyEntry.locator('[data-study-school-nav="free"]').click();
 assert.equal(new URL(page.url()).hash,"#study-free",
   "Public Academy navigation reaches the free programs without a fake request");
 // The older consultation tabs are still accessible on their explicit view.
 await page.goto(origin+"/ru/holistic-support/mobile?view=meditation",
   {waitUntil:"domcontentloaded",timeout:75000});
 await page.locator("[data-support-practice-tabs]").waitFor({state:"visible",timeout:30000});
 assert.equal(await page.locator("[data-support-practice-tabs] > *").count(),3);
 await page.locator('[data-support-practice-tabs] button').nth(1).click();
 assert.equal(await page.locator('[data-support-practice-tabs] button').nth(1).getAttribute("aria-pressed"),"true");
 results.push({journey:"MyTube → Video → six real iChat choices → Orders/Clients → Shamanica quiz → published Academy",passed:true});
 // Both Home and Practice now share the original Practice visual dock,
 // with canonical Services and My Coach destinations.
 await page.goto(origin+"/ru",{waitUntil:"domcontentloaded",timeout:75000});
 const homeDock=page.locator("[data-hh-unified-dock]");
 await homeDock.waitFor({state:"visible",timeout:30000});
 assert.deepEqual(await homeDock.locator("[data-unified-dock-item]").evaluateAll(
   els=>els.map(el=>el.dataset.unifiedDockItem)),ids,
   "ordinary iPhone homepage has the same seven destinations as Practice");
 assert.equal(await page.locator(".mobile-bottom-navigation:visible").count(),0,
   "homepage does not mount a second old editorial footer");
 for(const at of ["bottom","top"]){
   await page.evaluate(value=>{
     const root=document.scrollingElement||document.documentElement;
     window.scrollTo({top:value==="bottom"?root.scrollHeight:0,behavior:"instant"});
   },at);
   await page.waitForFunction(()=>{
     const nav=document.querySelector("[data-hh-unified-dock]");
     const v=window.visualViewport;
     return nav && getComputedStyle(nav).position==="fixed" &&
       Math.abs(nav.getBoundingClientRect().bottom-(v?v.offsetTop+v.height:innerHeight))<=3;
   },null,{timeout:15000});
 }

 assert.equal(await page.locator("[data-hh-unified-dock]:visible").count(),1);
 await homeDock.locator('[data-unified-dock-item="services"]').click();
 await page.waitForURL(/\/ru\/services\/?$/,{timeout:45000});
 await page.locator('[data-unified-dock-item="services"][aria-current="page"]').waitFor({state:"visible",timeout:30000});
 assert.equal(await page.locator('[data-unified-dock-item="services"][aria-current="page"]').count(),1);
 assert.equal(await page.locator(".mobile-bottom-navigation:visible").count(),0);
 await homeDock.locator('[data-unified-dock-item="practice"]').click();
 await page.waitForURL(/\/ru\/shamanica\/?$/,{timeout:45000});
 await page.locator("[data-shamanica-mobile]").waitFor({state:"visible",timeout:30000});
 assert.equal(await page.locator("[data-shamanica-service]").count(),6);
 await expect(page.locator("[data-shamanica-quiz]")).toHaveAttribute("data-quiz-step","1");
 assert.equal(await page.locator("[data-support-practice-tabs]:visible").count(),0,
   "the approved Shamanica landing does not show the old Support top menu");
 assert.equal(await page.locator("[data-hh-unified-dock]:visible").count(),1);
 assert.equal(await page.locator('[data-hh-unified-dock] [data-unified-dock-item]').count(),7);
 results.push({journey:"Holistic House Home → Services → Shamanica with one seven-tab dock",passed:true});

 // Profile unification: both Home and Practice open the existing private hub.
 // The protected CSP transition must remain a full server-authorized reload.
 // This runner has no private account infrastructure. Exercise both actual
 // public fallback states explicitly without changing API authentication.
 const myPageApi='**/api/app/my-page';
 let myPageStatus=503;
 const myPageFallback=route=>route.fulfill({status:myPageStatus,contentType:"application/json",
   body:JSON.stringify({error:myPageStatus===401?"SIGN_IN_REQUIRED":"SERVICE_UNAVAILABLE"})});
 await page.route(myPageApi,myPageFallback);
 await page.goto(origin+"/ru",{waitUntil:"domcontentloaded",timeout:75000});
 const unifiedProfile=page.locator('[data-hh-unified-dock] [data-unified-dock-item="profile"]');
 await unifiedProfile.waitFor({state:"visible",timeout:30000});
 assert.equal(await unifiedProfile.getAttribute("href"),"/ru/my-page");
 await unifiedProfile.click();
 await page.waitForURL(/\/ru\/my-page\/?$/,{timeout:45000});
 await expect(page.locator('[data-universal-my-page]')).toBeVisible({timeout:45000});
 await expect(page.locator('[data-my-page-public-fallback="error"]')).toBeVisible({timeout:45000});
 await expect(page.locator('[data-my-page-my-video]')).toHaveAttribute("href","/ru/holistic-support/mandala");
 await expect(page.locator('[data-my-page-discover]')).toHaveAttribute("href","/ru/app/portrait");
 await expect(page.locator('[data-my-page-course-catalog]')).toHaveAttribute("href","/ru/my-coach/programs");
 await expect(page.locator('[data-my-page-google]')).toHaveCount(0);
 await expect(page.locator('[data-my-page-courses]')).toHaveCount(0);
 myPageStatus=401;
 await page.reload({waitUntil:"domcontentloaded",timeout:75000});
 await expect(page.locator('[data-my-page-public-fallback="guest"]')).toBeVisible({timeout:45000});
 await expect(page.locator('[data-my-page-google]')).toBeVisible({timeout:45000});
 await expect(page.locator('[data-my-page-my-video]')).toHaveAttribute("href","/ru/holistic-support/mandala");
 await expect(page.locator('[data-my-page-courses]')).toHaveCount(0);
 const coursesLink=page.locator('[data-my-page-course-catalog]');
 await expect(coursesLink).toHaveAttribute("href","/ru/my-coach/programs");
 await expect(coursesLink).toHaveAccessibleName("Посмотреть курсы");
 await coursesLink.click();
 await page.waitForURL(origin+"/ru/my-coach/programs",{timeout:45000});
 const courseCatalog=page.locator('[data-my-coach-program-comparison]');
 await expect(courseCatalog).toBeVisible({timeout:45000});
 const courseCards=courseCatalog.locator('[data-coach-comparison-program]');
 const expectedPrograms=getDiscoverableCoachPrograms('ru').programs;
 // The catalogue is independently source-reviewed; exercise every currently
 // approved offer instead of freezing the retired four-programme snapshot.
 // The comparison also includes the separate, approved employee/employer course (not a coach offer).
 const expectedProgramIds=[...expectedPrograms.map(program=>program.id),'professional-discovery'];
 assert.ok(expectedProgramIds.length>0,'public course catalogue must not be empty');
 assert.equal(new Set(expectedProgramIds).size,expectedProgramIds.length,'public course IDs must be unique');
 await expect(courseCards).toHaveCount(expectedProgramIds.length);
 assert.deepEqual(await courseCards.evaluateAll(cards=>cards.map(card=>card.dataset.coachComparisonProgram)),expectedProgramIds);
 for(const program of expectedPrograms){
  const card=courseCatalog.locator('[data-coach-comparison-program="'+program.id+'"]');
  await expect(card).toContainText(program.title);
  await expect(card.locator('[data-coach-comparison-launch="'+program.id+'"]')).toHaveAttribute("href",coachCourseLaunchHref('ru',program.id));
 }
 const businessCard=courseCatalog.locator('[data-coach-comparison-program="professional-discovery"]');
 await expect(businessCard).toContainText("Бизнес-эффективность");
 const employeeEntry=businessCard.locator('[data-professional-discovery-entry]');
 const employerEntry=businessCard.locator('[data-business-conditions-entry]');
 await expect(employeeEntry).toBeVisible();
 await expect(employeeEntry).toHaveAttribute("href","/ru/my-coach/programs/professional-discovery");
 await expect(employerEntry).toBeVisible();
 await expect(employerEntry).toHaveAttribute("href","/ru/my-coach/programs/professional-discovery/organization");
 await page.goBack({waitUntil:"domcontentloaded",timeout:45000});
 await expect(page).toHaveURL(origin+"/ru/my-page");
 await expect(page.locator('[data-my-page-public-fallback="guest"]')).toBeVisible({timeout:45000});
 await expect(page.locator('[data-my-page-courses]')).toHaveCount(0);
 await page.unroute(myPageApi,myPageFallback);
 results.push({journey:"My Page public navigation on 503 and signed-out 401; private course data hidden",passed:true});
 await expect(page.locator('[data-unified-dock-item="profile"]')).toHaveAttribute("aria-current","page");
 const discovery=page.locator('[data-my-page-discover]');
 await expect(discovery).toHaveAttribute("href","/ru/app/portrait");
 await discovery.click();
 await page.waitForURL(/\/ru\/app\/portrait\/?$/,{timeout:45000});
 await page.locator('[data-profile-hub-tabs]').waitFor({state:"visible",timeout:45000});
 // #4301 restored My Space / Today as the canonical Profile landing.
 // A signed-out visitor sees the public Cabinet overview and may deliberately
 // open guest Tests; the old auto-opened Tests-first page is no longer mounted.
 assert.equal(await page.locator('[data-profile-hub-tabs][data-profile-active="today"]').count(),1,
   "guest Profile opens the current My Space Today dashboard, not the retired Tests-first view");
 await page.locator('[data-profile-space-dashboard]').waitFor({state:"visible",timeout:30000});
 assert.equal(await page.locator('[data-goal-profile-tab="clarity"][aria-pressed="true"]').count(),1,
   "Clarity is the current guest dashboard mode");
 await expect(page.locator('[data-profile-my-video]')).toBeVisible();
 const guestOverview=page.locator('[data-cabinet-guest-overview="true"]');
 await guestOverview.waitFor({state:"visible",timeout:45000});
 const publicTests=guestOverview.locator('a[href="/ru/client/tests"]');
 await publicTests.waitFor({state:"visible",timeout:15000});
 assert.equal(await page.locator('[data-profile-tests-first]').count(),0,
   "retired standalone test-first component must not replace the My Space overview");
 // Today's approved layout uses the scenic My Space dashboard, not the
 // retired horizontal tab bar. Assert its exact routes and four real cards.
 assert.equal(await page.locator('[data-profile-hub-tabs] [data-profile-tab]').count(),0,
   "Today uses the photographic dashboard instead of duplicate tabs");
 assert.deepEqual(await page.locator('[data-profile-space-card]').evaluateAll(
   links=>links.map(link=>link.dataset.profileSpaceCard)),
   ["state","courses","reports","sessions"],
   "The four signed-in-capable sections remain visible as honest guest entries");
 assert.deepEqual(await page.locator('[data-goal-profile-tab]').evaluateAll(els=>els.map(el=>el.dataset.goalProfileTab)),["clarity","goals","business"]);
 await expect(page.locator('[data-profile-my-video]')).toHaveAttribute("href","/ru/holistic-support/mandala");
 assert.equal(await page.locator('[data-hh-unified-dock] [data-unified-dock-item="profile"][aria-current="page"]').count(),1);
 assert.equal(await page.locator('.mobile-bottom-navigation:visible').count(),0);
 // In Profile, every account action is gated on an explicit guest click.
 // The sitewide public test catalogue remains accessible outside My Space.
 await publicTests.click();
 const login=page.locator('dialog[data-profile-auth-dialog]');
 await login.waitFor({state:"visible",timeout:45000});
 assert.equal(await login.getByRole('button',{name:'Продолжить через Google'}).isVisible(),true,
   'Profile guest action offers the existing Google OAuth entry');
 assert.match(page.url(),/\/ru\/app\/portrait\/?$/,
   'clicking a Profile action keeps the guest on Life until authenticated');
 await login.getByRole('button',{name:'Продолжить просмотр'}).click();
 await login.waitFor({state:'hidden',timeout:15000});
 // All program modes keep the same public MyVideo tool available.
 for(const mode of ["goals","business","clarity"]){
   await page.locator('[data-goal-profile-tab="'+mode+'"]').click();
   await expect(page.locator('[data-goal-profile-tab="'+mode+'"]')).toHaveAttribute("aria-pressed","true");
   await expect(page.locator('[data-profile-my-video]')).toBeVisible();
   assert.equal(await page.locator('dialog[data-profile-auth-dialog]:visible').count(),0);
 }
 await page.locator('[data-profile-my-video]').click();
 await page.waitForURL(/\/ru\/holistic-support\/mandala\/?$/,{timeout:45000});
 results.push({journey:"Profile → private My Page guest gate → explicit program discovery → OAuth choice → public MyVideo",passed:true});
 // Spanish discovery is public and localized, while ordinary private bookmarks retain their EN bridge.
 await page.goto(origin+"/es/app/portrait?discover=programs",{waitUntil:"domcontentloaded",timeout:75000});
 const esPrograms=page.locator('[data-es-public-programs]');
 await expect(esPrograms).toBeVisible({timeout:30000});
 await expect(esPrograms.locator('[data-profile-clarity-support] h1')).toHaveText("Apoyo exprés");
 assert.deepEqual(await esPrograms.locator('[data-express-part]').evaluateAll(nodes=>nodes.map(n=>n.dataset.expressPart)),["diagnostics","homeopathy","constellations"]);
 // #5858 replaced removed service-group anchors with these real offer routes.
 for(const slug of ["free-situation-review","alchemy-of-soul","business-consulting"]){
   await expect(esPrograms.locator('a[href="/es/services/'+slug+'"]')).toHaveCount(1);
 }
 await esPrograms.locator('[data-goal-profile-tab="business"]').click();
 const pdf=esPrograms.locator('[data-business-report-pdf]');
 await expect(pdf).toHaveText("Detalles: PDF (EN)");
 await expect(pdf).toHaveAttribute("href","/reports/business-program/en-a4-20261215.pdf");
 await expect(esPrograms.locator('[data-business-report-links]')).toHaveCount(0);
 await expect(esPrograms.locator('[data-my-page-courses]')).toHaveCount(0);
 results.push({journey:"Spanish public program discovery and Business PDF without private data",passed:true});

}finally{await browser.close();}
writeFileSync(folder+"/results.json",JSON.stringify(results,null,2));
console.log("Unified six-dock browser acceptance passed",results.length);
