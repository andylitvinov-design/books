// Exact, additive export only. No production credentials or writes.
export function scopedInterpretationDefinitions({definitions,db,scope,version,approvedDigests}){
 if(!scope||scope.schema!=='hh-interpretation-exact-scope.v1'||scope.targetInterpretationVersion!==version||!Array.isArray(scope.entries)||!scope.entries.length||!Array.isArray(db))throw Error('INVALID_INTERPRETATION_SCOPE')
 const ids=new Set(), selected=[]
 for(const entry of scope.entries){
  if(!entry||typeof entry.id!=='string'||ids.has(entry.id)||!/^sha256:[0-9a-f]{64}$/.test(entry.contentHash))throw Error('DUPLICATE_OR_INVALID_SCOPE_ID')
  ids.add(entry.id)
  const matches=definitions.filter(d=>d.id===entry.id&&d.contentHash===entry.contentHash&&d.key===entry.definitionKey&&d.instrumentLocale===entry.instrumentLocale)
  if(matches.length!==1)throw Error('SCOPE_DEFINITION_MISMATCH '+entry.id)
  const rows=db.filter(r=>r.definition?.id===entry.id)
  if(rows.length!==1||rows[0].status!=='published'||rows[0].definition?.contentHash!==entry.contentHash||!Array.isArray(rows[0].missing_report_locales)||rows[0].missing_report_locales.length!==2||!['en','ru'].every(l=>rows[0].missing_report_locales.includes(l)))throw Error('SCOPE_DB_MISSING_OR_COLLISION '+entry.id)
  for(const locale of ['en','ru'])if(Object.hasOwn(approvedDigests,JSON.stringify([entry.id,entry.contentHash,version,locale])))throw Error('SCOPE_APPROVAL_COLLISION '+entry.id+'/'+locale)
  selected.push(matches[0])
 }
 if(db.length!==selected.length)throw Error('SCOPE_DB_COVERAGE_MISMATCH')
 return selected
}
