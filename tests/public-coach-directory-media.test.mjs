import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {clarityDay,clarityCoachHref} from '../lib/coaching/clarity-entry-link.mjs';
import {observeDirectoryMedia,DIRECTORY_MEDIA_MARGIN_PX,publicHeroLayerRequested,publicHeroPoster} from '../lib/public-coach-directory-media.mjs';
import {COACH_ORIGINAL_OPENINGS,protectedCoachPresence} from '../lib/coaching/coach-reaction-v4-registry.mjs';
import {REACTION_V4_RELEASED} from '../lib/coaching/coach-reaction-v4-release.mjs';
function directoryObserverFixture(){
 const element={},other={};let notify,observed,options,disconnects=0,requests=0;
 class Observer{
  constructor(callback,config){notify=callback;options=config;}
  observe(node){observed=node;}
  disconnect(){disconnects++;}
 }
 const stop=observeDirectoryMedia(element,()=>requests++,Observer);
 const entry=(target=element,isIntersecting=true,width=100,height=130)=>({target,isIntersecting,boundingClientRect:{width,height}});
 return {element,other,entry,notify,stop,observed,options,requests:()=>requests,disconnects:()=>disconnects};
}
test('directory media requests exactly once, only for its near and sized card',()=>{
 const f=directoryObserverFixture();
 assert.equal(f.observed,f.element);
 assert.deepEqual(f.options,{rootMargin:DIRECTORY_MEDIA_MARGIN_PX+'px 0px',threshold:0});
 f.notify([f.entry(f.other),f.entry(f.element,false),f.entry(f.element,true,0,0)]);
 assert.equal(f.requests(),0);
 f.notify([f.entry()]);f.notify([f.entry()]);
 assert.equal(f.requests(),1);assert.equal(f.disconnects(),1);
});
test('unmounted directory media cannot request a late poster',()=>{
 const f=directoryObserverFixture();f.stop();f.notify([f.entry()]);
 assert.equal(f.requests(),0);assert.equal(f.disconnects(),1);
});
test('unsupported observer fails open to the original visible media',()=>{
 let requests=0;
 const stop=observeDirectoryMedia({},()=>requests++,null);
 stop();assert.equal(requests,1);
 assert.throws(()=>observeDirectoryMedia(null,()=>{},null),/target required/);
});

test('featured artwork waits for the viewport while the directory retains its own lead distance',()=>{
 const slot={};let trigger,options,requests=0,disconnects=0;
 class Observer{
  constructor(callback,config){trigger=callback;options=config}
  observe(element){assert.equal(element,slot)}
  disconnect(){disconnects++}
 }
 const stop=observeDirectoryMedia(slot,()=>requests++,Observer,0);
 assert.equal(options.rootMargin,'0px 0px');
 const entry={target:slot,boundingClientRect:{width:98,height:162}};
 trigger([{...entry,isIntersecting:false}]);
 assert.equal(requests,0);
 trigger([{...entry,isIntersecting:true}]);
 stop();
 trigger([{...entry,isIntersecting:true}]);
 assert.equal(disconnects,1);
 assert.equal(requests,1);
 const source=readFileSync(new URL('../components/my-coach-featured-courses.jsx',import.meta.url),'utf8');
 assert.ok(source.includes('observeDirectoryMedia(slot.current,()=>setVisible(true),undefined,0)'));
 assert.ok(source.includes('visible?image:<noscript>{image}</noscript>'));
 assert.ok(source.includes('<CourseArtwork source={source} srcSet={srcSet}/>'));
});

