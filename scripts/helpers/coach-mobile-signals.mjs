// Synthetic local Playwright pages only. Both engines already ship in the
// locked toolchain. Neither is imported by the app or sent to analytics.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const require=createRequire(import.meta.url)
const local=/^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/
const metrics=['LCP','INP','CLS','FCP','TTFB']

export async function observeMobilePage(page,origin){
  assert.match(origin,local)
  const source=readFileSync(require.resolve('next/dist/compiled/web-vitals'),'utf8')
  // Limit the listener to the main document. Never serialize a metric object:
  // it can contain DOM nodes, navigation URLs and per-page identifiers.
  await page.addInitScript({content:`(()=>{
    if(top!==window||location.origin!==${JSON.stringify(origin)})return
    const module={exports:{}},__dirname=''
    ;${source}
    const values={}
    for(const key of ${JSON.stringify(metrics)}){
      values[key]=null
      module.exports['on'+key](({value})=>{
        if(Number.isFinite(value)&&value>=0)values[key]=value
      },{reportAllChanges:true})
    }
    window.__hhLocalVitals=()=>({...values})
  })()`})
}

export async function readMobilePage(page,origin){
  assert.match(origin,local)
  assert.equal(new URL(page.url()).origin,origin)
  const summary=await page.evaluate(()=>{
    const resources=performance.getEntriesByType('resource')
    const media=resources.filter(r=>['audio','video'].includes(r.initiatorType)||/\.(mp4|mp3|wav|webm|m4a|ogg|aac|opus)$/i.test(new URL(r.name).pathname))
    const scripts=resources.filter(r=>r.initiatorType==='script')
    const bytes=rows=>rows.reduce((n,r)=>n+r.transferSize,0)
    return {values:window.__hhLocalVitals(),scriptBytes:bytes(scripts),mediaBytes:bytes(media),
      mediaRequests:media.length,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth)}
  })
  // Run axe after sampling. Return rule names and counts only, never the
  // offending HTML, selectors, accessible names or complete result object.
  await page.evaluate(readFileSync(require.resolve('axe-core/axe.min.js'),'utf8'))
  const violations=await page.evaluate(async()=>{
    const result=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},resultTypes:['violations']})
    return result.violations.map(({id,impact,nodes})=>({rule:id,impact,count:nodes.length}))
  })
  const vitals=Object.fromEntries(metrics.map(key=>{
    const v=summary.values[key]
    return [key,Number.isFinite(v)?v:null]
  }))
  return {vitals,scriptBytes:summary.scriptBytes,mediaBytes:summary.mediaBytes,
    mediaRequests:summary.mediaRequests,overflow:summary.overflow,violations}
}
