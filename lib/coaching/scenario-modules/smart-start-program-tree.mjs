import {coachCoursePriceDisplay} from '../coach-course-price-display.mjs';
// The current public program/menu/declarative catalogue is the only inventory.
// No fixed total count, no historical record rewritten, no held runtime admitted.
const categoryCopy={
 ru:{relax:"Отдых и восстановление",goal:"Цели и развитие",relationships:"Любовь и отношения",self:"Самопознание",symbolic:"Символические и тематические сессии",other:"Другие программы"},
 en:{relax:"Rest and recovery",goal:"Goals and growth",relationships:"Love and relationships",self:"Self-discovery",symbolic:"Symbolic and thematic sessions",other:"Other programs"},
 es:{relax:"Descanso y recuperación",goal:"Metas y desarrollo",relationships:"Amor y relaciones",self:"Autoconocimiento",symbolic:"Sesiones simbólicas y temáticas",other:"Otros programas"}
};
const categories=["relax","goal","relationships","self","symbolic","other"];
const known={
 "express-relax":"relax","advanced-anti-stress":"relax","new-year-dream-session":"relax","anti-stress":"relax","anti-stress-skills":"relax",
 "express-coaching":"goal","life-coaching":"goal","basic-coaching":"goal","dreams-coaching":"goal","bright-mind-coaching":"goal","goal":"goal","clarity":"goal",
 "erotic-fantasies":"relationships","love-coaching":"relationships","love":"relationships","personality-assessment":"self","self-discovery":"self"
};
const langOf=l=>Object.hasOwn(categoryCopy,l)?l:"en";
function categoryOf(entry){
 if(entry.execution==='local-authored-guidance')return 'relax';
 const id=entry.id;
 if(Object.hasOwn(known,id))return known[id];
 if(entry.sessions?.length||id.startsWith("module_")||id.startsWith("module-program-"))return "symbolic";
 return entry.art==="love"?"relationships":entry.art==="express-relax"||entry.art==="anti-stress"?"relax":entry.art==="self-discovery"?"self":"other";
}
const label=(v,l)=>typeof v==="string"?v:typeof v?.[l]==="string"?v[l]:"";
function lessonsOf(rows,lang){
 return (Array.isArray(rows)?rows:[]).map(row=>({id:typeof row.id==="string"?row.id:null,title:label(row.title,lang),module:label(row.module,lang),durationMinutes:Number.isFinite(row.minutes)?row.minutes:null})).filter(row=>row.title);
}
/** Merge the narrow quick-menu projection with ALL current public products.
 * The narrow menu stays unchanged for existing profile/catalog acceptance.
 * A newly authored program automatically appears without a new hardcoded list.
 */
