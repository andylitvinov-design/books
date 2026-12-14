import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';

const digest = content => 'sha256-' + createHash('sha256').update(content).digest('base64');
const attr = (tag,name) => tag.match(new RegExp('\\s'+name+'="([^"]*)"','i'))?.[1] ?? null;

// Measure the document a browser receives, including CSP integrity attributes
// and critical CSS. A wildcard dynamic response is not the cached HTML budget.
export const MY_COACH_HTML_MAX_BYTES=150_000;
export function assertPublicSnapshotBudget(snapshot,item){
  if(item.page!=='my-coach')return;
  const bytes=Buffer.byteLength(snapshot.html,'utf8');
  if(bytes>MY_COACH_HTML_MAX_BYTES)
    throw Error('My Coach HTML budget exceeded: '+item.path+' '+bytes+' > '+MY_COACH_HTML_MAX_BYTES);
}

// Build-time only: hash the exact executable bytes emitted by the existing
// React/Next renderer, not user input. Do not relax strict-dynamic.
export async function securePublicSnapshot({html,csp,item,staticDir,read=readFile}) {
  if (typeof html !== 'string' || html.length > 2_000_000 || !html.startsWith('<!DOCTYPE html>') ||
      !html.includes('<html lang="'+item.locale+'"') || !html.includes(item.marker)) throw Error('unexpected document');
  const directives=csp.split(';').map(x=>x.trim()).filter(Boolean);
  const scripts=directives.filter(x=>/^script-src\s/i.test(x));
  if (scripts.length!==1 || /(?:^|;)\s*script-src-(?:elem|attr)\b/i.test(csp)) throw Error('unexpected CSP');
  const original=scripts[0];
  const nonce=original.match(/'nonce-([A-Za-z0-9_-]+)'/)?.[1];
  if (!nonce || !original.includes("'strict-dynamic'") || /'unsafe-(?:inline|eval)'/.test(original)) throw Error('unsafe source CSP');
  const hashes=new Set();
  const externalHashes=new Map();
  const tags=[...html.matchAll(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi)];
  if (!tags.length) throw Error('no hydration scripts');
  let output='', end=0;
  for (const match of tags) {
    const tag=match[0], open=tag.slice(0,tag.indexOf('>')+1);
    if (attr(open,'nonce')!==nonce) throw Error('untrusted script tag');
    const src=attr(open,'src');
    const body=tag.slice(open.length,tag.toLowerCase().lastIndexOf('</script'));
    let replacement=tag;
    if (src!==null) {
      const url=new URL(src,'https://snapshot.invalid');
      if (url.origin!=='https://snapshot.invalid' || !src.startsWith('/_next/static/') ||
          !/^\/_next\/static\/[A-Za-z0-9_./%-]+\.js$/.test(url.pathname) || body.trim()) throw Error('unexpected script source');
      const rel=decodeURIComponent(url.pathname.slice('/_next/static/'.length));
      const root=resolve(staticDir);
      const file=resolve(root,rel);
      if (!file.startsWith(root+sep)) throw Error('invalid script path');
      const integrity=digest(await read(file));
      if (attr(open,'integrity')!==null && attr(open,'integrity')!==integrity) throw Error('integrity mismatch');
      if (attr(open,'integrity')===null) replacement=open.slice(0,-1)+' integrity="'+integrity+'">'+tag.slice(open.length);
      hashes.add(integrity);
      externalHashes.set(src,integrity);
    } else {
      hashes.add(digest(body));
    }
    output+=html.slice(end,match.index)+replacement;
    end=match.index+tag.length;
  }
  output+=html.slice(end);
  // Next emits a parser-discovered webpack <link rel="preload" as="script">.
  // Under hash CSP, the preload itself must have the matching integrity too;
  // otherwise Chromium blocks the early request even when the script runs later.
  // Only reuse a hash already verified against an actual executable script.
  output=output.replace(/<link\b[^>]*>/gi,tag=>{
    const rel=(attr(tag,'rel')||'').toLowerCase();
    const as=(attr(tag,'as')||'').toLowerCase();
    if(!(rel==='modulepreload'||rel==='preload'&&as==='script')) return tag;
    const href=attr(tag,'href');
    const integrity=externalHashes.get(href);
    if(!integrity || attr(tag,'nonce')!==nonce) throw Error('untrusted script preload');
    const existing=attr(tag,'integrity');
    if(existing!==null && existing!==integrity) throw Error('preload integrity mismatch');
    return existing===null ? tag.replace(/\/?\s*>$/,match=>' integrity="'+integrity+'"'+match) : tag;
  });
  const newScript=original.replace(/'nonce-[^']+'/g,[...hashes].map(h=>"'"+h+"'").join(' '));
  const policy=directives.map(x=>x===original?newScript:x).join('; ');
  // Vercel/proxies have finite header size; never publish a truncated policy.
  if (Buffer.byteLength(policy)>12_000 || /'nonce-/.test(policy)) throw Error('CSP too large or nonce remains');
  return {version:1,path:item.path,html:output,csp:policy};
}
