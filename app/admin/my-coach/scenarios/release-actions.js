'use server'
import {requireAdminActor} from '@/lib/prescriptions/admin'
import {getAppConfig} from '@/lib/app/config'
import {transaction} from '@/lib/app/database'
import {reviewStudioScenarioInTransaction,publishStudioScenarioInTransaction,changeStudioScenarioPointerInTransaction,readStudioScenarioAdminHistoryInTransaction,listActiveStudioScenarioCatalogInTransaction,readRegisteredStudioScenarioRuntimeInTransaction} from '@/lib/app/studio-dynamic-scenario-release-core.mjs'

const keys=(x,want)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===want.length&&want.every(k=>Object.hasOwn(x,k))
async function access(operation,fn){
 const actor=await requireAdminActor()
 if(!actor)return {error:'Требуется вход администратора.'}
 if(process.env.HH_STUDIO_DYNAMIC_SCENARIO_ENABLED!=='true')return {error:'Динамический реестр пока не включён.'}
 try{
  return await transaction(getAppConfig(),actor,async db=>{
   await db.query("select set_config('hh.my_coach_studio_access','verified_admin',true)")
   // The existing protocol editor permission is used only by the verified
   // administrator's explicit, reviewed registration, not by public visitors.
   if(operation==='register')await db.query("select set_config('hh.protocol_editor','1',true)")
   return fn(db,actor)
  })
 }catch(error){
  return {error:error?.code==='STUDIO_SCENARIO_SLUG_LOCKED'?'Идентификатор зарегистрированного сценария нельзя менять. Верните прежний slug или создайте отдельный сценарий.':error?.code==='STUDIO_SCENARIO_RELEASE_CONFLICT'?'Версия или содержимое изменились. Обновите состояние.':'Операция не подтверждена. Проверьте состояние перед повтором.'}
 }
}
export async function studioScenarioHistory(input){
 return access('read',(db,actor)=>keys(input,['sourceId','revision'])?readStudioScenarioAdminHistoryInTransaction(db,actor,input):{error:'Неверный запрос.'})
}
export async function reviewStudioDynamicScenario(input){
 return access('review',(db,actor)=>keys(input,['sourceId','revision','reviewId'])?reviewStudioScenarioInTransaction(db,actor,input):{error:'Неверный запрос.'})
}
export async function registerStudioDynamicScenario(input){
 return access('register',(db,actor)=>keys(input,['sourceId','revision','reviewId','releaseId','expectedActiveReleaseId','expectedActiveRevision'])?publishStudioScenarioInTransaction(db,actor,input):{error:'Неверный запрос.'})
}
export async function changeStudioDynamicScenario(input){
 return access('change',(db,actor)=>keys(input,['slug','action','operationId','expectedActiveReleaseId','expectedActiveRevision','targetReleaseId'])?changeStudioScenarioPointerInTransaction(db,actor,input):{error:'Неверный запрос.'})
}

export async function listRegisteredStudioScenarios(){
 return access('read',async(db,actor)=>({entries:await listActiveStudioScenarioCatalogInTransaction(db,actor)}))
}

export async function previewRegisteredStudioScenario(input){
 return access('read',(db,actor)=>keys(input,['slug','releaseId','activeRevision','sessionId','templateVersion','locale'])?readRegisteredStudioScenarioRuntimeInTransaction(db,actor,input):{error:'Неверный запрос.'})
}

const rehearsalKeys=['slug','releaseId','revision','activeRevision','sessionId','templateVersion','personaId','locale']
export async function rehearseRegisteredScenario(input,receipt=null){
 return access('read',async(db,actor)=>{
  const {verifiedCoachingQuotaOwner}=await import('@/lib/app/practitioner-access.js')
  if(!verifiedCoachingQuotaOwner(actor)||!keys(input,rehearsalKeys)||
     (receipt!==null&&(!keys(receipt,['runId','proof','admitted'])||receipt.admitted!==false)))
   return {error:'Проверка доступна только владельцу для выбранной версии.'}
  const {prepareStudioRehearsal,runStudioRehearsal}=await import('@/lib/app/studio-director-rehearsal.mjs')
  const key=getAppConfig().encryptionKey
  return receipt===null?prepareStudioRehearsal(db,actor,input,key):runStudioRehearsal(db,actor,input,key,receipt)
 })
}
