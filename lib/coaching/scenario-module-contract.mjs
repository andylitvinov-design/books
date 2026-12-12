// Pure validation of static authored module definitions; no runtime/provider authority.
export const SCENARIO_MODULE_LOCALES=Object.freeze(['ru','en','es'])
const stableId=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9_-]{0,119}$/.test(s)
const text=s=>typeof s==='string'&&s.trim().length>0
const fail=()=>{throw Error('SCENARIO_MODULE_INVALID')}
export function createScenarioModuleRegistry(definitions){
 if(!Array.isArray(definitions))fail()
 const byId=new Map(),releases=new Set()
 for(const m of definitions){
  if(!m||!stableId(m.id)||!stableId(m.release)||!stableId(m.renderer)||byId.has(m.id)||releases.has(m.release)||
   m.topic?.id!==m.id||m.topic?.programId!==m.id||!['coaching','therapy'].includes(m.programType)||
   m.execution!=='local-authored-guidance'||m.personalLiveAdmission!=='not-granted'||!stableId(m.reviewVersion)||
   !['card','href','blueprint','timeGuidance','instruction'].every(k=>typeof m[k]==='function'))fail()
  const t=m.time,c=m.clock
  if(!t||!c||![t.minimum,t.target,t.closureBy,t.maximum,c.exploration,c.integration,c.closing,c.wrapUp].every(Number.isSafeInteger)||
   !(0<t.minimum&&t.minimum<=t.target&&t.target<=t.closureBy&&t.closureBy<=t.maximum&&t.maximum<=7200)||
   !(0<c.exploration&&c.exploration<=c.integration&&c.integration<=c.closing&&c.closing<=t.target&&0<c.wrapUp&&c.wrapUp<=t.target)||!text(c.prompt))fail()
  for(const locale of SCENARIO_MODULE_LOCALES){
   const card=m.card(locale),blueprint=m.blueprint(locale)
   if(!text(m.topic.title?.[locale])||!text(m.topic.description?.[locale])||
    !card||!text(card.cta)||!text(card.title)||!text(card.description)||!text(card.duration)||
    !text(m.instruction(locale))||!text(m.timeGuidance(locale,0))||
    m.href(locale,'mira')!=='/'+locale+'/my-coach/programs/'+m.id+'?coach=mira'||
    !blueprint||blueprint.id!==m.id||blueprint.version!==m.release||blueprint.mode!==m.programType||blueprint.durationSeconds!==t.target||
    !Array.isArray(blueprint.stages)||!blueprint.stages.length||!Array.isArray(blueprint.checkpoints)||!blueprint.checkpoints.length)fail()
   const fields=new Set(blueprint.checkpoints.map(x=>x.id)),stages=new Set(blueprint.stages.map(x=>x.id))
   if(fields.size!==blueprint.checkpoints.length||stages.size!==blueprint.stages.length||
    blueprint.checkpoints.some(x=>!stableId(x.id)||!text(x.label)||!text(x.question)||!stages.has(x.progressStage)))fail()
   for(const f of blueprint.checkpoints)if(f.requiresConsent&&(!fields.has(f.requiresConsent)||blueprint.checkpoints.find(x=>x.id===f.requiresConsent)?.kind!=='consent'))fail()
   for(const s of blueprint.stages)if(!stableId(s.id)||!text(s.label)||!Array.isArray(s.fields)||s.fields.some(id=>!fields.has(id)||blueprint.checkpoints.find(x=>x.id===id)?.progressStage!==s.id))fail()
   if(blueprint.stages.flatMap(x=>x.fields).length!==fields.size||new Set(blueprint.stages.flatMap(x=>x.fields)).size!==fields.size)fail()
  }
  byId.set(m.id,Object.freeze({...m,time:Object.freeze({...t}),clock:Object.freeze({...c})}));releases.add(m.release)
 }
 const ids=Object.freeze([...byId.keys()])
 return Object.freeze({ids,get:id=>typeof id==='string'?byId.get(id)||null:null})
}
