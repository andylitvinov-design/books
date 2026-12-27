// Candidate only: build-time transformation of anonymous My Coach snapshots.
// Preserve actual HTML bytes, React resource identities, URLs and sheet order.
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';

// Bound aggregate extracted UTF-8 critical CSS to 100 KiB. The measured three-locale
// production candidate was 105230 bytes before closed-menu extraction.
// Keep the original budget instead of increasing it or accepting fallback.
export const CRITICAL_CSS_MAX_BYTES=100*1024;
// The extraction budget is not an HTML budget. Large critical subsets keep
// their exact bytes and cascade position in reusable, content-addressed CSS
// assets; only this small first-paint allowance is repeated in every document.
export const INLINE_CRITICAL_CSS_MAX_BYTES=4*1024;

async function writeCriticalCssAsset({staticDir,filename,css}) {
  const directory=resolve(staticDir,'css');
  await mkdir(directory,{recursive:true});
  await writeFile(resolve(directory,filename),css,'utf8');
}

const attributes = n => Object.fromEntries((n.attrs || []).map(a => [a.name, a.value]));
function* walk(n) { yield n; for (const child of n.childNodes || []) yield* walk(child); }
// Fail the public snapshot build rather than caching a React-only loading shell.
// The normal server-rendered frame must be usable without any route chunks.
export function assertPublicMyCoachFirstFrame(html,parse,expectedLocale) {
  const nodes=[...walk(parse(html))];
  if(nodes.some(n=>/(?:^|\s)holistic-house-loading-scene(?:_scene)?(?:__[^\s]+)?(?:\s|$)/.test(attributes(n).class||'')||'data-my-coach-intro-overlay' in attributes(n)))
    throw Error('My Coach snapshot contains a blocking loading scene');
  const main=nodes.find(n=>n.tagName==='main'&&'data-my-coach-catalog' in attributes(n));
  const frame=main?[...walk(main)]:[];
  const hero=frame.filter(n=>n.tagName==='img'&&attributes(n).fetchpriority==='high'&&attributes(n).loading==='eager'&&attributes(n.parentNode||{})['data-coach-motion-context']==='hero'&&Boolean(attributes(n).src));
  if(hero.length!==1||!frame.some(n=>n.tagName==='h1'&&attributes(n).id==='my-coach-heading'))
    throw Error('My Coach snapshot missing its server-rendered first frame');
  if(expectedLocale!==undefined){
  const starts=frame.filter(n=>'data-my-coach-hero-start' in attributes(n));
  const start=starts[0], {href,'data-my-coach-hero-start':coach}=attributes(start||{});
  let target;
  if(typeof href==='string'&&/^\/(?:en|ru|es)\/coaching\/sessions\?/.test(href))target=new URL(href,'https://snapshot.invalid');
  if(starts.length!==1||start.tagName!=='a'||target?.origin!=='https://snapshot.invalid'||(expectedLocale!==undefined&&target.pathname!==`/${expectedLocale}/coaching/sessions`)||!coach||target.searchParams.getAll('coach').length!==1||target.searchParams.get('coach')!==coach)
    throw Error('My Coach snapshot missing its server-rendered start link');
  }
  const {src,srcset}=attributes(hero[0]);
  if(srcset||!/^\/images\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:webp|avif)$/.test(src))
    throw Error('Unsafe My Coach snapshot hero URL');
  return src;
}
function edit(source, edits) {
  let result = source;
  for (const [start,end,value] of [...edits].sort((a,b)=>b[0]-a[0]||b[1]-a[1])) result=result.slice(0,start)+value+result.slice(end);
  return result;
}

