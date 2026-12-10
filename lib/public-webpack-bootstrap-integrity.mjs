// Verify that the final deployed webpack bootstrap still matches the signed HTML.
import {createHash} from 'node:crypto';
import {parse} from 'parse5';

const webpackPath=/^\/_next\/static\/chunks\/webpack-[a-f0-9]+\.js(?:\?dpl=dpl_[A-Za-z0-9]+)?$/i;
const sha256=/^sha256-[A-Za-z0-9+/]{43}=$/;

export function publicWebpackBootstrap(html) {
  const scripts=[],preloads=[];
  function walk(node) {
    const attrs=Object.fromEntries((node.attrs||[]).map(({name,value})=>[name,value]));
    if (node.tagName==='script'&&webpackPath.test(attrs.src||'')) scripts.push([attrs.src,attrs.integrity]);
    if (node.tagName==='link'&&attrs.rel==='preload'&&attrs.as==='script'&&webpackPath.test(attrs.href||'')) preloads.push([attrs.href,attrs.integrity]);
    if (node.tagName!=='noscript') for (const child of node.childNodes||[]) walk(child);
  }
  walk(parse(html));
  if (scripts.length!==1 || !sha256.test(scripts[0][1]||'')) throw Error('expected one signed webpack bootstrap');
  const [[url,integrity]]=scripts;
  if (preloads.some(([href,hash])=>href!==url||hash!==integrity)) throw Error('webpack preload and script integrity differ');
  return {url,integrity};
}

export async function verifyPublicWebpackBootstrap(html,download) {
  const {url,integrity}=publicWebpackBootstrap(html);
  const bytes=await download(url);
  const actual='sha256-'+createHash('sha256').update(bytes).digest('base64');
  if(actual!==integrity)throw Error('webpack bootstrap integrity mismatch: '+url+' expected '+integrity+' got '+actual);
}
