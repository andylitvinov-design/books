// Overlay editable copy from an immutable published version. Eligibility,
// consent and evidence rules come from the bound domain schema.
export function registeredCourseSchema(template,schema,{sessionId,schemaVersion,releaseId,locale}){
 if(!schema||template?.sessionId!==sessionId||template.schemaVersion!==schemaVersion||
   template.releaseId!==releaseId||template.programType!=='coaching')return null
 const authored=new Map(schema.checkpoints.map(field=>[field.id,field]))
 const checkpoints=[]
 for(const field of template.fields){
  const original=authored.get(field.id)
  // Clarity's opening/contact fields are managed by the opening gate and
  // remain in the template for the rail. They are not thematic evidence.
  if(!original){if(releaseId&&field.stageId==='contact')continue;return null}
  if(field.questionId!==field.id||!field.label?.[locale]||!field.question?.[locale]||
    (original.progressStage&&field.stageId!==original.progressStage))return null
  checkpoints.push({...original,label:field.label[locale],question:field.question[locale],progressStage:field.stageId})
  authored.delete(field.id)
 }
 if([...authored.values()].some(field=>!field.archived))return null
 return {...schema,templateVersion:template.templateVersion,checkpoints}
}

export function registeredCourseStages(template,stages,locale){
 if(!stages||stages.length!==template.stages.length)return null
 const registered=[]
 for(const stage of template.stages){
  const source=stages.find(s=>s.id===stage.id)
  if(!source||!stage.label?.[locale])return null
  registered.push({...source,label:stage.label[locale]})
 }
 return registered
}
