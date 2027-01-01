import {NextResponse} from 'next/server'
import {getAppConfig} from '@/lib/app/config'
import {consumeRate} from '@/lib/app/database'
import {PRIVATE_HEADERS} from '@/lib/app/http'
import {coachWanCallback} from '@/lib/app/coach-video-commerce-store'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const maxDuration=90
// Callback is a wake-up signal only. Never trust its payload, output URL or claimed status.
export async function POST(request){
 const reply=status=>NextResponse.json({ok:status===200},{status,headers:PRIVATE_HEADERS})
 try{
  const p=new URL(request.url).searchParams,id=p.get('id')
  if(p.size!==1||!/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id||''))return reply(400)
  const config=getAppConfig()
  await consumeRate(config,{op:'coach-wan-callback-global'},120,3600)
  await consumeRate(config,{op:'coach-wan-callback',id},12,3600)
  return reply(await coachWanCallback(config,id)?200:503)
 }catch{return reply(503)}
}
