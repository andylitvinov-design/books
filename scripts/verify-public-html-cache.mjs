// Read-only LIVE acceptance: explicitly request an HTML document and verify gzip bytes.
// No cookies, credentials, cache-busting query strings, or private data.
import {setTimeout as sleep} from 'node:timers/promises';
import {request} from 'node:https';
import {gunzipSync} from 'node:zlib';
import {verifyPublicWebpackBootstrap} from '../lib/public-webpack-bootstrap-integrity.mjs';

const base=new URL(process.env.HH_CACHE_BASE_URL||'https://holistichouse.vercel.app');
if(base.protocol!=='https:'||base.username||base.password||base.pathname!=='/'||base.search||base.hash)throw Error('HH_CACHE_BASE_URL must be a bare HTTPS origin');
const paths=['en','ru','es'].flatMap(locale=>['/'+locale+'/my-coach','/'+locale+'/my-coach/programs','/'+locale+'/services']);
// Fetch only the signed runtime, once per exact URL for this acceptance run.
const downloaded=new Map();
function downloadRuntime(path){
 if(!downloaded.has(path))downloaded.set(path,(async()=>{
  const target=new URL(path,base);
  if(target.origin!==base.origin)throw Error('webpack runtime must be same-origin');
  const res=await fetch(target,{redirect:'manual',signal:AbortSignal.timeout(15000)});
  if(res.status!==200 || !/^(?:application|text)\/(?:x-)?(?:java|ecma)script\b/i.test(res.headers.get('content-type')||'')){
   await res.body?.cancel();
   throw Error('invalid webpack runtime response: '+res.status);
  }
  // fetch decodes transport compression before hashing, as the browser does.
  return Buffer.from(await res.arrayBuffer());
 })());
 return downloaded.get(path);
}
async function probe(path,accept){
 const start=performance.now();
 return new Promise((resolve,reject)=>{
  const req=request(new URL(path,base),{headers:{accept,'accept-encoding':'gzip','user-agent':'HH-public-cache-acceptance/1.0'},agent:false},res=>{
   const ttfbMs=Math.round(performance.now()-start),chunks=[];
   res.on('data',chunk=>chunks.push(chunk));
   res.on('error',reject);
   res.on('end',async()=>{
    try{
     const h=res.headers,wire=Buffer.concat(chunks),encoding=h['content-encoding']||'identity';
     const policy=h['cache-control']||'',csp=h['content-security-policy']||'',vary=h.vary||'',edge=h['x-vercel-cache']||'';
     const scripts=csp.split(';').find(value=>/^\s*script-src\s/i.test(value))||'';
     const gzip=encoding==='gzip',body=(gzip?gunzipSync(wire):wire).toString('utf8');
     const head=body.slice(0,body.indexOf('</head>')).replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi,'');
     const styles=[...head.matchAll(/<link\b[^>]*\brel=["']stylesheet["'][^>]*>/gi)].map(m=>m[0]);
     const blocking=styles.filter(tag=>!(/\bmedia=["']print["']/i.test(tag))).length;
     const inlineCss=(head.match(/<style\b[^>]*\bdata-hh-critical-css(?:[\s=>])/gi)||[]).length;
     const deliveryOk=!path.endsWith('/my-coach')||(gzip&&styles.length>0&&blocking>0&&inlineCss===0&&!/data-hh-full-css/.test(head));
     const valid=res.statusCode===200&&h['x-hh-public-html']==='build-static-v1'&&/^text\/html\b/i.test(h['content-type']||'')&&!/\b(?:private|no-store)\b/i.test(policy)
       &&!('set-cookie' in h)&&!/(?:^|,)\s*(?:cookie|authorization|\*)\s*(?:,|$)/i.test(vary)
       &&Boolean(scripts)&&!/'(?:nonce-[^']+|unsafe-inline|unsafe-eval)'/i.test(scripts)&&deliveryOk;
     let runtimeError=null;
     if(valid){
       try{await verifyPublicWebpackBootstrap(body,downloadRuntime);}
       catch(error){runtimeError=error.message;}
     }
     resolve({status:res.statusCode,edge,policy,ttfbMs,encoding,wireBytes:wire.length,blocking,inlineCss,valid:valid&&!runtimeError,runtimeError});
    }catch(error){reject(error)}
   });
  });
  req.setTimeout(15000,()=>req.destroy(Error('public document timeout')));
  req.on('error',reject);req.end();
 });
}
let failed=false;
for(const path of paths){
 {
  const accept='text/html';
  const attempts=[];
  for(let i=0;i<4;i++){
   attempts.push(await probe(path,accept));
   if(i<3)await sleep(350);
  }
  const pass=attempts.every(a=>a.valid)&&attempts.slice(1).some(a=>a.edge==='HIT');
  failed||=!pass;
  console.log(JSON.stringify({path,accept,pass,attempts}));
 }
}
if(failed){console.error('Public HTML LIVE cache/CSS/runtime-integrity acceptance FAILED; do not report rollout complete.');process.exitCode=1;}
