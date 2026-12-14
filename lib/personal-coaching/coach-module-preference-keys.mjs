// Preserve the previously published Carmen storage contract; other modules use
// a reversible namespace, not camel-case conversions which can collide.
export function coachModulePreferenceKey(id,kind='preferences'){
 if(typeof id!=='string'||!/^[a-z][a-z0-9-]{1,63}$/.test(id)||!['preferences','style'].includes(kind)||['constructor','prototype','__proto__'].includes(id))throw Error('MY_COACH_SKILLS_INVALID')
 if(id==='carmen')return kind==='style'?'myCoachCarmenStylePreferences':'myCoachCarmenPreferences'
 return 'myCoachModule:'+id+':'+kind
}
// Cross-module style choices remain separate from either persona's base record.
// Older Carmen builds can read their original legacy-target overlay unchanged.
export function coachModuleStylePreferenceKey(source,reference,sourceIsModule=false){
 coachModulePreferenceKey(source);coachModulePreferenceKey(reference)
 if(source===reference)throw Error('MY_COACH_SKILLS_INVALID')
 return sourceIsModule?'myCoachModule:'+source+':style:'+reference:coachModulePreferenceKey(reference,'style')
}
export function splitCoachModuleChoices(registry,source,choices){
 const base={},overlays=Object.fromEntries(registry.admittedIds.filter(id=>id!==source).map(id=>[id,{}]))
 for(const [field,id] of Object.entries(choices)){
  if(id===source)continue
  if(!registry.get(id))base[field]=id
  else if(Object.hasOwn(overlays,id))overlays[id][field]=id
  else throw Error('MY_COACH_SKILLS_INVALID')
 }
 return {base,overlays}
}
