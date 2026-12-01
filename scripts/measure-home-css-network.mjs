import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { requestHomeDocument } from "./public-home-http.mjs";

const paths=["/en/my-coach","/ru/my-coach","/es/my-coach"];
function headerImagePreloads(header) {
  // Next can move early image hints from <head> into the final HTTP response.
  const urls = [];
  for (const match of header.matchAll(/<([^>]+)>((?:[^,"<]|"[^"]*")*)/g)) {
    const params = new Map();
    for (const param of match[2].matchAll(/;\s*([\w-]+)\s*=\s*(?:"([^"]*)"|([^;\s,]+))/g)) {
      params.set(param[1].toLowerCase(), (param[2] ?? param[3]).toLowerCase());
    }
    if (params.get("rel")?.split(/\s+/).includes("preload") &&
        params.get("as") === "image" && params.get("fetchpriority") === "high") urls.push(match[1]);
  }
  return urls;
}

export function snapshot(html, linkHeader = "") {
  const activeHtml=html.replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi,"");
  const sheets=[...activeHtml.matchAll(/<link\b[^>]*\brel=["']stylesheet["'][^>]*>/gi)].map(x=>x[0]);
  const href=tag=>tag.match(/\bhref=["']([^"']+)/i)?.[1];
  const links=sheets.map(href).filter(Boolean);
  const blockingCssLinks=sheets.filter(tag=>!/\bmedia\s*=\s*["']print["']/i.test(tag)&&!/(?:^|\s)disabled(?:\s|=|\/?>)/i.test(tag)).map(href).filter(Boolean);
  const preloads=[...activeHtml.matchAll(/<link\b[^>]*\brel=["']preload["'][^>]*>/gi)].map(x=>x[0]);
  const heroTag=html.match(/<span\b[^>]*\bdata-coach-motion-context=["']hero["'][^>]*>\s*(?:<!--[\s\S]*?-->\s*)*(<img\b[^>]*>)/i)?.[1];
  const attr=(tag,name)=>tag?.match(new RegExp("(?:^|\\s)"+name+"\\s*=\\s*([\"'])(.*?)\\1","i"))?.[2]??null;
  const heroImage=heroTag?{src:attr(heroTag,"src"),loading:attr(heroTag,"loading"),fetchPriority:attr(heroTag,"fetchpriority")}:null;
  return {decodedHtmlBytes:Buffer.byteLength(html),cssLinks:links,blockingCssLinks,heroImage,
    highPriorityImages:[...new Set([...preloads.filter(x=>/\bas=["']image["']/i.test(x)&&/fetchpriority=["']high["']/i.test(x))
      .map(x=>x.match(/\bhref=["']([^"']+)/i)?.[1]).filter(Boolean), ...headerImagePreloads(linkHeader)])]};
}
export function assertHeroPreload(data,path="/en/my-coach"){
  const hero=data.heroImage;
  assert.ok(hero,"My Coach SSR hero image missing: "+path);
  assert.equal(hero.loading,"eager","My Coach hero must load eagerly: "+path);
  assert.equal(hero.fetchPriority,"high","My Coach hero priority missing: "+path);
  assert.ok(/^\/images\/holistic-house\/my-coach-motion\/[a-z0-9_-]+\.webp$/i.test(hero.src??""),"Unexpected selected-coach poster: "+path);
  assert.ok(data.highPriorityImages.includes(hero.src),"Actual selected-coach image preload missing: "+path);
}
async function main(){
  const origin=new URL(process.argv[2]||"http://127.0.0.1:3000");
  const list=[];
  for(const path of paths){
    const response=await requestHomeDocument(new URL(path,origin));
    assert.equal(response.status,200,path);
    const data=snapshot(await response.text(), response.headers.get("link") ?? "");
    const unique=[...new Set(data.cssLinks)];
    let cssBytes=0;
    for(const href of unique){
      const s=await fetch(new URL(href,origin),{signal:AbortSignal.timeout(20000)});
      assert.equal(s.status,200,href);
      cssBytes+=Buffer.byteLength(await s.text());
    }
    assert.ok(data.decodedHtmlBytes<300000,"HTML payload regression >300 KB: "+path);
    assertHeroPreload(data,path);
    list.push({path,htmlBytes:data.decodedHtmlBytes,wireHtmlBytes:response.wireBytes,
      deliveryPolicy:response.headers.get("content-security-policy")?.includes("'sha256-")?"hash":"nonce-or-other",
      cssFiles:unique.length,cssBytes,blockingCssFiles:new Set(data.blockingCssLinks).size,
      heroImage:data.heroImage,highPriorityImages:data.highPriorityImages});
  }
  console.log(JSON.stringify({origin:origin.origin,source:["localhost","127.0.0.1","[::1]"].includes(origin.hostname)?"built-Next-local":"remote-HTTP",
    note:"Decoded HTML/CSS byte counts are not Lighthouse timing metrics; blockingCssFiles excludes print and noscript sheets",pages:list},null,2));
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  main().catch(e=>{console.error(e);process.exitCode=1});
