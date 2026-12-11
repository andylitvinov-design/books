#!/usr/bin/env node
// Public-only time-to-first-byte measurement; does not request private URLs,
// send cookies, assert a made-up speed target or equate TTFB with Core Web Vitals.
// Usage: node scripts/measure-hh-public-ttfb.mjs https://holistichouse.vercel.app
import { performance } from 'node:perf_hooks';
import { analyzePublicHtmlPayload } from './hh-public-html-metrics.mjs';

// One explicit read-only diagnostic mode; standard public TTFB path unchanged.
if (['--live-first-load','--live-first-load-ui','--live-first-load-order','--live-first-load-pair'].includes(process.argv[2])) {
  const pairMode=process.argv[2]==='--live-first-load-pair';
  const uiMode=process.argv[2]==='--live-first-load-ui';
  const orderMode=process.argv[2]==='--live-first-load-order';
  const {spawnSync} = await import('node:child_process');
  const fs = await import('node:fs');
  const {join} = await import('node:path');
  const {tmpdir} = await import('node:os');
  const origin = 'https://holistichouse.vercel.app';
  const page = origin + '/en/my-coach';
  const output = 'artifacts/hh-live-first-load';
  fs.mkdirSync(output, {recursive:true});
  const temp = fs.mkdtempSync(join(tmpdir(), 'hh-live-audit-'));
  const results = {capturedAtUtc:new Date().toISOString(), page, requests:{}, psi:[]};
  const request = (name, url, {accept='text/html', follow=false, maxTime=25} = {}) => {
    const bodyPath = join(temp,name+'.body'), headerPath = join(temp,name+'.headers');
    const args = ['-q','-sS','--compressed','--connect-timeout','8','--max-time',String(maxTime),
      '--proto','=https','--proto-redir','=https','--max-redirs','1',
      '-H','Accept: '+accept,'-D',headerPath,'-o',bodyPath,'-w','%{json}'];
    if (follow) args.push('-L');
    args.push(url);
    const r = spawnSync('curl',args,{encoding:'utf8',timeout:(maxTime+5)*1000,maxBuffer:1024*1024});
    let m={};try{m=JSON.parse(r.stdout||'{}')}catch{}
    const info={exitCode:r.status,error:r.error?.message||r.stderr?.trim()||null,
      status:m.http_code??null,finalUrl:m.url_effective??null,
      ttfbSec:m.time_starttransfer??null,totalSec:m.time_total??null,
      redirectSec:m.time_redirect??null,redirectCount:m.num_redirects??null,
      transferredBodyBytes:m.size_download??null};
    if(r.status===0){
      try{info.decodedBodyBytes=fs.statSync(bodyPath).size}catch{}
      try{
        const last=fs.readFileSync(headerPath,'utf8').trim().split(/\r?\n\r?\n/).at(-1)||'';
        for(const key of ['x-vercel-cache','x-hh-public-html','cache-control','content-type','content-encoding','age','location']){
          const line=last.split(/\r?\n/).find(v=>v.toLowerCase().startsWith(key+':'));
          if(line)info[key]=line.slice(key.length+1).trim();
        }
        info.setCookiePresent=/^set-cookie:/im.test(last);
      }catch{}
    }
    results.requests[name]=info;
    console.log('HH_LIVE_CURL',name,JSON.stringify(info));
    return {info,bodyPath};
  };
  const readJSON=req=>{
    if(req.info.exitCode!==0||req.info.status!==200)return null;
    try{return JSON.parse(fs.readFileSync(req.bodyPath,'utf8'))}catch{return null}
  };
  const release=label=>readJSON(request(label,origin+'/api/public/release-evidence',{accept:'application/json'}));
  try{
    results.releaseBefore=release('release-before');
    // Measure the entry redirect itself as well as complete navigation.
    request('root-redirect',origin+'/');
    for(let i=1;i<=2;i++){
      request('root-'+i,origin+'/',{follow:true});
      request('canonical-'+i,page);
    }
    for(const [name,path] of [
      ['initial-portrait','/images/holistic-house/my-coach-motion/mira-natural-calm-v2.webp'],
      ['contact-portrait','/images/holistic-house/portrait-static/mira-contact-768-ead394491a96.webp']]){
      request(name,origin+path,{accept:'image/webp'});
    }
    if(orderMode){
      try{
        const {measureLiveResourceOrder}=await import('./measure-hh-public-psi-ui.mjs');
        results.liveResourceOrder=await measureLiveResourceOrder(output);
      }catch(e){results.liveResourceOrder={error:String(e?.message||e).slice(0,1200)}}
      results.psi=[{source:'not-run',error:'Official PSI API quota exhausted and public PSI UI previously unable to resolve target; no retry in diagnostic A/B'}];
    }else if(uiMode){
      try{
        const {measurePublicPsiUi}=await import('./measure-hh-public-psi-ui.mjs');
        const observation=await measurePublicPsiUi(output);
        results.psi=observation.psi;
        results.liveBrowserDiagnostic=observation.network;
      }catch(e){results.psi=[{source:'official-public-psi-ui',error:String(e?.message||e).slice(0,1200)}]}
    }else for(let i=1;i<=2;i++){
      const url=new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
      url.searchParams.set('url',page);
      url.searchParams.set('strategy','mobile');
      url.searchParams.set('category','performance');
      const req=request('psi-'+i,url.href,{accept:'application/json',maxTime:100});
      const report=readJSON(req),lhr=report?.lighthouseResult,a=lhr?.audits||{};
      if(!lhr){
        let detail=null;
        try{detail=JSON.parse(fs.readFileSync(req.bodyPath,'utf8'))?.error?.message}catch{}
        results.psi.push({run:i,status:req.info.status,error:detail||req.info.error||'No valid Lighthouse result'});
        if(req.info.status===429)break;
        continue;
      }
      // Public Google lab report only; never upload raw response headers or cookies.
      fs.writeFileSync(join(output,'psi-'+i+'.json'),JSON.stringify(report));
      const metrics={run:i,fetchTime:lhr.fetchTime,requestedUrl:lhr.requestedUrl,
        finalUrl:lhr.finalDisplayedUrl||lhr.finalUrl,formFactor:lhr.configSettings?.formFactor||null,
        performance:typeof lhr.categories?.performance?.score==='number'?lhr.categories.performance.score*100:null,
        lcpMs:a['largest-contentful-paint']?.numericValue??null,fcpMs:a['first-contentful-paint']?.numericValue??null,
        tbtMs:a['total-blocking-time']?.numericValue??null,cls:a['cumulative-layout-shift']?.numericValue??null,
        speedIndexMs:a['speed-index']?.numericValue??null,
        lcpDetails:a['lcp-breakdown-insight']?.details||a['largest-contentful-paint-element']?.details||null,
        lcpDiscovery:a['lcp-discovery-insight']?.details||null,
        networkRequests:a['network-requests']?.details?.items||[]};
      results.psi.push(metrics);
      const {networkRequests,lcpDetails,lcpDiscovery,...short}=metrics;
      console.log('HH_LIVE_PSI',JSON.stringify(short));
    }
    if(pairMode){
      try{
        const {measureLiveDocumentPair}=await import('./measure-hh-public-psi-ui.mjs');
        results.liveDocumentPair=await measureLiveDocumentPair(output);
      }catch(e){results.liveDocumentPair={error:String(e?.message||e).slice(0,1200)}}
    }
    results.releaseAfter=release('release-after');
    const first=results.releaseBefore,last=results.releaseAfter;
    results.releasePinned=Boolean(first?.available&&last?.available&&first.environment==='production'&&last.environment==='production'&&first.branch==='codex/public-book-library'&&first.project_id==='prj_4jAwcx6lrKyUKZ3R9vgC5xwwyC0b'&&first.sha&&first.deployment_id&&first.sha===last.sha&&first.deployment_id===last.deployment_id);
    const validPsi=uiMode?results.psi.length===2&&results.psi.every(v=>v.reportVerified===true&&v.formFactor==='mobile'&&v.requestedUrl===page&&Number.isFinite(v.performance)&&Number.isFinite(v.lcpMs)&&v.fresh===true)&&results.psi[0].reportUrl!==results.psi[1].reportUrl&&results.psi[0].fetchTime!==results.psi[1].fetchTime:(results.psi.length===2&&results.psi.every(v=>v.formFactor==='mobile'&&v.requestedUrl===page&&v.finalUrl===page&&Number.isFinite(v.performance)&&Number.isFinite(v.lcpMs)&&v.fetchTime&&Date.parse(v.fetchTime)>=Date.parse(results.capturedAtUtc)-60000)&&results.psi[0].fetchTime!==results.psi[1].fetchTime);
    const docs=[1,2].every(i=>['root-','canonical-'].every(k=>results.requests[k+i].exitCode===0&&results.requests[k+i].status===200&&results.requests[k+i].finalUrl===page));
    results.liveBaselineAvailable=results.releasePinned&&validPsi&&docs;
    results.lcpGoalMet=results.liveBaselineAvailable&&results.psi.every(v=>v.lcpMs<2500&&v.performance>=90);
    results.repeatCacheHit=docs&&results.requests['canonical-2']['x-vercel-cache']==='HIT';
    results.portraitAssetsUnder100KiB=['initial-portrait','contact-portrait'].every(k=>results.requests[k].status===200&&results.requests[k].exitCode===0&&Number.isFinite(results.requests[k].decodedBodyBytes)&&results.requests[k].decodedBodyBytes<102400);
    // Asset sizes do not alone prove that either image was the actual LCP node.
    results.physicalIPhoneVerified=false;results.pixelParityVerified=false;
    fs.writeFileSync(join(output,'summary.json'),JSON.stringify(results,null,2)+'\n');
    console.log('HH_LIVE_BASELINE',JSON.stringify({
      releaseBefore:results.releaseBefore,releaseAfter:results.releaseAfter,
      liveBaselineAvailable:results.liveBaselineAvailable,releasePinned:results.releasePinned,
      lcpGoalMet:results.lcpGoalMet,repeatCacheHit:results.repeatCacheHit,
      portraitAssetsUnder100KiB:results.portraitAssetsUnder100KiB,
      physicalIPhoneVerified:false,pixelParityVerified:false,
      psi:results.psi.map(({networkRequests,lcpDetails,lcpDiscovery,...r})=>r)
    }));
    if(!results.liveBaselineAvailable)process.exitCode=2;
  }finally{fs.rmSync(temp,{recursive:true,force:true})}
  process.exit(process.exitCode??0);
}