test('initial public hero loads only the active original, not hidden HD roles',()=>{
 const requested=(role,visibleRole,hasReturn=true)=>['opening','return','presence'].filter(videoRole=>publicHeroLayerRequested({role,videoRole,visibleRole,hasReturn}));
 assert.deepEqual(requested('opening',null),['opening']);
 assert.deepEqual(requested('opening','opening'),['opening','return']);
 assert.deepEqual(requested('return','opening'),['opening','return']);
 assert.deepEqual(requested('return','return'),['return','presence']);
 assert.deepEqual(requested('presence','return'),['return','presence']);
 assert.deepEqual(requested('presence','presence'),['presence']);
 assert.deepEqual(requested('opening','opening',false),['opening','presence']);
 assert.deepEqual(requested('presence',null,false),['presence']);
 assert.equal(publicHeroLayerRequested({role:'invalid',videoRole:'invalid',visibleRole:null}),false);
});

test('public hero retains its exact opening poster through normal rendered opening, return and presence',()=>{
 for(const [personaId,opening] of Object.entries(COACH_ORIGINAL_OPENINGS)){
  const presence=protectedCoachPresence(personaId,REACTION_V4_RELEASED);
  assert.ok(presence?.poster,personaId+' released contact frame');
  assert.notEqual(opening.poster,presence.poster);
  const state={context:'hero',deferHiddenHeroMedia:true,motionAllowed:true,openingPoster:opening.poster};
  assert.equal(publicHeroPoster({...state,videoReady:false,currentPoster:opening.poster}),opening.poster,personaId+' before first frame');
  for(const [role,currentPoster] of [['opening',opening.poster],['return',presence.poster],['presence',presence.poster]]){
   assert.equal(publicHeroPoster({...state,videoReady:true,currentPoster}),opening.poster,personaId+' '+role+' must not request hidden HD poster');
  }
 }
});

test('public hero errors and reduced motion retain the stage-specific approved fallback',()=>{
 for(const [personaId,opening] of Object.entries(COACH_ORIGINAL_OPENINGS)){
  const hd=protectedCoachPresence(personaId,REACTION_V4_RELEASED).poster;
  const state={context:'hero',deferHiddenHeroMedia:true,motionAllowed:true,openingPoster:opening.poster,currentPoster:hd};
  const fallback=personaId==='mira'?'/images/holistic-house/portrait-static/mira-contact-768-ead394491a96.webp':hd;
  for(const phase of ['opening-error','return-unavailable','visible-presence-error']){
   assert.equal(publicHeroPoster({...state,videoReady:false}),fallback,personaId+' '+phase);
  }
  // The outgoing decoded frame remains visible when only its hidden successor
  // fails. No fallback image needs replacing while that frame still covers it.
  assert.equal(publicHeroPoster({...state,videoReady:true}),opening.poster,personaId+' retained outgoing frame');
  for(const videoReady of [false,true]){
   assert.equal(publicHeroPoster({...state,motionAllowed:false,videoReady}),fallback,personaId+' reduced motion after opening');
  }
  assert.equal(publicHeroPoster({...state,motionAllowed:false,videoReady:false,currentPoster:opening.poster}),opening.poster,personaId+' reduced motion from initial load');
 }
});

test('poster optimization cannot alter non-public contexts, camera choice or a changed persona',()=>{
 const mira=COACH_ORIGINAL_OPENINGS.mira,harry=COACH_ORIGINAL_OPENINGS.harry;
 const state={context:'hero',deferHiddenHeroMedia:true,motionAllowed:true,videoReady:true,openingPoster:mira.poster,currentPoster:protectedCoachPresence('mira',REACTION_V4_RELEASED).poster};
 for(const context of ['session','greeting','avatar','card']){
  assert.equal(publicHeroPoster({...state,context}),state.currentPoster,context+' original camera policy');
 }
 assert.equal(publicHeroPoster({...state,deferHiddenHeroMedia:false}),state.currentPoster,'unoptimized hero');
 for(const openingPoster of [null,undefined,''])assert.equal(publicHeroPoster({...state,openingPoster}),'/images/holistic-house/portrait-static/mira-contact-768-ead394491a96.webp','light public fallback without an opening');
 assert.equal(publicHeroPoster(state),mira.poster);
 assert.equal(publicHeroPoster({...state,openingPoster:harry.poster,currentPoster:protectedCoachPresence('harry',REACTION_V4_RELEASED).poster}),harry.poster,'no prior-persona poster cache');
 const source=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8');
 assert.match(source,/const preferredPoster=publicHeroPoster\(\{context,deferHiddenHeroMedia,motionAllowed,videoReady,openingPoster:opening\?\.poster,currentPoster\}\)/);
 assert.match(source,/const currentPoster=presentationActive\?\(openingActive\?opening\?\.poster\|\|presentation\?\.poster\|\|pinnedPresentation\?\.poster:presentation\?\.poster\|\|pinnedPresentation\?\.poster\|\|opening\?\.poster\):sessionContext\?\(released\?\.poster\|\|sessionPoster\):framePoster/);
 assert.match(source,/preferredPoster!==missingPoster\?preferredPoster:largeHarryFallback/);
});