export function smartStartFullEntries(locale,entries,programs,launchHref){
 const l=langOf(locale),byId=new Map();
 for(const e of Array.isArray(entries)?entries:[])if(e&&typeof e.id==="string"&&e.id!=="smart-start")byId.set(e.id,e);
 const represented=new Set([...byId.values()].map(e=>e.program?.id).filter(Boolean));
 for(const p of Array.isArray(programs)?programs:[]){
  if(!p||typeof p.id!=="string"||p.id==="smart-start"||p.id==="acquaintance"||represented.has(p.id)||byId.has(p.id))continue;
  const free=p.amount===0&&p.available===true;
  byId.set(p.id,{id:p.id,title:label(p.title,l),description:label(p.description,l),art:p.artId||"goal",program:p,count:p.count,variants:p.variants||[],
   price:p.price,priceLabel:p.price,duration:Number.isFinite(p.durationMinutes)&&p.durationMinutes>0?p.durationMinutes+" "+(l==="ru"?"мин":"min"):"",
   href:typeof launchHref==="function"?launchHref(p.id):null,status:free?null:p.planned||null});
 }
 return [...byId.values()];
}
export function smartStartProgramTree(locale,entries,options){
 const l=langOf(locale),groups=new Map(categories.map(id=>[id,{id,title:categoryCopy[l][id],programs:[]}]));
 const optionList=Array.isArray(options)?options:[];
 for(const entry of Array.isArray(entries)?entries:[]){
  if(!entry||typeof entry.id!=="string"||entry.id==="smart-start")continue;
  const nodes=optionList.filter(row=>row.id===entry.id);
  if(!nodes.length)continue;
  const product=entry.program||{},price=coachCoursePriceDisplay(entry,l);
  const sections=[];
  if(Array.isArray(product.traditions)&&product.traditions.length){
   for(const tradition of product.traditions)sections.push({id:tradition.id,title:label(tradition.title,l),status:tradition.status==="planned"?"planned":null,durationMinutes:tradition.durationMinutes||null,count:tradition.count||null,lessons:lessonsOf(tradition.lessons,l)});
  }else{
   const rows=lessonsOf(product.rows,l);
   const byModule=new Map();
   for(const row of rows){const moduleName=row.module||"";if(!byModule.has(moduleName))byModule.set(moduleName,[]);byModule.get(moduleName).push(row)}
   for(const [moduleName,lessons] of byModule)sections.push({id:moduleName||"standard",title:moduleName,lessons,count:lessons.length,durationMinutes:product.durationMinutes||null});
   for(const variant of Array.isArray(product.variants)?product.variants:[])sections.push({id:variant.id,title:label(variant.title,l),count:variant.count||null,durationMinutes:variant.durationMinutes||null,priceDetail:coachCoursePriceDisplay(variant,l).detail,lessons:rows});
  }
  const category=categoryOf(entry);
  groups.get(category).programs.push({id:entry.id,title:entry.title,category,description:label(product.description,l)||entry.description||"",price,
   count:entry.count||product.count||null,options:nodes,sections});
 }
 return [...groups.values()].filter(group=>group.programs.length);
}
// Public editorial data only. Route availability is per option, never inferred
// from a sibling, the number of lessons or the displayed course price.
export function smartStartTreeInstruction(tree){
 if(!Array.isArray(tree)||!tree.length)return "";
 return tree.map(group=>group.title+"\n"+group.programs.map(p=>{
  const choices=p.options.map(row=>{
   const kind=row.id==="personality-assessment"?"self-paced":row.id==="life-coaching"?"life balance session":row.kind;
   return [row.title,"key="+(row.sessionId||row.id),kind,row.duration,
    row.href&&row.credits===0?"open for confirmation":"held/unavailable",row.status].filter(Boolean).join(" | ");
  });
  const curriculum=p.sections.map(s=>[s.title,s.status==="planned"?"planned":null,
   s.durationMinutes&&p.id!=="express-relax"?s.durationMinutes+" min":null,s.priceDetail,s.lessons.map(x=>x.title+(x.id?" ["+x.id+"]":"")).join(", ")].filter(Boolean).join(" · "));
  return [p.title+" ["+p.id+"]",p.description,p.count?"count="+p.count:null,p.price.detail,
   ...choices,...curriculum.map(line=>"curriculum only · "+line)].filter(Boolean).join(" / ");
 }).join("\n")).join("\n");
}

// The manual catalogue must render the exact same direction-filtered rows as
// the suggestion. A visible sibling does not admit or advertise an unrelated
// session. Keep the explicit All mode and curriculum information unchanged.
export function smartStartScopedProgramTree(tree,rankedRows,direction,suggestion=null){
 if(!Array.isArray(tree))return []
 if(direction==='all')return tree
 if(direction!=='relax'&&direction!=='goal')return []
 const allowed=new Set(Array.isArray(rankedRows)?rankedRows:[])
 return tree.map(group=>({...group,programs:group.programs.flatMap(program=>{
  const options=program.options.filter(row=>allowed.has(row)&&row!==suggestion)
  return options.some(row=>row.href)?[{...program,options}]:[]
 })})).filter(group=>group.programs.length)
}