const base = new URL(process.argv[2] || 'https://holistichouse.vercel.app');
if (!['https:', 'http:'].includes(base.protocol) || base.username || base.password) {
  throw new Error('Provide an HTTP(S) public site origin');
}

const samples = Number(process.env.TTFB_SAMPLES || '7');
if (!Number.isSafeInteger(samples) || samples < 3 || samples > 20) {
  throw new Error('TTFB_SAMPLES must be an integer from 3 to 20');
}
const htmlWarnBytes = 1024 * Number(process.env.HH_HTML_WARN_KIB || '120');
const inlineWarnBytes = 1024 * Number(process.env.HH_INLINE_WARN_KIB || '60');
if (![htmlWarnBytes, inlineWarnBytes].every(v => Number.isSafeInteger(v) && v > 0)) {
  throw new Error('HTML size warning budgets must be positive whole KiB values');
}
const median = values => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

// Measure each public entry, including the exact approved same-origin My Coach redirect.
// Keep legacy production measurable until the batched release is live; reject other redirects.
for (const suffix of ['/', '/ru', '/es']) {
  const url = new URL(suffix, base);
  const measurements = [];
  for (let i = 0; i < samples; i++) {
    const start = performance.now();
    const request = target => fetch(target, {
      headers: { accept: 'text/html', 'user-agent': 'HolisticHouse-TTFB-Audit/1.0' },
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    });
    let response = await request(url);
    const entryStatus = response.status;
    let canonical = url;
    if ([307, 308].includes(entryStatus)) {
      const expected = new URL((suffix === '/' ? '/en' : suffix) + '/my-coach', base);
      const location = response.headers.get('location');
      if (!location || new URL(location, url).href !== expected.href) {
        throw new Error(`Unexpected public entry redirect ${url.pathname}: ${location}`);
      }
      await response.body?.cancel();
      canonical = expected;
      response = await request(canonical);
    }
    const ttfbMs = Math.round(performance.now() - start);
    const htmlPayload = analyzePublicHtmlPayload(await response.text());
    if (response.status !== 200) throw new Error(`Canonical public page ${url.pathname} returned HTTP ${response.status}`);
    measurements.push({
      ttfbMs, entryStatus, canonicalPage: canonical.href,
      vercelCache: response.headers.get('x-vercel-cache') ?? 'unknown',
      cacheControl: response.headers.get('cache-control') ?? 'unspecified',
      ...htmlPayload,
    });
  }
  const warm = measurements.slice(1).map(v => v.ttfbMs);
  const warmedHtml = measurements.slice(1).map(v => v.decodedHtmlBytes);
  const warmedInline = measurements.slice(1).map(v => v.inlineScriptBytes);
  const warmedRsc = measurements.slice(1).map(v => v.rscInlineBytes);
  const warmedFlight = measurements.slice(1).map(v => v.decodedFlightBytes);
  const warmedHtmlWithoutInlineScripts = measurements.slice(1).map(v => v.htmlExcludingInlineScriptBodiesBytes);
  const medianHtmlBytes = Math.round(median(warmedHtml));
  const medianInlineBytes = Math.round(median(warmedInline));
  const medianRscBytes = Math.round(median(warmedRsc));
  const medianFlightBytes = Math.round(median(warmedFlight));
  const medianMarkupBytes = Math.round(median(warmedHtmlWithoutInlineScripts));
  const warmMeasurements = measurements.slice(1);
  const medianRscMarkerOnlyBytes = Object.fromEntries(
    Object.keys(warmMeasurements[0].rscMarkerOnlyBytes).map(marker => [
      marker,
      Math.round(median(warmMeasurements.map(v => v.rscMarkerOnlyBytes[marker]))),
    ]),
  );
  const medianRscMultiMarkerBytes = Math.round(median(warmMeasurements.map(v => v.rscMultiMarkerBytes)));
  const medianRscUnclassifiedFlightBytes = Math.round(median(warmMeasurements.map(v => v.rscUnclassifiedFlightBytes)));
  const budgetWarnings = [];
  if (medianHtmlBytes > htmlWarnBytes) budgetWarnings.push(`decoded HTML above ${htmlWarnBytes} bytes`);
  if (medianInlineBytes > inlineWarnBytes) budgetWarnings.push(`inline scripts above ${inlineWarnBytes} bytes`);
  if (process.env.GITHUB_ACTIONS === 'true') {
    for (const warning of budgetWarnings) console.error(`::warning title=Public HTML payload::${url.pathname}: ${warning}`);
  }
  console.log(JSON.stringify({
    page: url.toString(), canonicalPage: measurements[0].canonicalPage,
    entryStatus: measurements[0].entryStatus, capturedAtUtc: new Date().toISOString(),
    firstRequestTtfbMs: measurements[0].ttfbMs,
    warmTtfbMedianMs: Math.round(median(warm)),
    warmTtfbMaximumMs: Math.max(...warm),
    medianDecodedHtmlBytes: medianHtmlBytes,
    medianInlineScriptBytes: medianInlineBytes,
    medianRscInlineBytes: medianRscBytes,
    medianDecodedFlightBytes: medianFlightBytes,
    medianFlightEncodingOverheadBytes: medianRscBytes - medianFlightBytes,
    rscScriptSizeBands: measurements[measurements.length - 1].rscSizeBands,
    medianRscMarkerOnlyBytes,
    medianRscMultiMarkerBytes,
    medianRscUnclassifiedFlightBytes,
    rscLargestFlightChunksLastSample: measurements[measurements.length - 1].rscLargestFlightChunks,
    flightChunksParsed: measurements[measurements.length - 1].parsedFlightChunks,
    medianHtmlExcludingInlineScriptBodiesBytes: medianMarkupBytes,
    medianRscHtmlSharePct: Math.round((medianRscBytes / medianHtmlBytes) * 1000) / 10,
    htmlWarnBytes, inlineWarnBytes, budgetWarnings,
    samples: measurements,
    note: 'TTFB is time to final document headers, including the approved entry redirect when present. HTML size is decoded UTF-8, not compressed transfer bytes. Next RSC scripts include JavaScript escaping/overhead; decoded Flight counts only confidently parsed [1, string] chunks, and is not a full semantic component attribution. Public marker buckets are heuristic: a chunk with multiple markers is counted as mixed; chunks without markers are unattributed. No Flight content is logged. Not a browser LCP measurement.',
  }, null, 2));
}
