// HH shared knowledge catalogue; pure, no network or client data.
const core=(function intelligenceCore(){
 const SESSION='hh_coach_intelligence',RELEASE='catalog-v1',VERSION='hh-coach-intelligence-v1'
 const kinds=Object.freeze(['quotes','wisdom','stories','metaphors','knowledge','methodology','exercises','questions','dialogues'])
 const locales=Object.freeze(['en','ru','es'])
 const profiles=Object.freeze({merlin:['jung','mythology','symbolism','philosophy'],caesar:['stoicism','leadership','strategy'],mira:['mindfulness','acceptance','self_support'],max:['motivation','action','goals'],sofia:['relationships','feelings','communication'],alex:['logic','business','systems'],harry:['courage','obstacles','support'],genie:['imagination','wishes','creativity']})
 for(const row of Object.values(profiles))Object.freeze(row)
 const personas=Object.freeze(Object.keys(profiles)),traditions=Object.freeze([...new Set(Object.values(profiles).flat())])
 const topics=Object.freeze([...new Set([...traditions,'control','anxiety','uncertainty','resilience','grounding','values','meaning','resources','options','decision','boundaries','habits','feedback','coaching','rest','change'])])
 const stages=Object.freeze(['rehearsal','goal','reality','resources','options','action','review']),programs=Object.freeze(['anti-stress','clarity','acquaintance','goal','business','personal'])
 const attributions=Object.freeze(['exact_quote','free_translation','paraphrase','hh_original','fictional']),rights=Object.freeze(['unreviewed','public_domain','owned','licensed']),statuses=Object.freeze(['draft','approved','retired'])
 const clone=x=>JSON.parse(JSON.stringify(x))
 const pin=x=>Array.isArray(x)?Object.freeze(x.map(pin)):x&&typeof x==='object'?Object.freeze(Object.fromEntries(Object.entries(x).map(([k,v])=>[k,pin(v)]))):x
 const safe=(s,n)=>typeof s==='string'&&s.length<=n,nonempty=(s,n)=>safe(s,n)&&s.trim().length>0
 const local=(o,n)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===3&&locales.every(l=>nonempty(o[l],n))
 const id=s=>typeof s==='string'&&/^[a-z][a-z0-9_-]{1,95}$/.test(s)
 const list=(a,allowed,min,max)=>Array.isArray(a)&&a.length>=min&&a.length<=max&&new Set(a).size===a.length&&a.every(x=>allowed.includes(x))
 const fields=Object.freeze(['id','kind','title','text','topics','traditions','personas','stages','programs','attribution','author','work','section','source','rights','status','publicApproved'])
 const invalid=()=>{throw Error('INVALID_INTELLIGENCE_ENTRY')}
 function validateEntry(e){
  if(!e||typeof e!=='object'||Array.isArray(e)||Object.keys(e).length!==fields.length||!fields.every(k=>Object.hasOwn(e,k))||!id(e.id)||!kinds.includes(e.kind)||!local(e.title,160)||!local(e.text,1000)||!list(e.topics,topics,1,8)||!list(e.traditions,traditions,0,4)||!list(e.personas,personas,0,8)||!list(e.stages,stages,1,7)||!list(e.programs,programs,1,6)||!attributions.includes(e.attribution)||!safe(e.author,160)||!safe(e.work,200)||!safe(e.section,100)||!safe(e.source,400)||!rights.includes(e.rights)||!statuses.includes(e.status)||typeof e.publicApproved!=='boolean')invalid()
  if(e.publicApproved&&e.status!=='approved')invalid()
  if(e.status==='approved'&&(e.rights==='unreviewed'||!nonempty(e.source,400)||!nonempty(e.author,160)))invalid()
  if(['exact_quote','free_translation','paraphrase'].includes(e.attribution)&&e.status==='approved'&&(!nonempty(e.work,200)||!nonempty(e.section,100)||!/^https:\/\/[^\s]+$/.test(e.source)))invalid()
  if(e.kind==='quotes'&&e.status==='approved'&&!['exact_quote','free_translation','hh_original'].includes(e.attribution))invalid()
  return e
 }
 const isScope=(sessionId,releaseId)=>sessionId===SESSION&&releaseId===RELEASE
 const labels=[['Quotes','Цитаты','Citas'],['Wisdom','Мудрость','Sabiduría'],['Stories','Притчи','Relatos'],['Metaphors','Метафоры','Metáforas'],['Knowledge','Знания','Conocimiento'],['Methodology','Методики','Metodología'],['Exercises','Упражнения','Ejercicios'],['Questions','Вопросы','Preguntas'],['Dialogues','Диалоги','Diálogos']]
 function makeField(entry){const e=validateEntry(entry);return {id:e.id,stageId:e.kind,questionId:e.id,kind:'text',label:clone(e.title),question:clone(e.text),intelligence:clone(e)}}
 function makeTemplate(entries){return validateCatalog({sessionId:SESSION,releaseId:RELEASE,templateVersion:VERSION,schemaVersion:VERSION,programType:'coaching',durationSeconds:180,stages:kinds.map((k,i)=>({id:k,label:Object.fromEntries(locales.map((l,j)=>[l,labels[i][j]]))})),fields:entries.map(makeField)})}
 function validateCatalog(t){
  if(!t||!isScope(t.sessionId,t.releaseId)||t.schemaVersion!==VERSION||!nonempty(t.templateVersion,160)||!Array.isArray(t.fields)||t.fields.length<1||t.fields.length>300||!Array.isArray(t.stages)||t.stages.length!==kinds.length||t.stages.some((s,i)=>s.id!==kinds[i]||!local(s.label,160)))invalid()
  const ids=new Set()
  for(const f of t.fields){const e=validateEntry(f.intelligence);if(f.id!==e.id||f.questionId!==e.id||f.stageId!==e.kind||f.kind!=='text'||ids.has(e.id)||!locales.every(l=>f.label[l]===e.title[l]&&f.question[l]===e.text[l]))invalid();ids.add(e.id)}
  return t
 }
 function editCatalog(t,entry){validateCatalog(t);const next=clone(t),f=makeField(entry),at=next.fields.findIndex(row=>row.id===f.id);if(at<0)next.fields.push(f);else next.fields[at]=f;return validateCatalog(next)}
 const nativeTopics={anti_stress_ground:['grounding','acceptance','control','anxiety','self_support'],anti_stress_calm:['acceptance','control','anxiety','rest','mindfulness'],anti_stress_resource:['resources','rest','self_support','acceptance','support'],anti_stress_mini:['grounding','acceptance','control','anxiety','self_support'],clarity_day_1:['values','meaning','acceptance','coaching','uncertainty'],clarity_day_2:['control','resources','options','decision','uncertainty','goals'],clarity_day_3:['action','goals','habits','motivation','courage'],acquaintance_public:['coaching','values','meaning','acceptance']}
 function rehearsalScope(selection,program){
  const topic=selection?.courseSessionId,prefix=program==='anti-stress'?'anti_stress_':program==='clarity'?'clarity_':program==='acquaintance'?'acquaintance_':'!'
  if(typeof topic!=='string'||!topic.startsWith(prefix)||!Object.hasOwn(nativeTopics,topic)||!personas.includes(selection.personaId)||!locales.includes(selection.locale))return null
  return {personaId:selection.personaId,locale:selection.locale,program,courseSessionId:topic,stage:'rehearsal',provider:'free-public',fictional:true,consented:true,blocked:false,allowedTopics:[...nativeTopics[topic]],allowedKinds:['quotes','wisdom','metaphors']}
 }
 // The server owns all eligibility; model tool arguments cannot select persona, stage or provider.
 function buildContext(template,scope){
  if(!scope||scope.provider!=='free-public'||scope.fictional!==true||scope.consented!==true||scope.blocked!==false||!personas.includes(scope.personaId)||!locales.includes(scope.locale)||!programs.includes(scope.program)||scope.stage!=='rehearsal'||!list(scope.allowedTopics,topics,1,topics.length)||!list(scope.allowedKinds,['quotes','wisdom','metaphors'],1,3))return null
  // Resolve the exact public session again, rather than accepting a caller's
  // arbitrary topic list or expanding the public route into a private program.
  const canonical=rehearsalScope({personaId:scope.personaId,locale:scope.locale,courseSessionId:scope.courseSessionId},scope.program)
  if(!canonical||!scope.allowedTopics.every(t=>canonical.allowedTopics.includes(t))||!scope.allowedKinds.every(k=>canonical.allowedKinds.includes(k)))return null
  validateCatalog(template)
  const bounded={...canonical,allowedTopics:[...scope.allowedTopics],allowedKinds:[...scope.allowedKinds]}
  const entries=template.fields.map(f=>f.intelligence).filter(e=>e.status==='approved'&&e.publicApproved&&bounded.allowedKinds.includes(e.kind)&&e.programs.includes(bounded.program)&&e.stages.includes(bounded.stage)&&e.topics.some(t=>bounded.allowedTopics.includes(t)))
  // The existing editor remains mutable, but every live public context pins a
  // detached, immutable scope and reviewed entries. Unexpected scope metadata
  // (including private data mistakenly passed by a caller) never enters it.
  return pin({version:template.templateVersion,scope:bounded,entries:clone(entries)})
 }
 function declarations(context){
  if(!context?.entries?.length)return []
  const available=[...new Set(context.entries.map(e=>e.kind))],schema={topics:{type:'ARRAY',items:{type:'STRING',enum:[...context.scope.allowedTopics]},minItems:1,maxItems:3},tradition:{type:'STRING',enum:traditions}}
  return [...(available.includes('quotes')?[{name:'find_quote',description:'Retrieve one reviewed short public quotation or original aphorism for this fictional rehearsal. Never send personal details.',parameters:{type:'OBJECT',properties:schema,required:['topics']}}]:[]),{name:'find_knowledge',description:'Retrieve one reviewed public illustrative reference. Never send personal details or change the session stage.',parameters:{type:'OBJECT',properties:{...schema,kind:{type:'STRING',enum:available}},required:['topics','kind']}}]
 }
 const contentKey=(entry,locale)=>'text:'+entry.text[locale].normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'')
 function select(context,name,args,seen){
  if(!context||!args||typeof args!=='object'||Array.isArray(args)||!['find_quote','find_knowledge'].includes(name)||!Object.keys(args).every(k=>['topics','tradition',...(name==='find_knowledge'?['kind']:[])].includes(k))||!list(args.topics,context.scope.allowedTopics,1,3)||(args.tradition!==undefined&&!traditions.includes(args.tradition)))return null
  const kind=name==='find_quote'?'quotes':args.kind
  if(!context.scope.allowedKinds.includes(kind))return null
  const p=profiles[context.scope.personaId],locale=context.scope.locale
  const ranked=context.entries.filter(e=>e.kind===kind&&!seen.has(e.id)&&!seen.has(contentKey(e,locale))&&(!args.tradition||e.traditions.includes(args.tradition))).map(e=>({e,hits:e.topics.filter(t=>args.topics.includes(t)).length,affinity:Number(e.personas.includes(context.scope.personaId))*2+e.traditions.filter(t=>p.includes(t)).length})).filter(x=>x.hits>0).sort((a,b)=>b.hits-a.hits||b.affinity-a.affinity||a.e.id.localeCompare(b.e.id))
  const e=ranked[0]?.e
  return e?{id:e.id,revision:context.version,kind:e.kind,text:e.text[locale],author:e.author,work:e.work,section:e.section,source:e.source,attribution:e.attribution}:null
 }
 function createToolHandler(context){
  const used=new Set(),calls=new Set();let turnUsed=false,attempts=0,delivered=0
  return {turnComplete(){turnUsed=false},handle(toolCall){
   const f=toolCall?.functionCalls
   if(!Array.isArray(f)||f.length<1||f.length>4||attempts+f.length>24)throw Error('HH_INTELLIGENCE_TOOL_LIMIT')
   const batch=new Set()
   for(const c of f){if(!c||!['find_quote','find_knowledge'].includes(c.name)||typeof c.id!=='string'||!/^[A-Za-z0-9_.:-]{1,160}$/.test(c.id)||calls.has(c.id)||batch.has(c.id))throw Error('HH_INTELLIGENCE_TOOL_INVALID');batch.add(c.id)}
   attempts+=f.length
   return {toolResponse:{functionResponses:f.map(c=>{calls.add(c.id);const item=!turnUsed&&delivered<6?select(context,c.name,c.args,used):null;if(item){used.add(item.id);used.add(contentKey(context.entries.find(e=>e.id===item.id),context.scope.locale));delivered++;turnUsed=true}return {id:c.id,name:c.name,response:item?{available:true,item}:{available:false}}})}}
  }}
 }
 return {SESSION,RELEASE,VERSION,kinds,locales,profiles,personas,traditions,topics,stages,programs,attributions,rights,statuses,isScope,validateEntry,validateCatalog,makeTemplate,editCatalog,rehearsalScope,buildContext,declarations,select,createToolHandler}
})()
export const {SESSION,RELEASE,VERSION,kinds,locales,profiles,personas,traditions,topics,stages,programs,attributions,rights,statuses,isScope,validateEntry,validateCatalog,makeTemplate,editCatalog,rehearsalScope,buildContext,declarations,select,createToolHandler}=core
