// Overlay editable copy from an immutable published version. Eligibility,
// consent and evidence rules come from the bound domain schema.
const text=value=>typeof value==='string'&&value.trim().length>0
const uniqueIds=rows=>Array.isArray(rows)&&rows.every(row=>text(row?.id))&&
 new Set(rows.map(row=>row.id)).size===rows.length

export function registeredCourseSchema(template,schema,{sessionId,schemaVersion,releaseId,locale}){
 if(!schema||!template||template.sessionId!==sessionId||template.schemaVersion!==schemaVersion||
   template.releaseId!==releaseId||template.programType!=='coaching'||
   !uniqueIds(schema.checkpoints)||!uniqueIds(template.fields)||!uniqueIds(template.stages)||
   !template.stages.length)return null
 const stageIds=new Set(template.stages.map(stage=>stage.id))
 const authored=new Map(schema.checkpoints.map(field=>[field.id,field]))
 const checkpoints=[]
 for(const field of template.fields){
  if(field.questionId!==field.id||!stageIds.has(field.stageId)||
    !text(field.label?.[locale])||!text(field.question?.[locale]))return null
  const original=authored.get(field.id)
  // Clarity's opening/contact fields are managed by the opening gate and
  // remain in the template for the rail. They are not thematic evidence.
  if(!original){if(releaseId&&field.stageId==='contact')continue;return null}
  if(original.progressStage&&field.stageId!==original.progressStage)return null
  checkpoints.push({...original,label:field.label[locale],question:field.question[locale],progressStage:field.stageId})
  authored.delete(field.id)
 }
 if([...authored.values()].some(field=>!field.archived))return null
 return {...schema,templateVersion:template.templateVersion,checkpoints}
}

export function registeredCourseStages(template,stages,locale){
 if(!uniqueIds(stages)||!uniqueIds(template?.stages)||!stages.length||
   stages.length!==template.stages.length)return null
 const registered=[]
 // Studio may edit localized copy, but it cannot reorder the authored
 // scenario or replace its timing and progression semantics.
 for(const [index,stage] of template.stages.entries()){
  const source=stages[index]
  if(source.id!==stage.id||!text(stage.label?.[locale]))return null
  registered.push({...source,label:stage.label[locale]})
 }
 return registered
}
