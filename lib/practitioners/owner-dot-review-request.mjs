import {DOT_ORIGIN,dotIsCanonicalUrl} from './owner-dot-oauth-navigation.mjs';
export const REVIEW_PATH='/api/admin/dots-gmail-review';
export const REVIEW_COOKIE='hh_dots_gmail_review';
export const REVIEW_COOKIE_OPTIONS={httpOnly:true,secure:true,sameSite:'strict',path:REVIEW_PATH,maxAge:300};

export async function readOwnerDotReviewRequest(request){
 if(request.method!=='POST'||!dotIsCanonicalUrl(request.url)||new URL(request.url).pathname!==REVIEW_PATH||
    request.headers.get('origin')!==DOT_ORIGIN||
    request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return null;
 let reader;
 try{
  reader=request.body?.getReader();
  if(!reader)return null;
  const decoder=new TextDecoder('utf-8',{fatal:true});
  let raw='',bytes=0;
  while(true){
   const {done,value}=await reader.read();
   if(done)break;
   bytes+=value.byteLength;
   if(bytes>512){await reader.cancel();return null;}
   raw+=decoder.decode(value,{stream:true});
  }
  const data=JSON.parse(raw+decoder.decode());
  if(!data||Object.getPrototypeOf(data)!==Object.prototype||Object.keys(data).length!==1||
     typeof data.reference!=='string'||!/^HH-DOT-[A-F0-9]{32}$/.test(data.reference))return null;
  return data.reference;
 }catch{return null;}
 finally{reader?.releaseLock();}
}
