import {NextResponse} from 'next/server'
import {getAppConfig,requireSameOrigin,requestOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {consumeRate} from '@/lib/app/database'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {readCoachFormatCourseMemory} from '@/lib/app/coach-format-course-memory'
import {projectSpeechDictionary} from '@/lib/personal-coaching/speech-dictionary.mjs'
import {readMyCoachGreetingIdentity,readMyCoachPreviousContext,saveMyCoachGreetingName,listMyCoachProtocols,saveMyCoachProtocol,deleteMyCoachProtocol,readMyCoachProtocolPage,readMyCoachChatPersonalization,writeMyCoachChatPersonalization,readDreamsIntroCompletion} from '@/lib/app/personal-coaching'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'

// This endpoint never sends a transcript to an LLM, analytics or a PDF vendor.
// GET returns records exclusively to the signed-in verified owner.
export async function GET(request){
  let auth
  try{
    const config=getAppConfig()
    // GET requests commonly carry no Origin header; validate the serving host.
    requestOrigin(request,config)
    auth=createRequestAuth(request,config)
    const actor=await auth.verified()
    const provided=request.headers.get('x-hh-account-id')
    if(provided&&provided!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
    const params=new URL(request.url).searchParams
    if(params.get('view')==='dreams-intro'){
      if(provided!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
      if([...params.keys()].length!==1||params.getAll('view').length!==1)throw new AppError('MY_COACH_PROTOCOL_CURSOR_INVALID',400)
      await consumeRate(config,{op:'my-coach-dreams-intro-completion',actor:actor.id},30,3600)
      return auth.apply(NextResponse.json(await readDreamsIntroCompletion(config,actor),{headers:PRIVATE_HEADERS}))
    }
    if(params.get('view')==='page'){
      if(provided!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
      if([...params.keys()].length!==2||params.getAll('view').length!==1||params.getAll('id').length!==1)
        throw new AppError('MY_COACH_PROTOCOL_CURSOR_INVALID',400)
      await consumeRate(config,{op:'my-coach-protocol-page',actor:actor.id},60,60)
      return auth.apply(NextResponse.json(await readMyCoachProtocolPage(config,actor,params.get('id')),{headers:PRIVATE_HEADERS}))
    }
    if(params.get('view')==='course-memory'){
      if(provided!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
      if([...params.keys()].length!==2||params.getAll('view').length!==1||params.getAll('id').length!==1)
        throw new AppError('MY_COACH_PROTOCOL_CURSOR_INVALID',400)
      await consumeRate(config,{op:'my-coach-course-memory',actor:actor.id},30,3600)
      return auth.apply(NextResponse.json(await readCoachFormatCourseMemory(config,actor,params.get('id')),{headers:PRIVATE_HEADERS}))
    }
    if(params.get('view')==='previous-context'){
      if(provided!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
      if([...params.keys()].some(key=>!['view','exclude'].includes(key))||params.getAll('view').length!==1||params.getAll('exclude').length>1)
        throw new AppError('MY_COACH_PROTOCOL_CURSOR_INVALID',400)
      await consumeRate(config,{op:'my-coach-private-recall',actor:actor.id},30,3600)
      return auth.apply(NextResponse.json(await readMyCoachPreviousContext(config,actor,params.get('exclude')),{headers:PRIVATE_HEADERS}))
    }
    if(params.get('view')==='chat-personalization'){
      if(provided!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
      if([...params.keys()].length!==1||params.getAll('view').length!==1)throw new AppError('MY_COACH_PROTOCOL_CURSOR_INVALID',400)
      await consumeRate(config,{op:'my-coach-chat-personalization-read',actor:actor.id},60,3600)
      return auth.apply(NextResponse.json(await readMyCoachChatPersonalization(config,actor),{headers:PRIVATE_HEADERS}))
    }
    if(params.get('view')==='greeting-identity'){
      if(provided!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
      const includeContext=params.get('includeContext')==='true'
      if([...params.keys()].length!==(includeContext?2:1))throw new AppError('MY_COACH_PROTOCOL_CURSOR_INVALID',400)
      await consumeRate(config,{op:'my-coach-greeting-identity',actor:actor.id},60,3600)
      return auth.apply(NextResponse.json(await readMyCoachGreetingIdentity(config,actor,{includeContext}),{headers:PRIVATE_HEADERS}))
    }
    for(const key of params.keys())
      if(!['before','beforeId'].includes(key))throw new AppError('MY_COACH_PROTOCOL_CURSOR_INVALID',400)
    const result=await listMyCoachProtocols(config,actor,{
      before:params.get('before'),beforeId:params.get('beforeId'),
    })
    return auth.apply(NextResponse.json(result,{headers:PRIVATE_HEADERS}))
  }catch(error){
    const safe=safeError(error)
    const result=NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
    return auth?auth.apply(result):result
  }
}

export async function POST(request){
  let auth
  try{
    const config=getAppConfig()
    requireSameOrigin(request,config)
    auth=createRequestAuth(request,config)
    const actor=await auth.verified()
    const provided=request.headers.get('x-hh-account-id')
    if(provided&&provided!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
    const input=await readBody(request,1800000)
    if(!input||typeof input!=='object'||Array.isArray(input))
      throw new AppError('MY_COACH_PROTOCOL_INVALID',400)
    if(input.action==='speech-dictionary'){
      if(provided!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
      if(input.consent!==true||!['ru','en','es'].includes(input.locale)||Object.keys(input).some(key=>!['action','consent','locale'].includes(key)))throw new AppError('MY_COACH_PROTOCOL_INVALID',400)
      await consumeRate(config,{op:'my-coach-speech-dictionary',actor:actor.id},6,3600)
      const page=await listMyCoachProtocols(config,actor,{})
      return auth.apply(NextResponse.json({locale:input.locale,terms:projectSpeechDictionary(page.protocols,input.locale)},{headers:PRIVATE_HEADERS}))
    }
    if(input.action==='set-chat-personalization'){
      if(provided!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
      await consumeRate(config,{op:'my-coach-chat-personalization-write',actor:actor.id},30,3600)
      return auth.apply(NextResponse.json(await writeMyCoachChatPersonalization(config,actor,input),{headers:PRIVATE_HEADERS}))
    }
    await consumeRate(config,{op:'my-coach-protocol',actor:actor.id},15,3600)
    let result
    if(input.action==='set-preferred-name'){
      if(provided!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
      result=await saveMyCoachGreetingName(config,actor,input)
    }else if(input.action==='save'){
      if(Object.keys(input).some(key=>!['action','consent','protocol','draftRevision','expectedMemorySettingsRevision'].includes(key)))
        throw new AppError('MY_COACH_PROTOCOL_INVALID',400)
      if(Object.hasOwn(input,'expectedMemorySettingsRevision')&&provided!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
      result=await saveMyCoachProtocol(config,actor,input)
    }else if(input.action==='delete'){
      if(Object.keys(input).some(key=>!['action','id','confirmed'].includes(key)))
        throw new AppError('MY_COACH_PROTOCOL_INVALID',400)
      result=await deleteMyCoachProtocol(config,actor,input)
    }else throw new AppError('MY_COACH_PROTOCOL_INVALID',400)
    return auth.apply(NextResponse.json(result,{headers:PRIVATE_HEADERS}))
  }catch(error){
    const safe=safeError(error)
    const result=NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
    return auth?auth.apply(result):result
  }
}
