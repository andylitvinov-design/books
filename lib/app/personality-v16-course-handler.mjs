import {AppError} from '../assessments/contracts.js'
import {PRIVATE_HEADERS,readBody,safeError} from './http.js'
export function createV16CourseHandler({getConfig,origin,sameOrigin,auth,rate,repository,json=(body,options)=>Response.json(body,options)}){
 return async request=>{
  let session
  try{
   if(!['GET','POST'].includes(request.method))throw new AppError('METHOD_NOT_ALLOWED',405)
   if(new URL(request.url).search)throw new AppError('INVALID_QUERY',400)
   const config=getConfig()
   origin(request,config)
   if(request.method==='POST')sameOrigin(request,config)
   session=auth(request,config)
   const actor=await session.verified()
   if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
   await rate(config,{scope:'self-discovery-v16',method:request.method,accountId:actor.id},request.method==='GET'?60:30,60)
   const repo=repository(config)
   const body=request.method==='GET'?await repo.read(actor):await repo.command(actor,await readBody(request,16000))
   return session.apply(json(body,{headers:PRIVATE_HEADERS}))
  }catch(error){
   const safe=safeError(error),response=json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
   return session?session.apply(response):response
  }
 }
}
