// Local, deterministic browser acceptance using existing installed tools.
// It never logs into production or asserts physical Safari/provider delivery.
import {createServer} from 'node:http';
import {readFile,writeFile,stat,mkdir,mkdtemp} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {extname,resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {emotionDocument} from '../tests/helpers/coach-emotion-fixtures.mjs';
import {COACH_EMOTION_DEFINITIONS,COACH_EMOTION_PASSPORTS} from '../lib/coaching/coach-emotion-passports.mjs';
import miraCandidate from '../docs/coaching/emotion-mira-two-anchor-v1.json' with {type:'json'};
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HH_PLAYWRIGHT_PACKAGE||'playwright');
const source=fileURLToPath(new URL('../',import.meta.url)).replace(/\/$/,'');
const base=process.env.HH_EMOTION_QA_OUTPUT?resolve(process.env.HH_EMOTION_QA_OUTPUT):await mkdtemp(join(tmpdir(),'hh-emotion-browser-'));
await mkdir(join(base,'media'),{recursive:true});
const output=join(base,'proof.json'),ffmpeg=process.env.FFMPEG_BIN||require('ffmpeg-static');
// Deterministic native-resolution color fixtures. No generated persona media,
// account, provider request, credential, quota or external network is used.
for(const [name,start,end] of [['neutral','0x354e62','0x354e62'],['hold','0x557758','0x557758'],['entry','0x354e62','0x557758'],['return','0x557758','0x354e62']]){
 const args=['-v','error','-y','-f','lavfi','-i',`color=c=${start}:s=1080x1440:r=24:d=5`];
 if(start!==end)args.push('-f','lavfi','-i',`color=c=${end}:s=1080x1440:r=24:d=5`,'-filter_complex','[0:v][1:v]xfade=transition=fade:duration=1:offset=2,format=yuv420p[v]','-map','[v]');
 args.push('-frames:v','120','-an','-c:v','libx264','-qp','0','-preset','ultrafast','-pix_fmt','yuv420p','-threads','1','-movflags','+faststart',join(base,'media',name+'.mp4'));
 execFileSync(ffmpeg,args,{timeout:20000,maxBuffer:131072});
}
for(const [name,file] of [['a0','neutral'],['a1','hold']])execFileSync(ffmpeg,['-v','error','-y','-i',join(base,'media',file+'.mp4'),'-frames:v','1',join(base,'media',name+'.png')],{timeout:10000,maxBuffer:131072});
await writeFile(join(base,'transpile.cjs'),`const ts=require(${JSON.stringify(require.resolve('typescript'))});module.exports=function(s){return ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:this.resourcePath}).outputText}`);
await writeFile(join(base,'css.cjs'),`module.exports=function(s){const c=[...new Set([...s.matchAll(/\\.([a-zA-Z][a-zA-Z0-9_-]*)/g)].map(m=>m[1]))];return 'const style=document.createElement("style");style.textContent='+JSON.stringify(s)+';document.head.append(style);export default '+JSON.stringify(Object.fromEntries(c.map(k=>[k,k])))+';'};`);
await writeFile(join(base,'entry.jsx'),`import React from 'react';import {createRoot} from 'react-dom/client';import Studio from ${JSON.stringify(join(source,'components/coach-emotion-studio.jsx'))};createRoot(document.getElementById('root')).render(<Studio/>);`);
const webpack=require('next/dist/compiled/webpack/webpack');webpack.init();
await new Promise((resolve,reject)=>webpack.webpack({mode:'development',devtool:false,context:base,entry:'./entry.jsx',output:{path:base,filename:'fixture.js'},
 resolve:{alias:{'@':source},modules:[join(source,'node_modules'),'node_modules'],extensions:['.js','.jsx','.mjs','.json']},
 module:{rules:[{test:/\.jsx$/,use:[join(base,'transpile.cjs')]},{test:/\.module\.css$/,use:[join(base,'css.cjs')]}]},optimization:{minimize:false}},(error,stats)=>error||stats.hasErrors()?reject(error||Error(stats.toString({all:false,errors:true}))):resolve()));

