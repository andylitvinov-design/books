// Read-only LIVE acceptance. Raw HTTPS deliberately matches curl's document
// request, including Accept: */* without Fetch Metadata, and verifies gzip bytes.
// No cookies, credentials, cache-busting query strings, or private data.
import {setTimeout as sleep} from 'node:timers/promises';
import {request} from 'node:https';
import {gunzipSync} from 'node:zlib';

const base=new URL(process.env.HH_CACHE_BASE_URL||'https://holistichouse.vercel.app');
if(base.protocol!=='https:'||base.username||base.password||base.pathname!=='/'||base.search||base.hash)throw Error('HH_CACHE_BASE_URL must be a bare HTTPS origin');
const paths=['en','ru','es'].flatMap(locale=>['/'+locale+'/my-coach','/'+locale+'/my-coach/programs','/'+locale+'/services']);
async function probe(path,accept){
 const start=performance.now();
 return new Promise((resolve,reject)=>{
  const req=request(new URL(path,base),{headers:{accept,'accept-encoding':'gzip','user-agent':'HH-public-cache-acceptance/1.0'},agent:false},res=>{
   const ttfbMs=Math.round(performance.now()-start),chunks=[];
   res.on('data',chunk=>chunks.push(chunk));
   res.on('error',reject);
   res.on('end',()=>{
    try{
     const h=res.headers,wire=Buffer.concat(chunks),encoding=h['content-encoding']||'identity';
     const policy=h['cache-control']||'',csp=h['content-security-policy']||'',vary=h.vary||'',edge=h['x-vercel-cache']||'';
     const scripts=csp.split(';').find(value=>/^\s*script-src\s/i.test(value))||'';
     const gzip=encoding==='gzip',body=(gzip?gunzipSync(wire):wire).toString('utf8');
     const head=body.slice(0,body.indexOf('</head>')).replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi,'');
     const styles=[...head.matchAll(/<link\b[^>]*\brel=["']stylesheet["'][^>]*>/gi)].map(m=>m[0]);
     const blocking=styles.filter(tag=>!(/\bmedia=["']print["']/i.test(tag))).length;
     const inlineCss=(head.match(/<style\b[^>]*\bdata-hh-critical-css(?:[\s=>])/gi)||[]).length;
     const deliveryOk=!path.endsWith('/my-coach')||(gzip&&styles.length>0&&blocking===0&&inlineCss>0);
     const valid=res.statusCode===200&&/^text\/html\b/i.test(h['content-type']||'')&&!/\b(?:private|no-store)\b/i.test(policy)
       &&!('set-cookie' in h)&&!/(?:^|,)\s*(?:cookie|authorization|\*)\s*(?:,|$)/i.test(vary)
       &&Boolean(scripts)&&!/'(?:nonce-[^']+|unsafe-inline|unsafe-eval)'/i.test(scripts)&&deliveryOk;
     resolve({status:res.statusCode,edge,policy,ttfbMs,encoding,wireBytes:wire.length,blocking,inlineCss,valid});
    }catch(error){reject(error)}
   });
  });
  req.setTimeout(15000,()=>req.destroy(Error('public document timeout')));
  req.on('error',reject);req.end();
 });
}
let failed=false;
for(const path of paths){
 for(const accept of path.endsWith('/my-coach')?['text/html','*/*']:['text/html']){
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
if(failed){console.error('Public HTML LIVE cache/CSS acceptance FAILED; do not report rollout complete.');process.exitCode=1;}
