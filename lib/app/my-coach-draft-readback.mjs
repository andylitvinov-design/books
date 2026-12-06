import {AppError,canonicalJSON} from '../assessments/contracts.js'

// Readback is over the complete encrypted JSON envelope, not just its reviewed
// fields. Compare the same JSON representation that seal() actually persists.
// Object key order is immaterial; array order, values and every field are not.
export function verifyCoachDraftReadback(row,{id,revision,expected},decode){
 const conflict=()=>new AppError('MY_COACH_DRAFT_CONFLICT',409)
 if(!row||row.state!=='active'||row.revision!==revision||
    String(row.protocol_id).toLowerCase()!==id.toLowerCase())throw conflict()
 const actual=decode(row)
 if(!actual||actual.protocol?.id?.toLowerCase()!==id.toLowerCase()||
    actual.protocol.provenance!=='client_autosaved_unreviewed_draft')throw conflict()
 if(canonicalJSON(actual)!==canonicalJSON(JSON.parse(JSON.stringify(expected))))throw conflict()
 return actual
}
