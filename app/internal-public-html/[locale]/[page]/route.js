import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {PUBLIC_DOCUMENTS,snapshotFileName,SNAPSHOT_REWRITE} from '@/lib/public-html-snapshot-policy.mjs';

import {blockingStyleHints,snapshotRepresentation} from '@/lib/public-html-snapshot-encoding.mjs';

// The HTML is generated during the build, never from the visitor's request.
// The function only reads that immutable artifact on a CDN miss.
export const dynamic='force-dynamic';
export const runtime='nodejs';
const noStore={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'};
// Mira uses the same small first frame at every width. A media query in
// the HTTP hint can be evaluated before the viewport meta tag is parsed.
// Start that frame first, retaining the original high-priority poster.
function heroPreloads(src,blockingStyles){
  const hints=['<'+src+'>; rel=preload; as="image"; fetchpriority="high"'];
  if(src==='/images/holistic-house/my-coach-motion/mira-natural-calm-v2.webp'){
    hints.unshift('</images/holistic-house/my-coach-motion/mira-still.webp>; rel=preload; as="image"; fetchpriority="high"');
  }
  // Dispatch the critical sheets with the poster instead of waiting for
  // HTML parsing. The matching stylesheet links still own the cascade.
  return [...hints,...blockingStyleHints(blockingStyles)].join(', ');
}
async function serve(request,{params},head=false){
  const {locale,page}=await params;
  const item=PUBLIC_DOCUMENTS.find(x=>x.locale===locale&&x.page===page);
  if(process.env.HH_PUBLIC_HTML_STATIC_PILOT!=='true'||!item||
     request.headers.get(SNAPSHOT_REWRITE)!=='1') return new Response(null,{status:404,headers:noStore});
  try{
    const snapshot=JSON.parse(await readFile(resolve(process.cwd(),'assets/public-html-snapshots',snapshotFileName(item)),'utf8'));
    if(snapshot.version!==1||snapshot.path!==item.path||typeof snapshot.html!=='string'||
      !snapshot.html.includes(item.marker)||typeof snapshot.csp!=='string'||!snapshot.csp.includes("'strict-dynamic'")||
      !snapshot.csp.includes("'sha256-")||/'nonce-|unsafe-eval/.test(snapshot.csp))throw Error('invalid artifact');
    const representation=snapshotRepresentation(snapshot,request.headers.get('accept-encoding'));
    if(!representation)return new Response(null,{status:406,headers:{...noStore,Vary:'Accept-Encoding'}});
    const {encoding,body}=representation;
    return new Response(head?null:body,{headers:{
      ...(encoding==='identity'?{}:{'Content-Encoding':encoding}),
      'Content-Length':String(body.byteLength),
      'Content-Type':'text/html; charset=utf-8',
      'Cache-Control':'public, max-age=0, must-revalidate',
      // This file belongs to one immutable deployment. Keep the browser
      // revalidating on navigation so HTML and signed chunks advance together.
      'Vercel-CDN-Cache-Control':item.page==='my-coach'
        ?'public, s-maxage=86400, stale-while-revalidate=60'
        :'public, s-maxage=300, stale-while-revalidate=60',
      ...(item.page==='my-coach'&&snapshot.heroSrc
        ?{Link:heroPreloads(snapshot.heroSrc,snapshot.blockingStyles)}:{}),
      'Content-Security-Policy':snapshot.csp,
      'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
      'Referrer-Policy':'strict-origin-when-cross-origin',
      'Vary':'RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch, Next-Url, Accept, Accept-Encoding',
      'X-HH-Public-HTML':'build-static-v1',
    }});
  }catch{
    // Never serve a broken or unverified snapshot. The query bypasses the pilot.
    return new Response(null,{status:307,headers:{...noStore,Location:item.path+'?__hh_dynamic=1'}});
  }
}
export function GET(request,context){return serve(request,context);}
export function HEAD(request,context){return serve(request,context,true);}
