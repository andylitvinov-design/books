import { NextResponse } from 'next/server'
import { getAppConfig, requestOrigin, requireSameOrigin } from '@/lib/app/config'
import { transaction } from '@/lib/app/database'
import { PRIVATE_HEADERS, readBody, safeError } from '@/lib/app/http'
import { AppError } from '@/lib/assessments/contracts'
import { requireAdminActor } from '@/lib/prescriptions/admin'
import { listProtocolHeads, readProtocolStudio, writeProtocolStudio, resolveProtocolTemplate, readProtocolCoverage } from '@/lib/app/protocol-template-registry'

export const runtime='nodejs'
export const dynamic='force-dynamic'

async function handle(request) {
  try {
    const config=getAppConfig()
    const write=request.method==='POST'
    if(write)requireSameOrigin(request,config)
    else requestOrigin(request,config)
    const actor=await requireAdminActor()
    if(!actor?.id)throw new AppError('ACCESS_DENIED',403)
    const input=write?await readBody(request,256*1024):null
    const params=new URL(request.url).searchParams
    const data=await transaction(config,actor,async db=>{
      // This setting is scoped to the transaction after verified Learning Studio authorization.
      await db.query("select set_config('hh.protocol_editor','1',true)")
      if(write)return writeProtocolStudio(db,actor.id,input)
      if(params.get('coverage')==='1')return {coverage:await readProtocolCoverage(db)}
      if(params.has('version'))return {template:await resolveProtocolTemplate(db,{sessionId:params.get('sessionId'),
        releaseId:params.get('releaseId')||'',templateVersion:params.get('version'),allowIntelligence:true})}
      if(params.has('sessionId'))return readProtocolStudio(db,{
        sessionId:params.get('sessionId'),releaseId:params.get('releaseId')||'',
      })
      return {heads:await listProtocolHeads(db)}
    })
    return NextResponse.json(data,{headers:PRIVATE_HEADERS})
  } catch(error) {
    const {status,code}=safeError(error)
    return NextResponse.json({error:code},{status,headers:PRIVATE_HEADERS})
  }
}
export const GET=handle
export const POST=handle
