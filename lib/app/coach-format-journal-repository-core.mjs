// Internal trusted runtime adapter; not an HTTP handler or an enrollment API.
import {AppError,canonicalJSON,requireUUID} from '../assessments/contracts.js'
import {seal,openSealed} from './crypto.js'
import {journalWrite} from './daybook-journal-contract.mjs'
import {resolveCoachFormatDraftTemplate} from '../coaching/coach-format-draft-gate.mjs'
import {createCoachFormatCheckpoint,readCoachFormatCheckpoint,coachFormatCheckpointView,persistCoachFormatCheckpointStep,coachFormatDurableAck,coachFormatCheckpointDirectorCommand,coachFormatResumePlan} from '../coaching/coach-format-runtime-checkpoint.mjs'
import {COACH_FORMAT_JOURNAL_TAG,coachFormatJournalText,readCoachFormatJournalView} from '../coaching/coach-format-journal-contract.mjs'
const fail=()=>{throw new AppError('COACH_FORMAT_JOURNAL_CONFLICT',409)}
const same=(a,b)=>canonicalJSON(a)===canonicalJSON(b)
const context=(actor,id)=>({accountId:actor.id,recordId:id,field:'daybook.entry'})
const columns='id,payload_ciphertext,revision,created_at,updated_at'
async function rowFor(db,actor,id){
 return (await db.query('select '+columns+' from app_private.daybook_entries where account_id=$1 and id=$2',[actor.id,id])).rows[0]||null
}
function payloadFor(cp,b,meta){
 const view=coachFormatCheckpointView(cp,b)
 const {id,operationId,revision,...note}=journalWrite({id:b.protocolId,operationId:b.protocolId,revision:cp.revision+1,text:coachFormatJournalText(view),tags:[COACH_FORMAT_JOURNAL_TAG],kind:'note',locale:b.locale,timezone:meta.timezone,localDay:meta.localDay,goalId:null})
 return {...note,coachFormatCheckpoint:cp,coachFormatView:view}
}
function readRow(row,actor,config,b){
 if(!row||row.id!==b.protocolId)fail()
 const payload=openSealed(row.payload_ciphertext,context(actor,row.id),config)
 const {coachFormatCheckpoint:cp,coachFormatView:view,...note}=payload||{}
 const checkpoint=readCoachFormatCheckpoint(cp,b)
 if(row.revision!==checkpoint.revision+1||!readCoachFormatJournalView({...note,id:row.id,revision:row.revision},view)||
    !same(payload,payloadFor(checkpoint,b,note)))fail()
 return {checkpoint,meta:{timezone:note.timezone,localDay:note.localDay},view}
}
// Mandatory independent server authorization; actual pin and exact published
// template are also checked. A draft catalogue, raw browser scope or payment
// label alone can never authorize a new record or a provider.
export function createCoachFormatJournalRepositoryCore(config,{authorizeRun,transaction,resolveTemplate}={}){
 if(typeof authorizeRun!=='function'||typeof transaction!=='function'||typeof resolveTemplate!=='function')fail()
 async function scoped(actor,b,action,fn){
  if(!actor||actor.id!==b?.accountId)fail()
  requireUUID(actor.id);requireUUID(b.courseRunId);requireUUID(b.protocolId)
  const authored=resolveCoachFormatDraftTemplate(b)
  if(!authored)fail()
  return transaction(config,actor,async db=>{
   if(!(await db.query("select id from app.accounts where id=$1 and status='active' and onboarding_state='active' for update",[actor.id])).rows[0])throw new AppError('ACCOUNT_REQUIRED',401)
   if(await authorizeRun(db,actor,b,action)!==true)throw new AppError('COACH_FORMAT_RUN_NOT_ADMITTED',403)
   const pin=(await db.query('select course_run_id,session_id,release_id,template_version from app_private.protocol_template_run_bindings where account_id=$1 and protocol_id=$2',[actor.id,b.protocolId])).rows[0]
   if(!pin||pin.course_run_id!==b.courseRunId||pin.session_id!==b.sessionId||pin.release_id!==b.variant||pin.template_version!==b.templateVersion)fail()
   const row=await rowFor(db,actor,b.protocolId)
   // New attempts require the currently published head. Existing attempts keep their exact pin.
   const published=await resolveTemplate(db,{sessionId:b.sessionId,releaseId:b.variant,...(row?{templateVersion:b.templateVersion}:{})})
   if(!same(authored,published))fail()
   return fn(db,row)
  })
 }
 function store(db,actor,b){
  return {
   async read(){return readRow(await rowFor(db,actor,b.protocolId),actor,config,b).checkpoint},
   async compareAndSwap(_binding,revision,next){
    const current=readRow(await rowFor(db,actor,b.protocolId),actor,config,b)
    if(current.checkpoint.revision!==revision||next.revision!==revision+1)fail()
    const cipher=seal(payloadFor(next,b,current.meta),context(actor,b.protocolId),config)
    const row=(await db.query('update app_private.daybook_entries set payload_ciphertext=$3,revision=revision+1,updated_at=now() where account_id=$1 and id=$2 and revision=$4 returning '+columns,[actor.id,b.protocolId,cipher,revision+1])).rows[0]
    if(!row||!same(readRow(row,actor,config,b).checkpoint,next))fail()
    return {saved:true,protocolId:b.protocolId,revision:next.revision}
   }
  }
 }
 return {
  async initialize(actor,b,meta){
   return scoped(actor,b,'initialize',async(db,row)=>{
    if(row)return readRow(row,actor,config,b).view
    if((await db.query("select 1 from app_private.daybook_entry_receipts where account_id=$1 and entry_id=$2 and operation='delete' limit 1",[actor.id,b.protocolId])).rows.length)throw new AppError('JOURNAL_ENTRY_DELETED',410)
    const cp=createCoachFormatCheckpoint(b),cipher=seal(payloadFor(cp,b,meta),context(actor,b.protocolId),config)
    const inserted=(await db.query('insert into app_private.daybook_entries(id,account_id,payload_ciphertext,revision) values($1,$2,$3,1) on conflict do nothing returning '+columns,[b.protocolId,actor.id,cipher])).rows[0]
    if(!inserted)fail()
    return readRow(await rowFor(db,actor,b.protocolId),actor,config,b).view
   })
  },
  async read(actor,b){return scoped(actor,b,'read',(_db,row)=>readRow(row,actor,config,b).view)},
  // Trusted admitted transport only. Reconstruct from the durable revision.
  async readRuntime(actor,b){return scoped(actor,b,'read',(_db,row)=>{
   const {checkpoint,view}=readRow(row,actor,config,b)
   return {view,resume:coachFormatResumePlan(checkpoint,b),director:coachFormatCheckpointDirectorCommand(checkpoint,b)}
  })},
  async step(actor,b,{expectedRevision,event}){
   if(event?.type==='save_ack')fail() // ACKs are exclusively server-derived below.
   return scoped(actor,b,'step',async(db,row)=>{
    readRow(row,actor,config,b)
    return persistCoachFormatCheckpointStep({binding:b,expectedRevision,event,store:store(db,actor,b)})
   })
  },
  async acknowledge(actor,b,{expectedRevision,eventId}){
   return scoped(actor,b,'acknowledge',async(db,row)=>{
    const {checkpoint}=readRow(row,actor,config,b),last=checkpoint.events.at(-1)
    const event=last?.type==='save_ack'&&last.id===eventId&&last.expectedRevision===expectedRevision?last:
      (expectedRevision===checkpoint.revision?coachFormatDurableAck(checkpoint,b,{id:eventId,durableRevision:row.revision}):fail())
    return persistCoachFormatCheckpointStep({binding:b,expectedRevision,event,store:store(db,actor,b)})
   })
  }
 }
}
