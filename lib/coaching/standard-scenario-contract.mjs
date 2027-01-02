import {boundariesLessons} from '../commerce/personal-boundaries-offer.mjs'
// Standard, nonclinical 20-minute thematic modules only. No provider, account, consent or clock authority.
const locales=["en","ru","es"]
const stageIds=["contact","situation","method","insight","support","integration"]
const stageTimes=[0,2,5,9,13,17,20]
// Reviewed presentation adapters; manifests cannot introduce executable code.
const interactionKinds=new Set(["tarot-selection-v1"])
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v))
const loc=(v,max=1200)=>plain(v)&&Object.keys(v).length===3&&locales.every(l=>typeof v[l]==="string"&&v[l].trim().length>0&&v[l].length<=max)
const order=(a,b)=>a.slug<b.slug?-1:a.slug>b.slug?1:a.edition-b.edition
export function compileStandardScenario(input){
 const fail=detail=>{throw Error("STANDARD_SCENARIO_INVALID:"+detail)};
 if(!plain(input)||Object.keys(input).some(k=>!["slug","edition","published","title","description","stages","interactions"].includes(k))||
  typeof input.slug!=="string"||!/^[a-z][a-z0-9_]{1,35}$/.test(input.slug)||
  !Number.isInteger(input.edition)||input.edition<1||input.edition>999||
  typeof input.published!=="boolean"||!loc(input.title,160)||!loc(input.description,600)||
  !Array.isArray(input.stages)||input.stages.length!==5)fail("header");
 const id="module_"+input.slug+"_v"+input.edition,seen=new Set(),questions=Object.fromEntries(locales.map(l=>[l,new Set()]));
 const stages=[{id:"contact",label:{en:"Contact",ru:"Контакт",es:"Contacto"},start:0,end:2,fields:[]}];
 let total=0;
 for(const [i,s] of input.stages.entries()){
  if(!plain(s)||Object.keys(s).some(k=>!["id","label","fields"].includes(k))||s.id!==stageIds[i+1]||!loc(s.label,160)||!Array.isArray(s.fields)||s.fields.length<1||s.fields.length>4)fail("stage");
  const fields=[];
  for(const f of s.fields){
   if(!plain(f)||Object.keys(f).some(k=>!["key","label","question"].includes(k))||typeof f.key!=="string"||!/^[a-z][a-z0-9_]{1,35}$/.test(f.key)||seen.has(f.key)||!loc(f.label,160)||!loc(f.question,600))fail("field");
   seen.add(f.key);total++;
   for(const lang of locales){const q=f.question[lang].trim();if(questions[lang].has(q))fail("duplicate question");questions[lang].add(q)}
   fields.push({id:id+"_"+f.key,label:f.label,question:f.question,kind:"text",progressStage:s.id});
  }
  stages.push({id:s.id,label:s.label,start:stageTimes[i+1],end:stageTimes[i+2],fields});
 }
 if(total>20)fail("field budget");
 const interactions=[],usedKinds=new Set(),usedFields=new Set();
 if(Object.hasOwn(input,"interactions")){
  if(!Array.isArray(input.interactions)||input.interactions.length<1||input.interactions.length>4)fail("interactions");
  for(const interaction of input.interactions){
   if(!plain(interaction)||Object.keys(interaction).length!==2||!Object.hasOwn(interaction,"kind")||!Object.hasOwn(interaction,"field")||
    !interactionKinds.has(interaction.kind)||!seen.has(interaction.field)||usedKinds.has(interaction.kind)||usedFields.has(interaction.field))fail("interaction");
   usedKinds.add(interaction.kind);usedFields.add(interaction.field);
   interactions.push({kind:interaction.kind,fieldId:id+"_"+interaction.field});
  }
 }
 return {id,slug:input.slug,edition:input.edition,published:input.published,title:input.title,description:input.description,stages,...(interactions.length?{interactions}:{})};
}
// One authored program owns its ordered lesson IDs. This preset reuses the
// existing nonclinical 20-minute engine; only the exact trial edition can carry a paid offer.
export function compileStandardProgram(input){
 const fail=detail=>{throw Error("STANDARD_PROGRAM_INVALID:"+detail)};
 if(!plain(input)||Object.keys(input).some(k=>!["kind","slug","edition","published","title","description","access","sessions"].includes(k))||
  input.kind!=="program"||typeof input.slug!=="string"||!/^[a-z][a-z0-9_]{1,19}$/.test(input.slug)||
  !Number.isInteger(input.edition)||input.edition<1||input.edition>999||typeof input.published!=="boolean"||
  !loc(input.title,160)||!loc(input.description,600)||(input.slug==="personal_boundaries"&&input.published ? input.edition!==1||input.access!=="personal-boundaries-v1" : input.access!=="free")||
  !Array.isArray(input.sessions)||input.sessions.length<1||input.sessions.length>24)fail("header or unsupported format");
 if(input.access==='personal-boundaries-v1'&&(input.sessions.length!==boundariesLessons.length||
   input.sessions.some((lesson,i)=>'module_personal_boundaries_'+lesson?.slug+'_v1'!==boundariesLessons[i])))fail('lesson order')
 const seen=new Set(),count=input.sessions.length,programId="module-program-"+input.slug+"-v"+input.edition;
 return input.sessions.map((lesson,i)=>{
  if(!plain(lesson)||Object.keys(lesson).some(k=>!["slug","title","description","stages","interactions"].includes(k))||
   typeof lesson.slug!=="string"||!/^[a-z][a-z0-9_]{1,14}$/.test(lesson.slug)||seen.has(lesson.slug))fail("lesson");
  seen.add(lesson.slug);
  const row=compileStandardScenario({slug:input.slug+"_"+lesson.slug,edition:input.edition,published:input.published,title:lesson.title,description:lesson.description,stages:lesson.stages,...(Object.hasOwn(lesson,"interactions")?{interactions:lesson.interactions}:{})});
  return {...row,program:{id:programId,slug:input.slug,edition:input.edition,title:input.title,description:input.description,number:i+1,count,access:input.access}};
 });
}
export function projectStandardScenarios(rows){
 if(!Array.isArray(rows))throw Error("STANDARD_SCENARIO_ROSTER_INVALID");
 const sorted=rows.slice().sort(order),ids=new Set();
 for(const row of sorted){if(ids.has(row.id))throw Error("STANDARD_SCENARIO_DUPLICATE:"+row.id);ids.add(row.id)}
 const runtime=sorted.filter(r=>r.published).map(({published,...r})=>r);
 const publicRows=runtime.map(({id,slug,edition,title,description,interactions,program})=>({id,slug,edition,title,description,...(interactions?{interactions}:{}),...(program?{program}:{})}));
 return {publicRows,runtime};
}
