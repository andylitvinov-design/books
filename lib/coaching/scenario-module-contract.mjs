// Pure validation of static authored module definitions; no runtime/provider authority.
export const SCENARIO_MODULE_LOCALES=Object.freeze(['ru','en','es'])
const stableId=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9_-]{0,119}$/.test(s)
const text=s=>typeof s==='string'&&s.trim().length>0
const fail=()=>{throw Error('SCENARIO_MODULE_INVALID')}
export function createScenarioModuleRegistry(definitions){
 if(!Array.isArray(definitions))fail()
 const byId=new Map(),releases=new Set()
 for(const m of definitions){
  if(!m||typeof m.published!=='boolean'||!stableId(m.id)||!stableId(m.release)||!stableId(m.renderer)||byId.has(m.id)||releases.has(m.release)||
   m.topic?.id!==m.id||m.topic?.programId!==m.id||!['coaching','therapy'].includes(m.programType)||
   m.execution!=='local-authored-guidance'||m.personalLiveAdmission!=='not-granted'||!stableId(m.reviewVersion)||m.renderer!=='interactive-guided-v1'||m.access!=='free'||!stableId(m.art)||
   !['card','href','blueprint','timeGuidance','instruction','scenario','guideStage'].every(k=>typeof m[k]==='function')||
   !m.flow||!['steps','derive','normalize','finished','protocol'].every(k=>typeof m.flow[k]==='function')||
   !m.audio||!['track','resolve','style'].every(k=>typeof m.audio[k]==='function')||!stableId(m.audio.version)||!['dream-practice-v1-','guided-practice-v1-'].includes(m.audio.cachePrefix))fail()
  if(m.music&&(!m.music.track||!['find','create'].every(k=>typeof m.music[k]==='function')))fail()
  const t=m.time,c=m.clock
  if(!t||!c||![t.minimum,t.target,t.closureBy,t.maximum,c.exploration,c.integration,c.closing,c.wrapUp].every(Number.isSafeInteger)||
   !(0<t.minimum&&t.minimum<=t.target&&t.target<=t.closureBy&&t.closureBy<=t.maximum&&t.maximum<=7200)||
   !(0<c.exploration&&c.exploration<=c.integration&&c.integration<=c.closing&&c.closing<=t.target&&0<c.wrapUp&&c.wrapUp<=t.target)||!text(c.prompt))fail()
  for(const locale of SCENARIO_MODULE_LOCALES){
   const card=m.card(locale),blueprint=m.blueprint(locale),steps=m.flow.steps(locale),scenario=m.scenario(locale)
   if(!text(m.topic.title?.[locale])||!text(m.topic.description?.[locale])||
    !card||!text(card.cta)||!text(card.title)||!text(card.description)||!text(card.duration)||!text(card.price)||card.credits!==0||
    !scenario||scenario.id!==m.id||scenario.release!==m.release||!Array.isArray(scenario.stages)||
    !Array.isArray(steps)||!steps.some(s=>s.kind==='guide')||steps.at(-1)?.kind!=='finish'||!steps.some(s=>s.kind==='return')||
    steps.filter(s=>s.kind==='guide').some(s=>!m.guideStage(s.stage)||!text(s.text)||!Number.isSafeInteger(s.seconds)||s.seconds<1)||
    !text(m.instruction(locale))||!text(m.timeGuidance(locale,0))||
    m.href(locale,'mira')!=='/'+locale+'/my-coach/programs/'+m.id+'?coach=mira'||
    !blueprint||blueprint.id!==m.id||blueprint.version!==m.release||blueprint.mode!==m.programType||blueprint.durationSeconds!==t.target||
    !Array.isArray(blueprint.stages)||!blueprint.stages.length||!Array.isArray(blueprint.checkpoints)||!blueprint.checkpoints.length)fail()
   const fields=new Set(blueprint.checkpoints.map(x=>x.id)),stages=new Set(blueprint.stages.map(x=>x.id))
   const stepsFields=steps.filter(s=>s.kind==='field').map(s=>s.field?.id)
   const firstGuide=steps.findIndex(s=>s.kind==='guide'),lastGuide=steps.findLastIndex(s=>s.kind==='guide'),permission=steps.findIndex(s=>s.field?.kind==='consent'),returned=steps.findIndex(s=>s.kind==='return')
   if(permission<0||permission>=firstGuide||returned<=lastGuide||steps.filter(s=>s.field?.kind==='consent').length!==1)fail()
   for(const step of steps.filter(s=>s.kind==='guide')){
    if(!stages.has(step.stage))fail()
    const track=m.audio.track(locale,'mira',step.stage)
    if(track&&(track.text!==step.text||track.edition!==m.release||m.audio.resolve(locale,'mira',track.slide,m.release)?.href!==track.href))fail()
   }
   if(stepsFields.length!==fields.size||new Set(stepsFields).size!==fields.size||stepsFields.some(id=>!fields.has(id)))fail()
   if(fields.size!==blueprint.checkpoints.length||stages.size!==blueprint.stages.length||
    blueprint.checkpoints.some(x=>!stableId(x.id)||!text(x.label)||!text(x.question)||!stages.has(x.progressStage)))fail()
   for(const f of blueprint.checkpoints)if(f.requiresConsent&&(!fields.has(f.requiresConsent)||blueprint.checkpoints.find(x=>x.id===f.requiresConsent)?.kind!=='consent'))fail()
   for(const s of blueprint.stages)if(!stableId(s.id)||!text(s.label)||!Array.isArray(s.fields)||s.fields.some(id=>!fields.has(id)||blueprint.checkpoints.find(x=>x.id===id)?.progressStage!==s.id))fail()
   if(blueprint.stages.flatMap(x=>x.fields).length!==fields.size||new Set(blueprint.stages.flatMap(x=>x.fields)).size!==fields.size)fail()
  }
  byId.set(m.id,Object.freeze({...m,time:Object.freeze({...t}),clock:Object.freeze({...c})}));releases.add(m.release)
 }
 const ids=Object.freeze([...byId.keys()].filter(id=>byId.get(id).published===true))
 return Object.freeze({ids,get:id=>typeof id==='string'&&byId.get(id)?.published===true?byId.get(id):null})
}