// Do not install an onload handler attribute: the existing strict CSP forbids it.
// The build's securePublicSnapshot hashes this exact nonce-authorized script.
export function restorePublicHomeCss() {
  const links = [...document.querySelectorAll('link[data-hh-full-css]')];
  if (!links.length) return;
  let activated = false, finished = false, timer;
  function activate() {
    if (activated) return;
    activated = true;
    for (const link of links) {
      const original = link.getAttribute('data-hh-original-media');
      if (original === null) link.removeAttribute('media');
      else link.setAttribute('media', original);
    }
  }
  function finish(ok) {
    if (finished) return;
    finished = true; clearTimeout(timer); activate();
    if (ok) for (const copy of document.querySelectorAll('style[data-hh-critical-css],link[data-hh-critical-css]')) copy.remove();
  }
  const pending = links.map(link=>new Promise(resolve=>{
    link.addEventListener('load',()=>resolve(true),{once:true});
    link.addEventListener('error',()=>resolve(false),{once:true});
    try { if (link.sheet && link.sheet.cssRules.length) resolve(true); } catch {}
  }));
  // A slow sheet is still pending. Activate it, but allow a later success
  // to remove the inline copies. An actual error retains the fallback.
  timer=setTimeout(activate,2500);
  Promise.all(pending).then(results=>finish(results.every(Boolean)),()=>finish(false));
  // A scroll, interaction or printing must restore the full original rules.
  for (const type of ['pointerdown','keydown','scroll','beforeprint'])
    addEventListener(type,activate,{once:true,capture:true,passive:true});
}
export const restoreScript='('+restorePublicHomeCss.toString()+')();';

export function deferredTag(tag, loc) {
  const fields = [];
  for (const name of ['media','fetchpriority']) {
    const a=loc.attrs?.[name];
    if(a) fields.push([a.startOffset-loc.startOffset,a.startOffset-loc.startOffset,'data-hh-original-']);
  }
  if (!/^<link\b/i.test(tag)) throw Error('invalid stylesheet tag');
  return edit(tag,fields).replace(/^<link\b/i,'<link media="print" fetchpriority="low" data-hh-full-css=""');
}

