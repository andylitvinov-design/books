import {AppError,onlyKeys,revision} from '../assessments/contracts.js'
import {blankState,validateState} from './professional-discovery.mjs'

export function storageEnabled(env=process.env){return env.HH_BUSINESS_EFFECTIVENESS_STORAGE_APPROVED==='true'}
export function parseStorageCommand(input,today){
 onlyKeys(input,['action','expectedRevision','state'])
 const rev=revision(input.expectedRevision)
 if(rev>=2147483647)throw new AppError('WORK_HISTORY_REVISION_LIMIT',409)
 if(input.action==='save'){
  if(Object.keys(input).length!==3||!validateState(input.state,today))throw new AppError('INVALID_WORK_HISTORY')
  return {action:'save',revision:rev,state:input.state}
 }
 if(input.action==='delete'&&Object.keys(input).length===2)return {action:'delete',revision:rev,state:null}
 throw new AppError('INVALID_WORK_HISTORY')
}
export function storageView(ownerId,row,open,today){
 const state=row?.payload_ciphertext===null||!row?blankState():open(row.payload_ciphertext)
 const revision=row?row.revision:0
 if(!Number.isSafeInteger(revision)||revision<0||row&&revision===0||!validateState(state,today))throw new AppError('WORK_HISTORY_UNVERIFIED',503)
 return {ownerId,revision,state}
}
