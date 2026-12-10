// Reserve both private intake scopes against generic journal edits and memory
// inclusion. Specific readers always validate their own immutable schema.
export const DREAMS_LIVE_SCHEMA='hh-dreams-balance-private-live-v1'
export const DREAMS_LIVE_TAG='dreams-private-live-v1'
export function isDreamsLiveJournalSource(row){
 if(Array.isArray(row?.tags)&&row.tags.includes(DREAMS_LIVE_TAG))return true
 if(typeof row?.text!=='string'||row.text.length>20000)return false
 try{return JSON.parse(row.text)?.schema===DREAMS_LIVE_SCHEMA}catch{return false}
}
// Detect private Express Analysis records even if their payload or tags are malformed.
export function isAnalysisJournalSource(row){
 if(isDreamsLiveJournalSource(row))return true
 if(Array.isArray(row?.tags)&&row.tags.some(tag=>tag==='express-analysis'||tag==='express-analysis-v1'))return true
 if(typeof row?.text!=='string'||row.text.length>20000)return false
 try{return JSON.parse(row.text)?.schema==='hh-express-analysis-protocol-v1'}catch{return false}
}
export const validAnalysisAttemptId=id=>typeof id==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/iu.test(id)
