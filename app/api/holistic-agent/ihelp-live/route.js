import {NextResponse} from 'next/server';
import {geolocation} from '@vercel/functions';
import {AppError} from '@/lib/assessments/contracts';
import {getAppConfig,requireSameOrigin} from '@/lib/app/config';
import {createRequestAuth} from '@/lib/app/session';
import {createAppRepository} from '@/lib/app/repository';
import {consumeRateBatch} from '@/lib/app/database';
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http';
import {waveGeminiPublicEligibility,waveGeminiPublicQuota} from '@/lib/holistic-support/wave-gemini-public.mjs';
import {geminiLiveTokenQuota} from '@/lib/coaching/gemini-live-quota.mjs';
import {ihelpLivePrompt} from '@/lib/ihelp/live-public-intent.mjs';
import {ihelpLiveConfig,requestIHelpLiveReply} from '@/lib/ihelp/live-public-reply.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const revalidate=0;
export const maxDuration=25;
export async function POST(request){
 let auth;
 try{
  const config=getAppConfig();requireSameOrigin(request,config);
  auth=createRequestAuth(request,config);
  const actor=await auth.verified();
  const input=await readBody(request,512);
  if(!ihelpLivePrompt(input))throw new AppError('IHELP_LIVE_INPUT_INVALID',400);
  const eligible=waveGeminiPublicEligibility(actor.wavePublicGeminiEligibility);
  const country=process.env.VERCEL==='1'?geolocation(request).country:null;
  if(!eligible)throw new AppError('IHELP_LIVE_ACCESS_REQUIRED',403);
  if(!ihelpLiveConfig({eligible,country}))throw new AppError('IHELP_LIVE_UNAVAILABLE',503);
  await createAppRepository(config).ensureAccount(actor);
  // Reserve existing shared ceilings before opening the provider. No paid fallback.
  await consumeRateBatch(config,waveGeminiPublicQuota(actor.id));
  const quota=geminiLiveTokenQuota(actor.id);
  await consumeRateBatch(config,[quota.attempts[2],quota.successful[2],
   {bucket:{op:'ihelp-live-public-actor-day-v1',actor:actor.id},limit:8,seconds:86400}]);
  let result;
  try{result=await requestIHelpLiveReply({input,eligible,country,signal:AbortSignal.any([request.signal,AbortSignal.timeout(18000)])});}
  catch{throw new AppError('IHELP_LIVE_UNAVAILABLE',503);}
  return auth.apply(NextResponse.json(result,{headers:PRIVATE_HEADERS}));
 }catch(error){
  const e=safeError(error),response=NextResponse.json({error:e.code,modelUsed:false},{status:e.status,headers:PRIVATE_HEADERS});
  return auth?auth.apply(response):response;
 }
}
