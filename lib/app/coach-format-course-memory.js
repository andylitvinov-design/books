import 'server-only'
import {createHash} from 'node:crypto'
import {protocolCorrectionKey,protocolCorrectionIdFromDigest} from './protocol-correction-link.mjs'
import {transaction} from './database.js'
import {openSealed} from './crypto.js'
import {AppError,canonicalJSON,requireUUID} from '../assessments/contracts.js'
import {coachFormatDraftTemplates} from '../coaching/coach-format-draft-templates.mjs'
import {resolveCoachFormatDraftTemplate} from '../coaching/coach-format-draft-gate.mjs'
import {readCoachFormatCheckpoint,coachFormatCheckpointView} from '../coaching/coach-format-runtime-checkpoint.mjs'
import {readCoachFormatJournalView} from '../coaching/coach-format-journal-contract.mjs'
import {projectCoachFormatCourseMemory} from '../coaching/coach-format-course-memory.mjs'
const fail=()=>{throw new AppError('COACH_FORMAT_MEMORY_UNAVAILABLE',409)}
const MAX_BYTES=8*1024*1024,MAX_ROWS=64
// Compatibility with the existing ProtocolClientCorrection deterministic
// journal note locator. This is not a second correction store or a grant.
export function courseMemoryCorrectionId(id){
 return protocolCorrectionIdFromDigest(createHash('sha256').update(protocolCorrectionKey(requireUUID(id)),'utf8').digest())
}
export function readCourseMemorySource(row,actor,config){
 if(!row?.payload_ciphertext||row.protocol_id!==row.id||!Number.isSafeInteger(row.revision))return null
 const payload=openSealed(row.payload_ciphertext,{accountId:actor.id,recordId:row.id,field:'daybook.entry'},config)
 const {coachFormatCheckpoint:cp,coachFormatView:view,...note}=payload||{}
 const b=cp?.binding
 if(b?.accountId!==actor.id||b.protocolId!==row.protocol_id||b.courseRunId!==row.course_run_id||
  b.sessionId!==row.session_id||b.variant!==row.release_id||b.templateVersion!==row.template_version||!resolveCoachFormatDraftTemplate(b))return null
 const exact=readCoachFormatJournalView({...note,id:row.id,revision:row.revision},view)
 if(!exact)return null
 const checkpoint=readCoachFormatCheckpoint(cp,b)
 if(row.revision!==checkpoint.revision+1||canonicalJSON(coachFormatCheckpointView(checkpoint,b))!==canonicalJSON(exact))return null
 return exact
}
// Called only from the signed-in owner API. The anchor is an existing bound
// protocol, never an arbitrary run id or client-provided entitlement.
// No external recipient, provider, archive write or memory grant is involved.
export async function readCoachFormatCourseMemory(config,actor,protocolId,{withTransaction=transaction}={}){
 requireUUID(actor.id);const id=requireUUID(protocolId).toLowerCase()
 return withTransaction(config,actor,async db=>{
  if(!(await db.query("select id from app.accounts where id=$1 and status='active' and onboarding_state='active' for share",[actor.id])).rows[0])throw new AppError('ACCOUNT_REQUIRED',401)
  const fields='b.protocol_id,b.course_run_id,b.session_id,b.release_id,b.template_version,e.id,e.revision,e.created_at,'
  const source=' from app_private.protocol_template_run_bindings b left join app_private.daybook_entries e on e.account_id=b.account_id and e.id=b.protocol_id '
  const anchorRow=(await db.query('select '+fields+'case when octet_length(e.payload_ciphertext)<=$3 then e.payload_ciphertext end as payload_ciphertext'+source+'where b.account_id=$1 and b.protocol_id=$2',[actor.id,id,MAX_BYTES])).rows[0]
  if(!anchorRow||anchorRow.protocol_id!==id)throw new AppError('MY_COACH_PROTOCOL_NOT_FOUND',404)
  let anchor
  try{anchor=readCourseMemorySource(anchorRow,actor,config)}catch{fail()}
  if(!anchor)fail()
  const templates=coachFormatDraftTemplates().filter(t=>t.programId===anchor.programId&&t.variant===anchor.variant)
  if(!templates.length)fail()
  // Bound total decrypted bytes before returning ciphertext to Node. A
  // partial run is not a complete memory view, even if the newest row fits.
  const {rows}=await db.query('with picked as (select '+fields+'e.payload_ciphertext'+source+
   'where b.account_id=$1 and b.course_run_id=$2 and b.release_id=$3 and b.session_id=any($4::text[]) order by b.protocol_id limit $5), sized as (select *,sum(coalesce(octet_length(payload_ciphertext),0)) over() as total_bytes from picked) select protocol_id,course_run_id,session_id,release_id,template_version,id,revision,created_at,total_bytes,case when total_bytes<=$6 then payload_ciphertext end as payload_ciphertext from sized',
   [actor.id,anchor.courseRunId,anchor.variant,templates.map(t=>t.sessionId),MAX_ROWS+1,MAX_BYTES])
  if(rows.length>MAX_ROWS||rows.some(r=>!Number.isSafeInteger(Number(r.total_bytes))||Number(r.total_bytes)<0||Number(r.total_bytes)>MAX_BYTES||r.course_run_id!==anchor.courseRunId||r.release_id!==anchor.variant))fail()
  const ids=rows.map(r=>r.protocol_id),correctionIds=ids.map(courseMemoryCorrectionId)
  // A deleted correction also prevents silent revival of the original as
  // current context. Never read or disclose the correction's text here.
  const {rows:changed}=await db.query("select id from app_private.daybook_entries where account_id=$1 and id=any($2::uuid[]) union select entry_id as id from app_private.daybook_entry_receipts where account_id=$1 and entry_id=any($2::uuid[]) and operation='delete'",[actor.id,correctionIds])
  const blocked=new Set(changed.map(r=>r.id))
  const records=rows.map((r,i)=>{
   let view=null
   try{view=readCourseMemorySource(r,actor,config)}catch{/* unavailable chapter */}
   return {protocolId:r.protocol_id,sessionId:r.session_id,createdAt:r.created_at,view,correction:blocked.has(correctionIds[i])}
  })
  const result=projectCoachFormatCourseMemory({anchor,templates,records})
  if(!result)fail()
  return result
 })
}