const doc=emotionDocument();
function frame(file,index){return createHash('sha256').update(execFileSync(ffmpeg,['-v','error','-i',file,'-vf',`select=eq(n\\,${index})`,'-frames:v','1','-f','rawvideo','-pix_fmt','yuv420p','pipe:1'],{maxBuffer:5e6})).digest('hex')}
for(const a of doc.anchors){const name=a.code==='A0'?'neutral':'hold';a.frameHash=frame(base+'/media/'+name+'.mp4',0);a.referenceSha256=createHash('sha256').update(await readFile(base+'/media/'+a.code.toLowerCase()+'.png')).digest('hex')}
for(const a of doc.assets){const file=base+'/media/'+a.videoId+'.mp4';a.sha256=createHash('sha256').update(await readFile(file)).digest('hex');a.startFrameHash=frame(file,0);a.endFrameHash=frame(file,119);assert.equal(a.startFrameHash,doc.anchors.find(x=>x.id===a.startAnchorId).frameHash);assert.equal(a.endFrameHash,doc.anchors.find(x=>x.id===a.endAnchorId).frameHash)}
doc.assets[1].safeCutPoints=[{frame:24,anchorId:doc.anchors[0].id,frameHash:doc.anchors[0].frameHash,verified:true}];
const inventory=JSON.parse(await readFile(source+'/lib/coaching/coach-emotion-video-registry.json','utf8'));
// Studio deliberately has no HOLD at A1: its physical-state output must update
// on completion even when the visible layer remains the completed ENTRY.
const previewDocument={...doc,assets:doc.assets.filter(asset=>asset.videoId!=='hold')};
const snapshot={schema:doc.schema,inventory,pilotCandidate:miraCandidate,emotionDefinitions:COACH_EMOTION_DEFINITIONS,emotionPassports:COACH_EMOTION_PASSPORTS,sourceAssets:[],ownerReviews:[],reactionMappings:[],releases:[{release_id:doc.releaseId,persona_id:doc.personaId,camera_group:doc.cameraGroup,revision:1,status:'draft',document:previewDocument}],rollout:[],audit:[],runtimeEnabled:false};
const title='Synthetic private Emotion Studio fixture — no production login or admission';
const html=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title><style>body{margin:0;background:#faf7f0;color:#143d3a;font-family:Arial,sans-serif}main{max-width:1080px;margin:auto;padding:16px;box-sizing:border-box}h1{font-size:22px}small{display:block;line-height:1.5}*{box-sizing:border-box}</style><main><h1>Приёмка My Coach</h1><small>${title}</small><div id="root"></div></main><script src="/fixture.js"></script>`;
const playback=`<!doctype html><meta charset="utf-8"><title>Synthetic two-buffer integration</title><style>video{position:absolute;top:0;left:0;width:300px;height:400px;visibility:hidden}</style><video muted playsinline></video><video muted playsinline></video><script type="module">
import {createReactionPlayback} from '/lib/coaching/coach-reaction-playback.mjs';
import {createEmotionPlaybackState} from '/lib/coaching/coach-emotion-video-transitions.mjs';
const documentData=${JSON.stringify(doc)};
const now=Date.now();const release={...documentData,status:'published',enabled:true,revision:1,mode:'coach',sessionId:'synthetic-browser',expiresAt:now+3600000,rolloutStage:'mira_pilot'};
const first=release.anchors[0],media={coach:'mira',group:'primary',width:1080,height:1440,anchorHash:first.frameHash,blocks:[],emotionRelease:release};
const videos=[...document.querySelectorAll('video')];const driver=createEmotionPlaybackState(media);const events=[];
const player=createReactionPlayback({media,videos,emotion:driver,onVisible:(slot,id)=>{videos.forEach((v,i)=>v.style.visibility=i===slot?'visible':'hidden');events.push({type:'visible',id,at:performance.now(),state:driver.snapshot()})},onUnavailable:()=>events.push({type:'unavailable',state:driver.snapshot()})});
window.fixture={driver,player,videos,events,release,update:(sequence=1,emotionId='E02',priority='normal')=>player.update({kind:'speaking',emotionDecision:{schema:'hh.coach.emotion-decision.v1',source:'server_director',personaId:'mira',sessionId:release.sessionId,mode:'coach',sequence,emotionId,intensity:1,priority,explicitPositive:false}},true)};
window.fixture.update();
</script>`;
const requests=[];
const server=createServer(async(req,res)=>{try{
 requests.push({method:req.method,path:req.url});
 if(req.method!=='GET'){res.writeHead(405);res.end();return;}
 if(req.url==='/api/admin/coaching-emotion'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(snapshot));return;}
 if(req.url==='/admin/coaching-quality'||req.url==='/playback'){res.setHeader('Content-Type','text/html');res.end(req.url==='/playback'?playback:html);return;}
 let file=req.url==='/fixture.js'?base+'/fixture.js':req.url.startsWith('/images/holistic-house/my-coach-motion/emotion-test/')?base+'/media/'+req.url.split('/').at(-1):resolve(source,'.'+req.url);
 if(!file.startsWith(source+'/lib/')&&!file.startsWith(base+'/'))throw Error('refused path');
 const info=await stat(file);const body=await readFile(file);res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.mp4':'video/mp4','.png':'image/png'}[extname(file)]||'application/octet-stream'));res.setHeader('Content-Length',info.size);res.end(body);
 }catch{res.writeHead(404);res.end()}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({...(process.env.HH_CHROMIUM_EXECUTABLE?{executablePath:process.env.HH_CHROMIUM_EXECUTABLE}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const proof={fixture:true,productionAuthentication:false,physicalSafari:false,media:{width:1080,height:1440,fps:24,frames:120,audioTracks:0},screens:[],playback:{},errors:[]};
try{
 const context=await browser.newContext({viewport:{width:390,height:844}});
 await context.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());
 const page=await context.newPage();page.setDefaultTimeout(8000);page.on('pageerror',error=>proof.errors.push(error.message));
 await page.goto(origin+'/admin/coaching-quality');await page.locator('[data-coach-emotion-studio]').waitFor();await page.getByText('43 исходника',{exact:false}).waitFor();
 await page.getByRole('button',{name:'Подготовить черновик пилота Миры',exact:true}).waitFor();
 await page.getByText('Восемь визуальных назначений персонажа',{exact:true}).click();
 assert.equal(await page.locator('details ul li').count(),8);
 await page.getByLabel('Версия',{exact:true}).selectOption(doc.releaseId);
 assert.ok((await page.locator('textarea').inputValue()).length>1000);
 await page.locator('textarea').scrollIntoViewIfNeeded();
 await page.screenshot({path:base+'/studio-editor-390.png'});
 await page.getByRole('button',{name:'Следующее движение',exact:true}).click();
 await page.waitForFunction(()=>[...document.querySelectorAll('[data-emotion-preview-layer]')].some(v=>v.currentTime>.2&&v.style.visibility==='visible'));
 const initial=await page.locator('output').textContent();assert.match(initial,/mira:primary:A0/);
 await page.waitForFunction(()=>document.querySelector('output')?.textContent.includes('mira:primary:A1'),null,{timeout:9000});
 assert.match(await page.locator('output').textContent(),/удержание/);
 assert.ok(await page.locator('[data-emotion-preview-layer]').evaluateAll(v=>v.some(x=>x.style.visibility==='visible'&&x.currentSrc.endsWith('/entry.mp4')&&x.ended)));
 proof.studioPhysicalCompletionWithoutHold=true;
 await page.getByRole('button',{name:'Пауза',exact:true}).click();
 assert.ok(await page.locator('[data-emotion-preview-layer]').evaluateAll(v=>v.every(x=>x.paused)));
 await page.getByRole('button',{name:'Резерв',exact:true}).click();
 assert.equal(await page.locator('.inventory li').count(),0);
 await page.getByLabel('Персонаж',{exact:true}).selectOption('max');
 assert.equal(await page.locator('.inventory li').count(),inventory.assets.filter(a=>a.runtimeCharacterId==='max'&&a.libraryTier==='reserve').length);
 for(const width of [320,390,430,1100]){
  await page.setViewportSize({width,height:844});
  const geometry=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,minButtons:Math.min(...[...document.querySelectorAll('button')].map(b=>b.getBoundingClientRect().height))}));
  assert.ok(geometry.scroll<=width,JSON.stringify(geometry));assert.ok(geometry.minButtons>=44);
  await page.screenshot({path:base+'/studio-'+width+'.png',fullPage:true});proof.screens.push(geometry);
 }
 await page.goto(origin+'/playback');
 try{await page.waitForFunction(()=>window.fixture?.events.some(e=>e.id==='entry'))}catch(error){
  console.log('PLAYBACK_DIAGNOSTIC',JSON.stringify(await page.evaluate(()=>({fixture:Boolean(window.fixture),driver:Boolean(window.fixture?.driver),snapshot:window.fixture?.player.snapshot(),events:window.fixture?.events,videos:[...document.querySelectorAll('video')].map(v=>({src:v.currentSrc,ready:v.readyState,width:v.videoWidth,height:v.videoHeight,duration:v.duration,paused:v.paused,error:v.error?.code}))}))));
  console.log('REQUESTS',JSON.stringify(requests));throw error;
 }
 const start=await page.evaluate(()=>window.fixture.player.snapshot());assert.equal(start.emotion.currentAnchorId,'mira:primary:A0');
 await page.evaluate(()=>window.fixture.player.update({kind:'speaking'},false));
 const paused=await page.evaluate(()=>({time:fixture.videos[0].currentTime,state:fixture.player.snapshot(),paused:fixture.videos[0].paused}));assert.ok(paused.paused);assert.equal(paused.state.emotion.currentAnchorId,'mira:primary:A0');
 await page.evaluate(()=>window.fixture.player.update({kind:'speaking'},true));
 await page.waitForFunction(()=>window.fixture.events.some(e=>e.id==='hold'),null,{timeout:9000});
 const held=await page.evaluate(()=>window.fixture.player.snapshot());assert.equal(held.emotion.currentAnchorId,'mira:primary:A1');
 await page.evaluate(()=>window.fixture.update(2,'E05','distress'));
 await page.waitForFunction(()=>window.fixture.events.some(e=>e.id==='return'),null,{timeout:9000});
 const returning=await page.evaluate(()=>window.fixture.player.snapshot());assert.equal(returning.emotion.currentAnchorId,'mira:primary:A1');
 await page.waitForFunction(()=>window.fixture.player.snapshot().emotion.currentAnchorId==='mira:primary:A0',null,{timeout:9000});
 await page.evaluate(()=>window.fixture.update(3,'E00','safety'));
 proof.playback=await page.evaluate(()=>({events:fixture.events,final:fixture.player.snapshot(),paused:fixture.videos.every(v=>v.paused),layers:fixture.videos.length,qualities:fixture.videos.map(v=>({width:v.videoWidth,height:v.videoHeight,muted:v.muted,dropped:v.getVideoPlaybackQuality().droppedVideoFrames,total:v.getVideoPlaybackQuality().totalVideoFrames}))}));
 assert.ok(proof.playback.paused);assert.equal(proof.playback.layers,2);assert.equal(proof.errors.length,0);
 assert.ok(requests.every(r=>r.method==='GET'));proof.requests=requests;proof.result='pass';
 await writeFile(output,JSON.stringify(proof,null,2));console.log(JSON.stringify({result:'pass',output,screens:proof.screens,playbackEvents:proof.playback.events.map(e=>({id:e.id,anchor:e.state.currentAnchorId})),errors:proof.errors,requests:requests.length}));
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));if(proof.result!=='pass')await writeFile(output,JSON.stringify(proof,null,2));}
