import {compileStandardScenario} from './standard-scenario-contract.mjs'

const blank = () => ({ru:'', en:'', es:''})
export function studioSource(row) {
  const stages = ['situation','method','insight','support','integration']
  return {
    slug:'', edition:1, published:false,
    title:row?.title ?? blank(), description:row?.description ?? blank(),
    stages: stages.map((id,i) => {
      const stage = row?.stages[i+1]
      return {id, label:stage?.label ?? blank(), fields:stage
        ? stage.fields.map(f => ({key:f.id.slice(row.id.length+1),label:f.label,question:f.question}))
        : [{key:id,label:blank(),question:blank()}]}
    }),
    ...(row?.interactions?.length ? {interactions:row.interactions.map(x =>
      ({kind:x.kind,field:x.fieldId.slice(row.id.length+1)}))} : {})
  }
}

export function checkStudioSource(source, existing) {
  if (source?.published !== false) throw Error('draft')
  const row = compileStandardScenario(source)
  if (existing.some(item => item.id === row.id || (item.slug===row.slug && item.edition>=row.edition))) throw Error('version')
  return row
}

// Standard Studio authoring: non-runtime field editing helpers only.
const emptyLocale=()=>({ru:'',en:'',es:''});
const editStage=(source,index)=>{
 if(!Array.isArray(source?.stages)||!Number.isSafeInteger(index)||index<0||index>=source.stages.length)throw Error('STUDIO_STAGE');
 const stage=source.stages[index];if(!Array.isArray(stage.fields))throw Error('STUDIO_FIELDS');
 return stage;
};
const withFields=(source,index,fields)=>({...source,stages:source.stages.map((s,i)=>i===index?{...s,fields}:s)});
export function appendStudioField(source,stageIndex){
 const stage=editStage(source,stageIndex);
 if(stage.fields.length>=4||source.stages.reduce((n,s)=>n+s.fields.length,0)>=20)throw Error('STUDIO_FIELD_LIMIT');
 const taken=new Set(source.stages.flatMap(s=>s.fields.map(f=>f.key)));
 let suffix=1;while(taken.has(stage.id+'_field'+suffix))suffix++;
 const key=stage.id+'_field'+suffix;
 return withFields(source,stageIndex,[...stage.fields,{key,label:emptyLocale(),question:emptyLocale()}]);
}
export function removeStudioField(source,stageIndex,key){
 const stage=editStage(source,stageIndex);
 if(stage.fields.length<=1)throw Error('STUDIO_FIELD_MINIMUM');
 if(!stage.fields.some(f=>f.key===key))throw Error('STUDIO_FIELD_UNKNOWN');
 if(source.interactions?.some(x=>x.field===key))throw Error('STUDIO_FIELD_IN_USE');
 return withFields(source,stageIndex,stage.fields.filter(f=>f.key!==key));
}