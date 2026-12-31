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

// For schema-validated JSON (only integer numbers), jsonb adds one space
// after each separator and colon. Key order does not affect UTF-8 size.
export function studioScenarioStorageBytes(source) {
  let spaces=0
  const json=JSON.stringify(source,(_key,value)=>{
    if(typeof value==='string'&&/[\u0000\ud800-\udfff]/u.test(value))throw Error('storage')
    if(value && typeof value==='object'){
      const count=Object.keys(value).length
      spaces+=Math.max(0,count-1)+(Array.isArray(value)?0:count)
    }
    return value
  })
  return new TextEncoder().encode(json).byteLength+spaces
}

export function checkStudioSource(source, existing) {
  if (source?.published !== false) throw Error('draft')
  const row = compileStandardScenario(source)
  if (studioScenarioStorageBytes(source)>131072) throw Error('storage')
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

const STUDIO_LOCALES=['ru','en','es'];
// Report the first incomplete field without exposing raw draft text.
export function firstStudioLanguageIssue(source, preferred='ru'){
 const locales=STUDIO_LOCALES.includes(preferred)?[preferred,...STUDIO_LOCALES.filter(l=>l!==preferred)]:STUDIO_LOCALES;
 const fields=[{kind:'title',value:source?.title,max:160},{kind:'description',value:source?.description,max:600}];
 if(Array.isArray(source?.stages))source.stages.forEach((stage,stageIndex)=>{
  fields.push({kind:'stage',value:stage?.label,max:160,stageIndex});
  if(Array.isArray(stage?.fields))stage.fields.forEach((field,fieldIndex)=>{
   fields.push({kind:'label',value:field?.label,max:160,stageIndex,fieldIndex});
   fields.push({kind:'question',value:field?.question,max:600,stageIndex,fieldIndex});
  });
 });
 for(const locale of locales)for(const entry of fields){
  const value=entry.value?.[locale],reason=typeof value!=='string'||!value.trim()?'required':value.length>entry.max?'length':null;
  if(reason){const {value:ignored,...location}=entry;return {...location,locale,reason};}
 }
 return null;
}


// Only the exact next revision returned by the write confirms the draft.
export function studioScenarioSavedDraft(draft,result){
 if(!draft||!Number.isSafeInteger(draft.revision)||draft.revision<0||draft.revision>=2147483647||
   result?.error||result?.revision!==draft.revision+1)return null;
 return {...draft,revision:result.revision,dirty:false};
}
