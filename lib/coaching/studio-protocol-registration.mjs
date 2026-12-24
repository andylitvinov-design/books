// Local Studio checklist only; a registered head does not prove live audio.
export function summarizeStandardProtocolRegistration(rows, heads){
 const requested=new Set(rows.map(row=>row.id));
 if(!Array.isArray(heads))return {available:false,registered:[],missing:[],ambiguous:[]};
 const seen=new Map();
 for(const head of heads){
  if(!requested.has(head?.session_id)||head.release_id!=='')continue;
  const versions=seen.get(head.session_id)??[];
  versions.push(head.version);
  seen.set(head.session_id,versions);
 }
 const result={available:true,registered:[],missing:[],ambiguous:[]};
 for(const row of rows){
  const versions=seen.get(row.id)??[];
  if(versions.length===0)result.missing.push(row);
  else if(versions.length!==1||typeof versions[0]!=='string'||!versions[0].trim())result.ambiguous.push(row);
  else result.registered.push({id:row.id,version:versions[0]});
 }
 return result;
}

/** Checks version names only. The release writer must still validate the exact payload and voice admission. */
export function compareStandardProtocolVersions(rows, registered, expectedVersionFor){
 const found=new Map(registered.map(entry=>[entry.id,entry.version]));
 const result={matching:[],different:[],unknown:[]};
 for(const row of rows){
  const version=found.get(row.id);
  if(!version)continue;
  const expected=expectedVersionFor(row.id);
  if(typeof expected!=='string'||!expected.trim())result.unknown.push(row);
  else if(version===expected)result.matching.push(row);
  else result.different.push({row,version,expected});
 }
 return result;
}
