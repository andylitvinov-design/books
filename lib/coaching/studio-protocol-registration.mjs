import {canonicalJSON} from '../assessments/contracts.js'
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

// Compare only source-owned standard templates, never client protocols.
// Return identifiers and status; no stored payload enters the client editor.
export function compareStandardProtocolContents(rows,heads,expectedFor){
 const result={matching:[],different:[],unknown:[]}
 if(!Array.isArray(heads))return result
 for(const row of rows){
  const matches=heads.filter(head=>head?.session_id===row.id&&head.release_id==='')
  if(matches.length!==1){result.unknown.push(row);continue}
  const head=matches[0]
  let expected
  try{expected=expectedFor(row)}catch{result.unknown.push(row);continue}
  if(!expected||expected.sessionId!==row.id||!expected.templateVersion||
     !head.payload||typeof head.payload!=='object'||Array.isArray(head.payload)){result.unknown.push(row);continue}
  if(head.version!==expected.templateVersion||canonicalJSON(head.payload)!==canonicalJSON(expected))result.different.push(row)
  else result.matching.push(row.id)
 }
 return result
}
