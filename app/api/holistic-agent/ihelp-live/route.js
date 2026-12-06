import {NextResponse} from 'next/server';
import {geolocation} from '@vercel/functions';
import {AppError} from '@/lib/assessments/contracts';
import {getAppConfig,requireSameOrigin} from '@/lib/app/config';
import {createRequestAuth} from '@/lib/app/session';
import {consumeRateBatch} from '@/lib/app/database';
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http';
import {waveGeminiPublicEligibility,waveGeminiPublicQuota} from '@/lib/holistic-support/wave-gemini-public.mjs';
import {geminiLiveTokenQuota} from '@/lib/coaching/gemini-live-quota.mjs';
import {mayRenderPublicGeminiAudio} from '@/lib/coaching/gemini-public-audio-regions.mjs';
import {ihelpLivePrompt} from '@/lib/holistic-support/ihelp-gemini-live-intent.mjs';
import {ihelpLiveConfig,ihelpLiveReply} from '@/lib/holistic-support/ihelp-gemini-live.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=15;

export async function POST(request){
 let auth;
 try{
  const config=getAppConfig();requireSameOrigin(request,config);
  auth=createRequestAuth(request,config);
  const actor=await auth.verified();
  const input=await readBody(request,512);
  if(!ihelpLivePrompt(input))throw new AppError('IHELP_PUBLIC_INTENT_REQUIRED',400);
  const country=process.env.VERCEL==='1'?geolocation(request).country:null;
  const live=ihelpLiveConfig({eligible:waveGeminiPublicEligibility(actor.wavePublicGeminiEligibility)});
  if(!live||!mayRenderPublicGeminiAudio(country))throw new AppError('IHELP_LIVE_UNAVAILABLE',503);
  // Reserve conservatively before opening a socket. Share the existing global
  // live and text budgets; never allocate an extra provider/paid quota.
  const quota=geminiLiveTokenQuota(actor.id);
  await consumeRateBatch(config,[...waveGeminiPublicQuota(actor.id),...quota.attempts,...quota.successful]);
  const result=await ihelpLiveReply({input,config:live,signal:request.signal});
  if(!result)throw new AppError('IHELP_LIVE_UNAVAILABLE',503);
  return auth.apply(NextResponse.json(result,{headers:PRIVATE_HEADERS}));
 }catch(error){
  const e=safeError(error),response=NextResponse.json({error:e.code,modelUsed:false},{status:e.status,headers:PRIVATE_HEADERS});
  return auth?auth.apply(response):response;
 }
}