test('Mira public fallback is a hashed WebP under 100 KiB while the original contact anchor stays intact',()=>{
 const opening=COACH_ORIGINAL_OPENINGS.mira.poster;
 const anchor=protectedCoachPresence('mira',REACTION_V4_RELEASED).poster;
 const poster=publicHeroPoster({context:'hero',deferHiddenHeroMedia:true,motionAllowed:false,videoReady:false,openingPoster:opening,currentPoster:anchor});
 const asset=readFileSync(new URL('../public'+poster,import.meta.url));
 const original=readFileSync(new URL('../public'+anchor,import.meta.url));
 assert.equal(asset.toString('ascii',8,12),'WEBP');
 assert.ok(asset.length<100*1024);
 const hash=createHash('sha256').update(asset).digest('hex').slice(0,12);
 assert.match(poster,new RegExp('-'+hash+'\\.webp$'));
 assert.equal(createHash('sha256').update(original).digest('hex'),'45dcb4ab91aa699355366d7204fb7d6b1c1c88d269e4117c2c3c6bf18e015e89');
 const config=readFileSync(new URL('../next.config.ts',import.meta.url),'utf8');
 assert.match(config,/portrait-static\/:path\*[\s\S]{0,180}max-age=31536000, immutable/);
});

test('public Clarity entry keeps the exact resume route without importing private protocol construction',()=>{
 const id='12345678-1234-1234-1234-123456789abc';
 for(const day of [1,2,3,'1','2','3']) assert.equal(clarityDay(day),Number(day));
 for(const invalid of [null,undefined,0,4,'01','1.0',[],{},true]) assert.equal(clarityDay(invalid),null);
 for(const locale of ['en','ru','es']){
  const href='/'+locale+'/coaching/sessions?coach=mira&courseRunId=old&clarityDay=3';
  assert.equal(clarityCoachHref(href,2,id),'/'+locale+'/coaching/sessions?coach=mira&clarityDay=2&courseRunId='+id);
  assert.equal(clarityCoachHref(href,2,'bad'),'/'+locale+'/coaching/sessions?coach=mira&clarityDay=2');
  assert.equal(clarityCoachHref(href,0,id),href);
  assert.equal(clarityCoachHref('/'+locale+'/my-coach',1,id),'/'+locale+'/my-coach?clarityDay=1&courseRunId='+id);
 }
 for(const href of ['https://example.invalid/en/my-coach','//example.invalid/en/my-coach','/en/app','/fr/my-coach',null]){
  assert.equal(clarityCoachHref(href,1,id),href);
 }
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 for(const path of ['components/my-coach-catalog.jsx','app/[locale]/my-coach/page.jsx']){
  assert.match(read(path),/clarity-entry-link\.mjs/);
  assert.doesNotMatch(read(path),/from ['"][^'"]*clarity-course\.mjs['"]/);
 }
 const entry=read('lib/coaching/clarity-entry-link.mjs');
 assert.deepEqual([...entry.matchAll(/^import .* from ['"](.+)['"]/gm)].map(m=>m[1]),['./clarity-resume-scope.mjs']);
 assert.match(read('lib/coaching/clarity-course.mjs'),/export \{clarityDay,clarityCoachHref\} from '\.\/clarity-entry-link\.mjs'/);
});

test('public catalog and featured cards do not import full course/session metadata engines',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 for(const path of ['components/my-coach-catalog.jsx','components/my-coach-featured-courses.jsx']){
  const client=read(path);
  assert.match(client,/from ['"][^'"]*my-coach-catalog-view\.mjs['"]/);
  assert.doesNotMatch(client,/from ['"][^'"]*(?:coach-program-comparison|public-coach-offers|course-session-display|coach-course-launch|my-coach-catalog-data)\.mjs['"]/);
 }
 const page=read('app/[locale]/my-coach/page.jsx');
 assert.match(page,/catalogData=\{getMyCoachCatalogData\(locale,goalCourseId\?'goal':day\?'clarity':null\)\}/);
 assert.doesNotMatch(read('lib/my-coach-catalog-view.mjs'),/^import /m);
});

test('Genie chooser uses responsive derivatives of the approved frame in both motion preferences',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 const catalog=read('components/my-coach-catalog.jsx');
 const rail=catalog.slice(catalog.indexOf('const stillImage ='),catalog.indexOf('data-my-coach-rail role=')>catalog.indexOf('const stillImage =')?catalog.indexOf('data-my-coach-rail role='):catalog.indexOf('className={heroStyles.benefitTiles}'));
 assert.match(rail,/const stillImage = moduleMotion\?\.poster \|\|/);
 assert.match(rail,/id === 'genie' \? MY_COACH_STATIC_ARTWORK\.genie256/);
 assert.match(rail,/const railSrcSet=id==='genie'&&!moduleMotion\?\.poster\?stillImage\+' 256w, '\+MY_COACH_STATIC_ARTWORK\.genie512\+' 512w':undefined/);
 assert.match(rail,/srcSet=\{railSrcSet\|\|stillImage\} sizes=\{railSizes\}/);
 assert.match(rail,/srcSet=\{railSrcSet\}\s+sizes=\{railSizes\}/);
 assert.doesNotMatch(rail,/genie-natural-opening-v2\.webp/);
 assert.match(read('scripts/prepare-samir-motion-mp4.mjs'),/prepareGenieRailPosters\(temporaryFrame,posterRoot\)/);
 assert.match(read('components/my-coach-motion-media.jsx'),/genie-natural-opening-v2\.webp/);
});

test('goal entry stays lightweight, preserves all canonical IDs and exact public navigation',async()=>{
 const entry=await import('../lib/coaching/goal-entry-link.mjs');
 const legacy=await import('../lib/coaching/coach-program-topics.mjs');
 const {GOAL_V2_GROUP}=await import('../lib/coaching/my-goal-v2.mjs');
 const legacyIds=['result','motivation','plan','resources','obstacles','possibilities','acceleration','integration'].map(id=>'goal_'+id);
 const v2Ids=Array.from({length:8},(_,i)=>'goal_v2_'+(i+1));
 assert.deepEqual(legacy.COACH_PROGRAM_SESSIONS.filter(t=>t.programId==='goal').map(t=>t.id),legacyIds);
 assert.deepEqual(GOAL_V2_GROUP.sessions.map(t=>t.id),v2Ids);
 assert.deepEqual(entry.LEGACY_GOAL_TOPIC_SUFFIXES.map(id=>'goal_'+id),legacyIds);
 assert.deepEqual(entry.GOAL_V2_TOPIC_IDS,v2Ids);
 assert.equal(entry.goalCoachHref,legacy.goalCoachHref);
 assert.equal(entry.introductoryCoachHref,legacy.introductoryCoachHref);
 assert.equal(entry.INTRODUCTORY_COACH_SESSION_ID,legacy.INTRODUCTORY_COACH_SESSION_ID);
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 // The modular scenario release now permits one public-only registry.
 // Retain an exact transitive static dependency boundary rather than
 // admitting the full curriculum, private scenario bodies or prompt engine.
 const importPaths=source=>[...source.matchAll(/^import .* from ['"]([^'"]+)['"]/gm)].map(m=>m[1]);
 const goalSource=read('lib/coaching/goal-entry-link.mjs');
 const standardSource=read('lib/coaching/standard-scenario-public.mjs');
 const indexSource=read('lib/coaching/scenario-modules/public-index.mjs');
 const navigationSource=read('lib/coaching/scenario-modules/interactive-navigation-index.mjs');
 assert.deepEqual(importPaths(goalSource),['./scenario-modules/interactive-navigation-index.mjs','./standard-scenario-public.mjs']);
 assert.deepEqual(importPaths(navigationSource),[]);
 assert.deepEqual(importPaths(standardSource),['./scenario-modules/public-index.mjs','./new-year-dream-live-id.mjs']);
 const publicIdentitySource=read('lib/coaching/new-year-dream-live-id.mjs');
 assert.deepEqual(importPaths(publicIdentitySource),[]);
 assert.doesNotMatch(publicIdentitySource,/\b(?:import|require|from)\b/);
 const {NEW_YEAR_DREAM_LIVE_ID:runtimeId}=await import('../lib/coaching/new-year-dream-session.mjs');
 const {NEW_YEAR_DREAM_LIVE_ID:publicId}=await import('../lib/coaching/new-year-dream-live-id.mjs');
 assert.equal(publicId,runtimeId);
 assert.equal(publicId,'module_new_year_dream_live_v1');
 assert.deepEqual(importPaths(indexSource),[]);
 for(const source of [goalSource,standardSource,indexSource,navigationSource,publicIdentitySource]){
  assert.doesNotMatch(source,/\bimport\s*\(|\brequire\s*\(|\bexport\s+(?:\*|\{[^}]*\})\s+from\b/);
  assert.doesNotMatch(source,/from ['"][^'"]*(?:coach-program-topics|coach-initial-prompt|session-director|server-only|scenario-module-catalog|interactive-guided-index|scenario-modules\/private-index)[^'"]*['"]/);
 }
 const {STANDARD_SCENARIO_TOPICS}=await import('../lib/coaching/standard-scenario-public.mjs');
 const {INTERACTIVE_GUIDED_PUBLIC_IDS}=await import('../lib/coaching/scenario-modules/interactive-navigation-index.mjs');
 const {scenarioModuleIds}=await import('../lib/coaching/scenario-module-catalog.mjs');
 assert.deepEqual(INTERACTIVE_GUIDED_PUBLIC_IDS,scenarioModuleIds);
 for(const id of INTERACTIVE_GUIDED_PUBLIC_IDS){
  assert.equal(legacy.goalTopicById(id)?.id,id);
  for(const locale of ['en','ru','es']){
   const route='/'+locale+'/coaching/sessions?coach=mira';
   assert.equal(entry.goalCoachHref(route,id),route+'&goalCourse='+id);
   assert.equal(entry.goalCoachHref(route+'&courseRunId=old',id),route+'&courseRunId=old');
  }
 }
 for(const topic of STANDARD_SCENARIO_TOPICS){
  assert.equal(legacy.goalTopicById(topic.id)?.id,topic.id);
  for(const locale of ['en','ru','es']){
   const route='/'+locale+'/coaching/sessions?coach=mira';
   assert.equal(entry.goalCoachHref(route,topic.id),route+'&goalCourse='+topic.id);
  }
 }
 for(const file of ['components/my-coach-catalog.jsx','components/my-coach-express-start.jsx']){
  const source=read(file);
  assert.match(source,/from ['"][^'"]*goal-entry-link\.mjs['"]/);
  assert.doesNotMatch(source,/from ['"][^'"]*coach-program-topics\.mjs['"]/);
 }
 for(const locale of ['en','ru','es']){
  const route='/'+locale+'/coaching/sessions?coach=mira&method=grow';
  const landing='/'+locale+'/my-coach';
  for(const id of [...legacyIds,...v2Ids]){
   assert.equal(legacy.goalTopicById(id)?.id,id);
   assert.equal(entry.goalCoachHref(route,id),route+'&goalCourse='+id);
   assert.equal(entry.goalCoachHref(landing,id),landing+'?goalCourse='+id);
   assert.equal(entry.goalCoachHref(route+'&goalCourse=old',id),route+'&goalCourse='+id);
   assert.equal(entry.goalCoachHref(route+'&clarityDay=1',id),route+'&clarityDay=1');
   assert.equal(entry.goalCoachHref(route+'&courseRunId=old',id),route+'&courseRunId=old');
   assert.equal(entry.introductoryCoachHref(route+'&goalCourse='+id),route+'&goalCourse='+id);
  }
  for(const id of [null,undefined,0,{},['goal_result'],'goal_v2_0','goal_v2_9','goal_v2_01','goal_result ','clarity_discover','business_strategy','__proto__','constructor']){
   assert.equal(legacy.goalTopicById(id),null);
   assert.equal(entry.goalCoachHref(route,id),route);
  }
  assert.equal(entry.introductoryCoachHref(route+'#panel'),route+'&greetingProgram=clarity&greetingTopic=introductory#panel');
  for(const key of ['clarityDay','courseRunId','goalCourse','greetingProgram','greetingTopic']){
   assert.equal(entry.introductoryCoachHref(route+'&'+key+'=old'),route+'&'+key+'=old');
  }
 }
 for(const url of ['https://example.invalid/en/my-coach','//example.invalid/en/my-coach','/fr/my-coach','/en/app',null,undefined,42,{}]){
  assert.equal(entry.goalCoachHref(url,'goal_result'),url);
  assert.equal(entry.introductoryCoachHref(url),url);
 }
});

test('public coach registry preserves canonical metadata, links and all settings without prompt engine imports',async()=>{
 const publicRegistry=await import('../lib/coaching/persona-registry-public.mjs');
 const full=await import('../lib/coaching/persona-registry.mjs');
 const publicPassports=await import('../lib/coaching/coach-style-passports-public.mjs');
 const fullPassports=await import('../lib/coaching/coach-style-passports.mjs');
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 assert.deepEqual(Object.keys(full).sort(),[...Object.keys(publicRegistry),'buildCoachBehaviorPolicy'].sort());
 for(const key of Object.keys(publicRegistry))assert.equal(full[key],publicRegistry[key]);
 // Registered public-only persona projections are part of the production
 // roster. Keep the exact import boundary without admitting prompt engines.
 assert.deepEqual([...read('lib/coaching/persona-registry-public.mjs').matchAll(/^import .* from ['"]([^'"]+)['"]/gm)].map(m=>m[1]),['./coach-module-public-content.mjs','./public-persona-ids.mjs']);
 assert.deepEqual([...read('lib/coaching/coach-style-passports-public.mjs').matchAll(/^import .* from ['"]([^'"]+)['"]/gm)].map(m=>m[1]),['./coach-module-public-content.mjs']);
 assert.match(read('lib/coaching/coach-module-public-content.mjs'),/createCoachContentProjection\([^\n]+\['persona','passport','characterV4','compact'\]\)/);
 assert.doesNotMatch(read('lib/coaching/persona-registry-public.mjs'),/buildCoachBehaviorPolicy|coachPersonalityBaseInstruction|buildCoachBiographyInstruction/);
 assert.equal(publicPassports.COACH_STYLE_PASSPORTS_VERSION,fullPassports.COACH_STYLE_PASSPORTS_VERSION);
 assert.deepEqual(Object.keys(publicPassports.PUBLIC_COACH_STYLE_PASSPORTS),Object.keys(fullPassports.COACH_STYLE_PASSPORTS));
 for(const id of full.PUBLIC_COACH_PERSONA_IDS){
  const published=publicPassports.getPublicCoachStylePassport(id),privatePassport=fullPassports.getCoachStylePassport(id);
  assert.ok(published&&privatePassport);
  for(const [key,value] of Object.entries(published))assert.equal(privatePassport[key],value);
  assert.ok(Object.hasOwn(privatePassport,'characterSignature')&&Object.hasOwn(privatePassport,'signatureSpeech'));
  assert.ok(!Object.hasOwn(published,'characterSignature')&&!Object.hasOwn(published,'signatureSpeech'));
  for(const locale of ['en','ru','es']){
   for(const settings of [{},{warmth:1,directness:5,pace:'fast',depth:'deep'},{warmth:'3',directness:2,pace:'slow',depth:'light'},{warmth:99,pace:'invalid'}]){
    assert.deepEqual(publicRegistry.normalizeCoachSettings(id,settings),full.normalizeCoachSettings(id,settings));
    assert.equal(publicRegistry.coachSessionHref(locale,id,settings),full.coachSessionHref(locale,id,settings));
    for(const stage of ['goal','reality','resources','options','action'])assert.equal(publicRegistry.coachStagePrompt(id,stage,locale,settings),full.coachStagePrompt(id,stage,locale,settings));
   }
  }
 }
 for(const id of [null,undefined,'unknown','__proto__','constructor',{}]){
  assert.equal(publicPassports.getPublicCoachStylePassport(id),null);
  assert.equal(publicRegistry.getCoachPersona(id),null);
 }
 for(const file of ['components/my-coach-catalog.jsx','components/my-coach-express-start.jsx']){
  assert.match(read(file),/from ['"][^'"]*persona-registry-public\.mjs['"]/);
  assert.doesNotMatch(read(file),/from ['"][^'"]*persona-registry\.mjs['"]/);
 }
 assert.match(read('components/my-coach-catalog.jsx'),/from ['"][^'"]*coach-style-passports-public\.mjs['"]/);
 assert.doesNotMatch(read('components/my-coach-catalog.jsx'),/from ['"][^'"]*coach-style-passports\.mjs['"]/);
 assert.match(read('components/my-coach-motion-media.jsx'),/from ['"][^'"]*public-persona-ids\.mjs['"]/);
});

test('all lazy directory portraits keep real layout boxes for observation and decoding',()=>{
 const css=readFileSync(new URL('../components/my-coach-catalog.module.css',import.meta.url),'utf8')
 const catalog=readFileSync(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8')
 const contained=[...css.matchAll(/([^{}]+)\{[^{}]*content-visibility:\s*auto\b/g)].map(m=>m[1].trim())
 assert.deepEqual(contained,['.cardGrid > article[data-my-coach-card] > .cardBody:not(:focus-within)'],
   'Only the unfocused copy may be skipped. WebKit must see both the portrait and its ancestors.')
 const ai=catalog.match(/<article[^>]*data-my-coach-card=\{persona\.id\}[\s\S]*?<\/article>/)?.[0]
 assert.ok(ai)
 assert.match(ai,/>\s*<div className=\{styles\.cardPortrait\}[^>]*>\s*<MyCoachMotionMedia [^>]*deferDirectoryPoster\s*\/>\s*<span[^>]*>[^<]*<\/span>\s*<\/div>\s*<div className=\{styles\.cardBody\}>/)
 const human=catalog.match(/<article[^>]*data-my-coach-human-card="andrey-litvinov"[\s\S]*?<\/article>/)?.[0]
 assert.ok(human)
 assert.doesNotMatch(human,/\bdata-my-coach-card=/)
 assert.match(human,/<StaticPortrait[^>]*loading="lazy"[^>]*maxVariantWidth=\{640\}/)
})
