import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const paths=["/","/ru","/es","/en/my-coach","/ru/my-coach","/es/my-coach"];
const attr=(tag,name)=>tag?.match(new RegExp("(?:^|\\s)"+name+"\\s*=\\s*([\"'])(.*?)\\1","i"))?.[2]??null;
// React/Next can flush the hero preload as an HTTP Link header instead of
// a DOM link. Both forms are real browser preloads. Only accept the exact
// origin-relative resource and explicit preload/image/high parameters.
export function headerHeroPreloads(header=""){
  const result=[];
  for(const entry of String(header??"").split(/,(?=\s*<)/)){
    const match=entry.trim().match(/^<([^<>]+)>\s*((?:;\s*[\w-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s;,]+)\s*)+)$/);
    if(!match)continue;
    const params=new Map();
    let duplicate=false;
    for(const item of match[2].matchAll(/;\s*([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s;,]+))/g)){
      const key=item[1].toLowerCase();
      if(params.has(key)){duplicate=true;break;}
      params.set(key,(item[2]??item[3]??item[4]).toLowerCase());
    }
    if(!duplicate&&params.get("rel")==="preload"&&params.get("as")==="image"&&params.get("fetchpriority")==="high"&&match[1].startsWith("/images/"))result.push(match[1]);
  }
  return result;
}
export function snapshot(html,linkHeader="") {
  const links=[...html.matchAll(/<link\b[^>]*\brel=["']stylesheet["'][^>]*>/gi)]
    .map(x=>attr(x[0],"href")).filter(Boolean);
  const preloads=[...html.matchAll(/<link\b[^>]*\brel=["']preload["'][^>]*>/gi)].map(x=>x[0]);
  // The canonical landing is My Coach, not the retired scenic home.
  // Match its actual server-rendered hero span and direct portrait image.
  const portraits=[...html.matchAll(/<span\b[^>]*\bdata-coach-motion-context=(["'])hero\1[^>]*>\s*(?:<!--[\s\S]*?-->\s*)*(<img\b[^>]*>)/gi)];
  const heroImages=portraits.map(x=>({src:attr(x[2],"src"),loading:attr(x[2],"loading"),fetchPriority:attr(x[2],"fetchpriority")}));
  return {decodedHtmlBytes:Buffer.byteLength(html),cssLinks:links,heroImages,
    catalog:/<main\b[^>]*\bdata-my-coach-catalog(?:[=\s>])/i.test(html),
    heading:/<h1\b[^>]*\bid=["']my-coach-heading["']/i.test(html),
    blockingOverlay:/<(?:main|div|section|span)\b[^>]*(?:data-my-coach-intro-overlay|class=["'][^"']*\bholistic-house-loading-scene(?:_scene)?(?:__[\w-]+)?\b)/i.test(html),
    highPriorityImages:[...new Set([...preloads.filter(x=>attr(x,"as")==="image"&&attr(x,"fetchpriority")==="high")
      .map(x=>attr(x,"href")).filter(Boolean),...headerHeroPreloads(linkHeader)])]};
}
export function assertHeroPreload(data,path="/en/my-coach"){
  assert.ok(data.catalog&&data.heading&&!data.blockingOverlay,"My Coach SSR frame missing or blocked: "+path);
  assert.equal(data.heroImages.length,1,"Exactly one SSR hero portrait required: "+path);
  const hero=data.heroImages[0];
  assert.ok(/^\/images\/holistic-house\/my-coach-motion\/[a-z0-9_-]+\.(?:webp|svg)$/i.test(hero.src??""),"Approved SSR persona image missing: "+path);
  assert.equal(hero.loading,"eager","Hero image must load eagerly: "+path);
  assert.equal(hero.fetchPriority,"high","Hero image priority missing: "+path);
  assert.ok(data.highPriorityImages.includes(hero.src),"Actual SSR hero image preload missing: "+path);
}
async function main(){
  const origin=new URL(process.argv[2]||"http://127.0.0.1:3000");
  const list=[];
  for(const path of paths){
    const response=await fetch(new URL(path,origin),{headers:{Accept:"text/html"},signal:AbortSignal.timeout(20000)});
    assert.equal(response.status,200,path);
    const data=snapshot(await response.text(),response.headers.get("link"));
    const unique=[...new Set(data.cssLinks)];
    let cssBytes=0;
    for(const href of unique){
      const s=await fetch(new URL(href,origin),{signal:AbortSignal.timeout(20000)});
      assert.equal(s.status,200,href);
      cssBytes+=Buffer.byteLength(await s.text());
    }
    assert.ok(data.decodedHtmlBytes<300000,"HTML payload regression >300 KB: "+path);
    assertHeroPreload(data,path);
    list.push({path,htmlBytes:data.decodedHtmlBytes,cssFiles:unique.length,cssBytes,
      heroImage:data.heroImages[0],highPriorityImages:data.highPriorityImages});
  }
  console.log(JSON.stringify({origin:origin.origin,source:"built-Next-local",note:"CSS and HTML decoded bytes are uncompressed; these are not Lighthouse times",pages:list},null,2));
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  main().catch(e=>{console.error(e);process.exitCode=1});
