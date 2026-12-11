import {AppError} from '../assessments/contracts.js'
import {PRIVATE_HEADERS,readBody,safeError} from './http.js'
import {storageEnabled} from './professional-discovery-storage-contract.mjs'
export function createWorkHistoryHandler({getConfig,origin,sameOrigin,auth,rate,repository,enabled=storageEnabled,json=(body,options)=>Response.json(body,options)}){
 return async function handle(request){
  let session
  try{
   if(!enabled())throw new AppError('WORK_HISTORY_NOT_RELEASED',503)
   if(!['GET','POST'].includes(request.method))throw new AppError('METHOD_NOT_ALLOWED',405)
   if(new URL(request.url).search)throw new AppError('INVALID_WORK_HISTORY_QUERY',400)
   const config=getConfig();origin(request,config);if(request.method!=='GET')sameOrigin(request,config)
   session=auth(request,config);const actor=await session.verified()
   if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
   await rate(config,{scope:'business-effectiveness-private',method:request.method,accountId:actor.id},request.method==='GET'?30:12,60)
   const repo=repository(config)
   const result=request.method==='GET'?await repo.read(actor):await repo.command(actor,await readBody(request,160000))
   if(result?.ownerId!==actor.id)throw new AppError('WORK_HISTORY_UNVERIFIED',503)
   return session.apply(json(result,{headers:PRIVATE_HEADERS}))
  }catch(error){
   const safe=safeError(error),response=json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
   return session?session.apply(response):response
  }
 }
}
