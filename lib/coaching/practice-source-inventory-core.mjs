// Source-derived review inventory. Never a recommendation, clinical clearance or entitlement authority.
export function makePracticeSourceInventory({express,expressVersion,expressScript,goalWeeks,goalVersion,goalPractice,claritySteps,clarityTag,deepSessions,deepScenario,deepGroundVersion,psychosomatics,oporaPassports}){
 const languages=["en","ru","es"], rows=[],seen=new Set();
 function assert(condition){if(!condition)throw Error("PRACTICE_SOURCE_INVENTORY_INVALID")}
 function localize(fn,langs=languages){return Object.fromEntries(langs.map(locale=>{const value=fn(locale);assert(typeof value==="string"&&value.trim());return [locale,value]}))}
 function add({group,resourceId,version,title,sourcePath,sourceIds,sessionId=null,coachIds=[],courseId,sessionDurationSeconds=null,practiceDurationSeconds=null,methodologyId=null,reviewStatus,sourceContentVersion=null}){
  const key=JSON.stringify([group,resourceId,version]),locales=Object.keys(title);
  assert(!seen.has(key)&&typeof resourceId==="string"&&resourceId.length>0&&typeof version==="string"&&version.length>0&&locales.length>0&&locales.every(l=>languages.includes(l)&&typeof title[l]==="string"&&title[l].trim()&&typeof sourceIds[l]==="string"&&sourceIds[l].trim()));
  assert(Array.isArray(coachIds)&&coachIds.every(id=>typeof id==="string"&&id.length>0));
  assert(sessionDurationSeconds===null||(Number.isSafeInteger(sessionDurationSeconds)&&sessionDurationSeconds>0));
  assert(practiceDurationSeconds===null||(Number.isSafeInteger(practiceDurationSeconds)&&practiceDurationSeconds>0));
  seen.add(key);
  rows.push(Object.freeze({key,group,resourceId,version,title:Object.freeze({...title}),sourceIds:Object.freeze({...sourceIds}),sourcePath,sourceContentVersion,courseId,sessionId,coachIds:Object.freeze([...coachIds]),locales:Object.freeze(locales),sessionDurationSeconds,practiceDurationSeconds,methodologyId,reviewStatus,automaticSelectionEligible:false,grantsAccess:false,clinicalClearance:false}));
 }
 function sameId(id,langs=languages){return Object.fromEntries(langs.map(l=>[l,id]))}
 for(const item of express){
  assert(languages.every(l=>Array.isArray(expressScript(item.coachId,l,{nonpersonal:true}))&&expressScript(item.coachId,l,{nonpersonal:true}).length>0));
  add({group:"express-relax",courseId:"express-relax",resourceId:item.id,version:expressVersion,title:localize(l=>item.title[l]),sourceIds:sameId(item.id),sourcePath:"lib/coaching/express-relax.mjs + express-relax-scripts.mjs",sessionId:"anti_stress_mini",coachIds:[item.coachId],sessionDurationSeconds:item.durationSeconds,methodologyId:item.methodId,reviewStatus:"existing-express-source"});
 }
 for(const week of goalWeeks)for(const step of week.steps){
  const resourceId=week.id+":"+step.id;
  for(const l of languages){const game=goalPractice(week.id,step.id,l);assert(game&&game.title===step.title[l]&&Array.isArray(game.steps)&&game.steps.length>0&&game.steps.every(s=>typeof s.prompt==="string"&&s.prompt.trim()&&Array.isArray(s.options)&&s.options.length>0))}
  add({group:"my-goal",courseId:"goal",resourceId,version:goalVersion,title:localize(l=>step.title[l]),sourceIds:sameId(resourceId),sourcePath:"lib/coaching/my-goal-v2.mjs",sessionId:"goal_v2_"+week.number,reviewStatus:"existing-workbook-review-required"});
 }
 const clarity=Object.fromEntries(languages.map(l=>[l,claritySteps(l)]));
 assert(languages.every(l=>Array.isArray(clarity[l])&&clarity[l].length===clarity.en.length));
 for(const item of clarity.en){
  const id=clarityTag(item.number);
  assert(languages.every(l=>clarity[l].some(s=>s.number===item.number&&typeof s.body==="string"&&s.body.trim()&&typeof s.question==="string"&&s.question.trim())));
  add({group:"express-coaching",courseId:"clarity",resourceId:id,version:"clarity-practice-v1",title:localize(l=>clarity[l].find(s=>s.number===item.number).title),sourceIds:sameId(id),sourcePath:"lib/app/clarity-practice.mjs",sessionId:"clarity_day_1",reviewStatus:"existing-workbook-review-required"});
 }
 for(const id of deepSessions){
  const variants=[undefined,...(id==="anti_stress_ground"&&deepGroundVersion?[deepGroundVersion]:[])];
  for(const pinnedVersion of variants){
   const localized=Object.fromEntries(languages.map(l=>[l,deepScenario(id,l,pinnedVersion===undefined?{}:{version:pinnedVersion})]));
   const scenario=localized.en;
   assert(scenario&&languages.every(l=>localized[l]?.sessionId===id&&localized[l].version===scenario.version&&typeof localized[l].practice==="string"&&localized[l].practice.trim()));
   add({group:"deep-anti-stress",courseId:"anti-stress",resourceId:id,version:scenario.version,title:localize(l=>localized[l].title),sourceIds:sameId(id),sourcePath:"lib/coaching/anti-stress-course.mjs",sessionId:id,sessionDurationSeconds:scenario.durationSeconds,reviewStatus:"protocol-bound-review-required"});
  }
 }
 for(const t of psychosomatics){
  assert(languages.every(l=>typeof t.practice?.[l]==="string"&&t.practice[l].trim()));
  add({group:"psychosomatics",courseId:"psychosomatics",resourceId:t.sessionId,version:t.templateVersion,title:localize(l=>t.title[l]),sourceIds:sameId(t.sessionId),sourcePath:"lib/coaching/psychosomatics-draft-templates.mjs",sessionId:t.sessionId,coachIds:[t.coachId],sessionDurationSeconds:t.durationSeconds,reviewStatus:"draft-not-admitted"});
 }
 const passportLanguages=["en","ru"],byLocale=Object.fromEntries(passportLanguages.map(l=>[l,oporaPassports(l)]));
 const byId=new Map(byLocale.ru.map(p=>[p.id,p]));
 for(const p of byLocale.en){
  assert(p.locale==="en"&&p.id.endsWith(":en"));
  const identity=p.id.slice(0,-3),other=byId.get(identity+":ru");
  assert(other&&other.locale==="ru"&&other.contentVersion===p.contentVersion&&other.sourceContentVersion===p.sourceContentVersion);
  const translated={en:p,ru:other};
  add({group:"opora",courseId:null,resourceId:identity,version:p.contentVersion,title:localize(l=>translated[l].title,passportLanguages),sourceIds:{en:p.id,ru:other.id},sourcePath:"lib/inner-growth/course-editorial-passports.js",sourceContentVersion:p.sourceContentVersion,reviewStatus:"editorial-safety-rights-review-required"});
 }
 assert(byLocale.en.length===byLocale.ru.length);
 return Object.freeze(rows);
}

export function lookupPracticeSource(rows,{group,resourceId,version,locale}={}){
 if(!Array.isArray(rows)||typeof group!=="string"||typeof resourceId!=="string"||typeof version!=="string"||typeof locale!=="string")return null;
 const r=rows.find(row=>row.group===group&&row.resourceId===resourceId&&row.version===version&&row.locales.includes(locale));
 return r?Object.freeze({resourceId:r.resourceId,sourceId:r.sourceIds[locale],version:r.version,courseId:r.courseId,sessionId:r.sessionId,title:r.title[locale],reviewStatus:r.reviewStatus,automaticSelectionEligible:false,grantsAccess:false}):null;
}
