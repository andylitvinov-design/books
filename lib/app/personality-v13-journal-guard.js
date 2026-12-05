import 'server-only'
import {AppError} from '../assessments/contracts.js'
import {buildExplorerEntries} from '../assessments/test-explorer.js'
import {getV13Slot} from './personality-assessment-v13.mjs'
import {v13LibraryHref} from './personality-v13-journey.mjs'
import {isV13Receipt,readV13Receipt,v13ReceiptMatchesRun} from './personality-v13-progress.mjs'
// Reuses the account lock, session and RLS of the existing encrypted Daybook repository.
export async function verifyV13JournalWrite(db,actor,existing,input){
 if(!isV13Receipt(existing)&&!isV13Receipt(input))return
 if(isV13Receipt(existing)||input.revision!==0)throw new AppError('V13_RECEIPT_IMMUTABLE',409)
 const data=readV13Receipt(input,{draft:true})
 if(!data)throw new AppError('V13_RECEIPT_INVALID',409)
 const slot=getV13Slot(data.slotId),pin=slot?.pins.find(p=>p.id===data.definitionId)
 if(!pin||!v13LibraryHref(slot,pin,pin.locale,buildExplorerEntries({locale:pin.locale,audience:'account'})))throw new AppError('V13_TEST_UNAVAILABLE',403)
 const row=(await db.query('select id,account_id,assessment_version_id,status from app.assessment_runs where id=$1 and account_id=$2',[data.runId,actor.id])).rows[0]
 if(!v13ReceiptMatchesRun(data,row,actor.id))throw new AppError('V13_RUN_NOT_FOUND',404)
}