// CSS relative asset URLs must still resolve against the original stylesheet,
// not against /en/my-coach after inlining. Reject unsupported URL syntax.
export function rebaseCssUrls(css, href) {
  const original=new URL(href,'https://snapshot.invalid');
  if (original.origin!=='https://snapshot.invalid'||!original.pathname.startsWith('/_next/static/')||!original.pathname.endsWith('.css')) throw Error('unexpected CSS asset');
  if (/@import\b/i.test(css)) throw Error('unexpected CSS import');
  if (/(?:-webkit-)?image-set\(\s*['"]/i.test(css)) throw Error('unsupported image-set URL');
  return css.replace(/\burl\(\s*(?:"([^"\\]*)"|'([^'\\]*)'|([^\s)'"\\]+))\s*\)/gi,(match,a,b,c)=>{
    const raw=a??b??c;
    if (/^(?:data:|blob:|https?:|\/|#)/i.test(raw)) return match;
    if (/[:\\\x00-\x20]/.test(raw)) throw Error('unsupported CSS URL');
    const resolved=new URL(raw,original);
    if(resolved.origin!=='https://snapshot.invalid') throw Error('unexpected CSS origin');
    return 'url("'+resolved.pathname+resolved.search+resolved.hash+'")';
  });
}

// extract is deliberately injectable so that the exact byte-transform and
// restoration contract can be tested without downloading new packages.
export async function optimizePublicHomeCss({html,csp,item,staticDir,parse,serialize,extract,onBudgetFallback,onBlockingStyle,emitCriticalAsset=writeCriticalCssAsset}) {
  if(item.page!=='my-coach') return html;
  const nonce=csp.match(/(?:^|;\s*)script-src\s+[^;]*?'nonce-([A-Za-z0-9_-]+)'/)?.[1];
  if(!nonce||!csp.includes("'strict-dynamic'")) throw Error('missing strict source CSP');
  if(/data-hh-(?:critical|full)-css/.test(html)) throw Error('CSS transform already applied');
  const doc=parse(html,{sourceCodeLocationInfo:true});
  const head=[...walk(doc)].find(n=>n.tagName==='head');
  if(!head?.sourceCodeLocation?.endTag) throw Error('missing explicit head');
  const links=[...walk(head)].filter(n=>n.tagName==='link'&&attributes(n).rel==='stylesheet'&&!('disabled' in attributes(n)));
  const all=[...walk(doc)].filter(n=>n.tagName==='link'&&attributes(n).rel==='stylesheet'&&!('disabled' in attributes(n)));
  // Do not move React body resources or silently omit a sheet.
  if(!links.length||all.length!==links.length) throw Error('unexpected stylesheet placement');
  const hrefs=new Set(links.map(n=>attributes(n).href));
  if(hrefs.size!==links.length) throw Error('duplicate stylesheet resource');
  const edits=[];
  const sheets=[];
  let criticalBytes=0;
  for(const node of links) {
    const attrs=attributes(node),loc=node.sourceCodeLocation;
    const url=new URL(attrs.href,'https://snapshot.invalid');
    if(url.origin!=='https://snapshot.invalid'||!/^\/_next\/static\/[\w./%+\[\]-]+\.css$/.test(url.pathname)||decodeURIComponent(url.pathname).split('/').includes('..')) throw Error('untrusted CSS path');
    if(!loc||!attrs.href) throw Error('missing stylesheet location');
    // Existing media-specific sheets keep their media semantics, even in fallback.
    const css=await extract({html,href:attrs.href,staticDir,parse,serialize});
    if(typeof css!=='string'||/<\/style/i.test(css)) throw Error('invalid extracted CSS');
    const rebased=rebaseCssUrls(css,attrs.href);
    criticalBytes+=Buffer.byteLength(rebased);
    const original=html.slice(loc.startOffset,loc.endOffset);
    const media=attrs.media ? ' media="'+attrs.media.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'"' : '';
    sheets.push({css:rebased,loc,original,media,search:url.search});
  }
  if(!criticalBytes||criticalBytes>CRITICAL_CSS_MAX_BYTES) {
    // A size/coverage miss is an optimization miss, not a reason to discard
    // the renderer's valid blocking stylesheets. Never publish partial edits.
    // Default callers retain the strict contract; the production snapshot
    // builder explicitly opts into the original HTML and still hashes its CSP.
    if(typeof onBudgetFallback!=='function') throw Error('empty or oversized critical CSS');
    onBudgetFallback(criticalBytes);
    return html;
  }
  // Adjacent sheets share one blocking request, but only where the parsed
  // document contains no intervening style or resource. Preserve deployment
  // pins, media and cascade. Sheet-scoped directives require separate files.
  let group=null,previous=null;
  for(const sheet of sheets){
    const safe=sheet.css && !/@(?:charset|import|namespace)\b/i.test(sheet.css);
    if(safe&&group&&previous.loc.endOffset===sheet.loc.startOffset&&
       sheet.media===group.media&&sheet.search===group.search&&
       criticalBytes+1<=CRITICAL_CSS_MAX_BYTES){
      group.css+='\n'+sheet.css;
      criticalBytes++;
      sheet.css='';
    }else group=safe?sheet:null;
    previous=sheet;
  }
  let inlineBytes=0;
  for(const {css,loc,original,media,search} of sheets) {
    let critical='';
    const bytes=Buffer.byteLength(css);
    if(bytes&&inlineBytes+bytes<=INLINE_CRITICAL_CSS_MAX_BYTES) {
      inlineBytes+=bytes;
      critical='<style data-hh-critical-css=""'+media+'>'+css+'</style>';
    } else if(bytes) {
      const filename='hh-critical-'+createHash('sha256').update(css).digest('hex')+'.css';
      // Keep deployment pinning for tabs from a previous release. This is a
      // separate browser stylesheet, never a React data-precedence resource:
      // the original href/precedence/nonce stays on the deferred full sheet.
      const href=('/_next/static/css/'+filename+search).replace(/&/g,'&amp;').replace(/"/g,'&quot;');
      await emitCriticalAsset({staticDir,filename,css});
      if(!media) onBlockingStyle?.('/_next/static/css/'+filename+search);
      critical='<link rel="stylesheet" href="'+href+'" data-hh-critical-css=""'+media+'/>';
    }
    edits.push([loc.startOffset,loc.endOffset,critical+deferredTag(original,loc)+'<noscript>'+original+'</noscript>']);
  }
  // Discover the actual renderer-selected eager hero before critical CSS.
  // React does not always emit an image preload (for example loading="eager"
  // with explicit fetchPriority). Add only the identical local image URL if
  // absent, never a hard-coded persona, replacement image or duplicate request.
  const heroes=[...walk(doc)].filter(n=>n.tagName==='img'&&attributes(n).fetchpriority==='high'&&attributes(n.parentNode||{})['data-coach-motion-context']==='hero');
  if(heroes.length!==1) throw Error('expected exactly one eager hero');
  const hero=attributes(heroes[0]);
  const heroSrc=hero.src;
  if(!heroSrc||!/^\/(?!\/)[\w./-]+\.(?:webp|avif|png|jpe?g|svg)$/i.test(heroSrc)||heroSrc.split('/').some(part=>part==='..'||part==='.')||hero.srcset) throw Error('unexpected hero image URL');
  const preloads=[...walk(doc)].filter(n=>n.tagName==='link'&&attributes(n).rel==='preload'&&attributes(n).as==='image'&&attributes(n).href===heroSrc);
  const first=links[0].sourceCodeLocation.startOffset;
  if(preloads.length>1) throw Error('duplicate hero preload');
  if(preloads.length===0) {
    edits.push([first,first,'<link rel="preload" as="image" href="'+heroSrc+'" fetchpriority="high"/>']);
  } else {
    const node=preloads[0], loc=node.sourceCodeLocation;
    if(![...walk(head)].includes(node)||!loc) throw Error('unexpected hero preload placement');
    if(loc.startOffset>first) edits.push([loc.startOffset,loc.endOffset,''],[first,first,html.slice(loc.startOffset,loc.endOffset)]);
  }
  // Media-qualified Link headers can be ignored before the mobile viewport
  // is known. Keep the renderer's exact hint beside the hero, before the CSS.
  // Do not add a hint or change its media query for other personas or widths.
  if(heroSrc==='/images/holistic-house/my-coach-motion/mira-natural-calm-v2.webp') {
    for(const node of walk(head)) {
      const a=attributes(node),loc=node.sourceCodeLocation;
      if(node.tagName==='link'&&a.rel==='preload'&&a.as==='image'&&a.fetchpriority==='high'&&
         a.media==='(max-width: 540px)'&&a.href==='/images/holistic-house/my-coach-motion/mira-still.webp'&&
         loc?.startOffset>first) {
        edits.push([loc.startOffset,loc.endOffset,''],[first,first,html.slice(loc.startOffset,loc.endOffset)]);
      }
    }
  }
  // Matching eager CSS preloads would defeat the lower request priority.
  for(const n of walk(head)) {
    const a=attributes(n),loc=n.sourceCodeLocation;
    if(n.tagName==='link'&&a.rel==='preload'&&a.as==='style'&&hrefs.has(a.href)&&loc) edits.push([loc.startOffset,loc.endOffset,'']);
  }
  // Keep all original eager image/script preloads. No artwork is hidden.
  const end=head.sourceCodeLocation.endTag.startOffset;
  edits.push([end,end,'<script nonce="'+nonce+'">'+restoreScript+'</script>']);
  return edit(html,edits);
}

// Per-sheet extraction retains the ordering of existing inline style elements
// and original external links. Only the disposable extraction DOM is narrowed.
export async function extractCriticalSheet({html,href,staticDir,parse,serialize,Beasties}) {
  const doc=parse(html);
  const target=new URL(href,'https://snapshot.invalid').pathname;
  // Remember resource-containing subtrees before per-sheet resource removal.
  // Removing another sheet must not turn a protected subtree into a prune target.
  const resourceSubtrees=new Set();
  for(const n of walk(doc)) if(n.tagName==='link'||n.tagName==='style') {
    for(let parent=n.parentNode;parent;parent=parent.parentNode) resourceSubtrees.add(parent);
  }
  for(const n of [...walk(doc)]) {
    const a=attributes(n);
    if(!n.parentNode) continue;
    if(n.tagName==='style'||n.tagName==='link'&&a.rel==='stylesheet'&&a.href!==href) {
      n.parentNode.childNodes=n.parentNode.childNodes.filter(c=>c!==n);
    } else if(n.tagName==='link'&&a.rel==='stylesheet'&&a.href===href) {
      n.attrs.find(x=>x.name==='href').value=target;
      // The original media is applied to the resulting inline style.
      n.attrs=n.attrs.filter(x=>x.name!=='media');
    }
  }
  // Remove only contents of explicitly marked deferred sections, not the
  // actual DOM or its outer boxes; keep visible hero and global navigation.
  for(const n of [...walk(doc)]) {
    const a=attributes(n);
    const below=['data-home-video-below-fold','data-home-deferred-sections','data-my-coach-deferred'].some(k=>k in a);
    // Exclude only explicitly hidden, known catalog controls from the extraction
    // DOM. Preserve their roots, hidden attributes, original document and CSS
    // order. React streaming also uses hidden containers: never prune those.
    const closedMenu=n.tagName==='div'&&(a.hidden===''||a.hidden?.toLowerCase()==='hidden')&&
      (a.id==='my-coach-course-options'||a.id==='my-coach-filter-panel'||a['data-my-coach-human-message-menu']==='true');
    // Native closed controls paint none of these contents. Keep their roots,
    // the visible credit summary and every open/unknown control unchanged.
    // HTML boolean attributes are present even when their value is "false".
    const closedSpace=n.tagName==='dialog'&&a.id==='home-personal-space-dialog'&&!('open' in a);
    const parent=n.parentNode, parentAttrs=attributes(parent||{});
    const closedCredits=n.tagName==='div'&&'data-hh-credit-details' in a&&
      parent?.tagName==='details'&&!('open' in parentAttrs)&&
      'data-hh-credit-profile' in attributes(parent.parentNode||{});
    if(resourceSubtrees.has(n)) continue;
    if('data-my-coach-deferred' in a) {
      // The same absolute media layer is used by the visible hero and cards.
      // Keep each media ancestor chain so deferred cards retain their containing
      // blocks; otherwise those shared layers can cover the first viewport.
      const nodes=[...walk(n)],keep=new Set();
      for(const child of nodes) {
        const mediaAttrs=attributes(child);
        if(child===n||!('data-coach-motion-context' in mediaAttrs)) continue;
        for(let parent=child;parent&&parent!==n;parent=parent.parentNode) keep.add(parent);
        // Card identity selects offscreen artwork and fallback glyphs. Keep
        // the containing-block classes; only the extraction copy omits identity.
        if(mediaAttrs['data-coach-motion-context']==='card'&&child.parentNode!==n) {
          const portrait=child.parentNode;
          portrait.attrs=(portrait.attrs||[]).filter(attr=>attr.name!=='data-persona');
          // The portrait and copy occupy sibling grid cells. The copy carries
          // mobile paint containment and the intrinsic row height. Keep its
          // box in both style passes, without extracting offscreen controls.
          const card=portrait.parentNode;
          if(card?.tagName==='article'&&'data-my-coach-card' in attributes(card)) {
            for(const cell of card.childNodes) if(cell.tagName==='div') keep.add(cell);
          }
        }
      }
      for(const child of nodes) child.childNodes=(child.childNodes||[]).filter(c=>keep.has(c));
    } else if(below||closedMenu||closedSpace||closedCredits) n.childNodes=[];
  }
  const buildDir=resolve(staticDir,'..');
  const beasties=new Beasties({path:buildDir,publicPath:'/_next/',preload:false,pruneSource:false,reduceInlineStyles:false,logLevel:'silent'});
  const result=parse(await beasties.process(serialize(doc)));
  return [...walk(result)].filter(n=>n.tagName==='style').map(n=>(n.childNodes||[]).map(c=>c.value||'').join('')).join('\n');
}
