import 'server-only'
import {transaction} from './database.js'
import {seal,openSealed} from './crypto.js'
import {AppError} from '../assessments/contracts.js'
import {localJournalDay} from './daybook-journal-contract.mjs'
import {parseStorageCommand,storageView} from './professional-discovery-storage-contract.mjs'
const context=actor=>({accountId:actor.id,recordId:actor.id,field:'business.effectiveness'})
const columns='revision,payload_ciphertext'
async function active(db,actor,lock=false){
 const row=(await db.query("select timezone from app.accounts where id=$1 and status='active' and onboarding_state='active'"+(lock?' for update':' for share'),[actor.id])).rows[0]
 if(!row)throw new AppError('ACCOUNT_REQUIRED',401)
 return localJournalDay(new Date().toISOString(),row.timezone)
}
async function stored(db,actor,lock=false){
 return (await db.query('select '+columns+' from app_private.business_effectiveness_states where account_id=$1'+(lock?' for update':''),[actor.id])).rows[0]
}
function view(row,actor,today,config){return storageView(actor.id,row,value=>openSealed(value,context(actor),config),today)}
export function createWorkHistoryRepository(config,{transact=transaction}={}){
 return {
  async read(actor){return transact(config,actor,async db=>{const today=await active(db,actor);return view(await stored(db,actor),actor,today,config)})},
  async command(actor,input){return transact(config,actor,async db=>{
   // Owner account row serializes the initial insert and all compare-and-swap operations.
   const today=await active(db,actor,true),command=parseStorageCommand(input,today),row=await stored(db,actor,true)
   if((row?.revision||0)!==command.revision)throw new AppError('WORK_HISTORY_CONFLICT',409)
   const ciphertext=command.action==='save'?seal(command.state,context(actor),config):null
   const written=row
    ?(await db.query('update app_private.business_effectiveness_states set payload_ciphertext=$2,revision=revision+1,updated_at=now() where account_id=$1 and revision=$3 returning '+columns,[actor.id,ciphertext,command.revision])).rows[0]
    :(await db.query('insert into app_private.business_effectiveness_states(account_id,payload_ciphertext,revision) values($1,$2,1) on conflict do nothing returning '+columns,[actor.id,ciphertext])).rows[0]
   if(!written||written.revision!==command.revision+1)throw new AppError('WORK_HISTORY_CONFLICT',409)
   return view(written,actor,today,config)
  })}
 }
}
