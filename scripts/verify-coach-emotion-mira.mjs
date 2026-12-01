// Actual existing Mira media, local preview only. No identity, provider, socket,
// generation, production mutation or assumption about physical Safari.
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {createHash} from 'node:crypto'
import {readFile,mkdir,writeFile,mkdtemp} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {resolve,join,extname} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {validateEmotionVideoDocument} from '../lib/coaching/coach-emotion-video-transitions.mjs'
const root=fileURLToPath(new URL('../',import.meta.url)).replace(/\/$/,'')
const require=createRequire(import.meta.url),{chromium}=require(process.env.HH_PLAYWRIGHT_PACKAGE||'playwright')
const output=process.env.HH_EMOTION_QA_OUTPUT?resolve(process.env.HH_EMOTION_QA_OUTPUT):await mkdtemp(join(tmpdir(),'hh-mira-preview-'))
await mkdir(output,{recursive:true})
const document=JSON.parse(await readFile(join(root,'docs/coaching/emotion-mira-two-anchor-v1.json'),'utf8'))
assert.deepEqual(validateEmotionVideoDocument(document,{published:true,technicalPreview:true}),[])
const allow=new Map()
for(const item of [...document.assets,...document.anchors]){
 const path=item.src||item.poster,file=join(root,'public',path),bytes=await readFile(file)
 assert.equal(createHash('sha256').update(bytes).digest('hex'),item.sha256||item.referenceSha256)
 allow.set(path,file)
}
const html=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Mira source preview</title><p>Local candidate preview. No production identity or voice provider.</p><div style="position:relative;width:300px;height:420px"><video muted playsinline style="position:absolute;inset:0;width:100%;height:100%;visibility:hidden"></video><video muted playsinline style="position:absolute;inset:0;width:100%;height:100%;visibility:hidden"></video></div><script type="module">
import {createReactionPlayback} from '/lib/coaching/coach-reaction-playback.mjs';
import {createEmotionPlaybackState} from '/lib/coaching/coach-emotion-video-transitions.mjs';
const candidate=${JSON.stringify(document)};
const release={...candidate,status:'draft',enabled:false,preview:true,mode:'coach',revision:1,sessionId:'mira-source-preview',expiresAt:Date.now()+3600000};
const a0=release.anchors[0];const media={coach:'mira',group:'primary',anchorHash:a0.frameHash,width:a0.width,height:a0.height,blocks:[],emotionRelease:release};
const driver=createEmotionPlaybackState(media,{technicalPreview:true}),events=[],videos=[...window.document.querySelectorAll('video')];
const player=createReactionPlayback({media,videos,emotion:driver,onVisible:(slot,id)=>{videos.forEach((v,i)=>v.style.visibility=i===slot?'visible':'hidden');events.push({id,at:performance.now(),state:driver.snapshot()})},onUnavailable:()=>events.push({error:'unavailable'})});
window.mira={driver,player,events,videos,update:(sequence,emotionId='E02',priority='normal')=>player.update({kind:'speaking',emotionDecision:{schema:'hh.coach.emotion-decision.v1',source:'server_director',personaId:'mira',sessionId:release.sessionId,mode:'coach',sequence,emotionId,intensity:2,priority,explicitPositive:false}},true)};
window.mira.update(1);
</script>`
const requests=[]
const server=createServer(async(req,res)=>{try{
 requests.push({method:req.method,path:req.url})
 if(req.method!=='GET'){res.writeHead(405);res.end();return}
 if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end(html);return}
 const file=allow.get(req.url)||resolve(root,'.'+req.url)
 if(!allow.has(req.url)&&!file.startsWith(root+'/lib/'))throw Error('path')
 const bytes=await readFile(file)
 res.setHeader('Content-Type',({'.mjs':'text/javascript','.js':'text/javascript','.mp4':'video/mp4','.png':'image/png'}[extname(file)]||'application/octet-stream'))
 res.setHeader('Content-Length',bytes.length);res.end(bytes)
}catch{res.writeHead(404);res.end()}})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const origin='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,...(process.env.HH_CHROMIUM_EXECUTABLE?{executablePath:process.env.HH_CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox','--disable-dev-shm-usage']})
const proof={schema:'hh.coach.emotion-video.local-acceptance.v1',releaseId:document.releaseId,scope:'local real-media two-buffer preview',authenticatedProduction:false,physicalSafari:false,errors:[]}
try{
 const context=await browser.newContext({viewport:{width:390,height:844}})
 await context.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort())
 const page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',error=>proof.errors.push(error.message))
 await page.goto(origin+'/')
 await page.waitForFunction(()=>window.mira?.events.some(e=>e.id==='MIR-02-entry:v1'))
 assert.equal((await page.evaluate(()=>mira.driver.snapshot())).currentAnchorId,'mira:primary:A0')
 await page.waitForFunction(()=>mira.driver.snapshot().currentAnchorId==='mira:primary:A1'&&!mira.driver.snapshot().inFlight)
 assert.equal((await page.evaluate(()=>mira.events.filter(e=>e.error))).length,0)
 await page.screenshot({path:join(output,'mira-a1.png')})
 const count=await page.evaluate(()=>mira.events.length)
 await page.evaluate(()=>{mira.update(2);mira.player.update({kind:'speaking'},false);mira.player.update({kind:'speaking'},true)})
 assert.equal((await page.evaluate(()=>mira.events.length)),count,'same cue/visibility must not force a neutral return')
 assert.equal((await page.evaluate(()=>mira.driver.snapshot())).currentAnchorId,'mira:primary:A1')
 // E05 is not an authored Mira take here: recover neutrally on the real RETURN.
 await page.evaluate(()=>mira.update(3,'E05','distress'))
 await page.waitForFunction(()=>mira.events.some(e=>e.id==='MIR-02-return:v1'))
 assert.equal((await page.evaluate(()=>mira.driver.snapshot())).currentAnchorId,'mira:primary:A1')
 await page.waitForFunction(()=>mira.driver.snapshot().currentAnchorId==='mira:primary:A0')
 await page.screenshot({path:join(output,'mira-a0.png')})
 await page.evaluate(()=>mira.update(4,'E00','safety'))
 proof.browser=browser.version();proof.playback=await page.evaluate(()=>({events:mira.events,snapshot:mira.player.snapshot(),layers:mira.videos.length,
  allPaused:mira.videos.every(v=>v.paused),quality:mira.videos.map(v=>({width:v.videoWidth,height:v.videoHeight,dropped:v.getVideoPlaybackQuality().droppedVideoFrames,total:v.getVideoPlaybackQuality().totalVideoFrames,muted:v.muted}))}))
 assert.equal(proof.playback.layers,2);assert.equal(proof.playback.allPaused,true);assert.equal(proof.errors.length,0)
 assert.equal(proof.playback.events.some(e=>e.error),false);assert.ok(requests.every(r=>r.method==='GET'))
 proof.assets=document.assets.map(({videoId,sha256,sourceSha256,frames,width,height,startFrameHash,endFrameHash})=>({videoId,sha256,sourceSha256,frames,width,height,startFrameHash,endFrameHash}))
 proof.requests=requests;proof.result='pass'
 await writeFile(join(output,'proof.json'),JSON.stringify(proof,null,2));console.log(JSON.stringify({result:'pass',output,events:proof.playback.events.map(e=>e.id),errors:proof.errors,quality:proof.playback.quality}))
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));if(proof.result!=='pass')await writeFile(join(output,'proof.json'),JSON.stringify(proof,null,2))}
