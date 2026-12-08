/* Local browser acceptance using a synthetic NDJSON stream. Run in a browser
 * test environment with Playwright, WebKit and the project dependencies. */
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {webkit, devices} from 'playwright'
import ts from 'typescript'
import nextWebpack from 'next/dist/compiled/webpack/webpack.js'
import {ACQUAINTANCE_STAGES} from '../lib/coaching/coach-acquaintance.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const locales = {en:'Voice test complete', ru:'Голосовая проверка завершена', es:'Prueba de voz completada'}
const coaches = ['mira', 'max', 'sofia', 'alex', 'merlin', 'harry', 'genie', 'caesar']
const stages = ACQUAINTANCE_STAGES.map(stage=>stage.id)

async function bundle(dir) {
  const source = await fs.readFile(path.join(root, 'components/app/my-coach-acquaintance-free-pilot.jsx'), 'utf8')
  const compiled = ts.transpileModule(source, {compilerOptions:{
    jsx:ts.JsxEmit.ReactJSX, target:ts.ScriptTarget.ES2022, module:ts.ModuleKind.ESNext
  }})
  await fs.writeFile(path.join(dir, 'component.js'), compiled.outputText)
  await fs.writeFile(path.join(dir, 'entry.js'), `
    import React from 'react'
    import {createRoot} from 'react-dom/client'
    import Pilot from './component.js'
    const params = new URLSearchParams(location.search)
    window.previews = []
    createRoot(document.getElementById('root')).render(React.createElement(Pilot, {
      locale:params.get('locale'), personaId:params.get('coach'), accountId:'fixture-staff',
      muted:false, onPreview:preview=>window.previews.push(preview)
    }))
  `)
  nextWebpack.init()
  const compiler = nextWebpack.webpack({
    mode:'production', entry:path.join(dir, 'entry.js'), output:{path:dir,filename:'bundle.js'},
    resolve:{alias:{'@':root},modules:[path.join(root,'node_modules')]}, optimization:{minimize:false}
  })
  try {
    await new Promise((resolve,reject)=>compiler.run((err,stats)=>{
      if(err || stats.hasErrors()) reject(err || Error(stats.toString({errors:true,warnings:false})))
      else resolve()
    }))
  } finally { await new Promise(resolve=>compiler.close(resolve)) }
  return fs.readFile(path.join(dir,'bundle.js'))
}

async function main() {
  const dir=await fs.mkdtemp(path.join(os.tmpdir(), 'hh-free-pilot-browser-'))
  let server, browser
  try {
    const js=await bundle(dir)
    const pcm=Buffer.alloc(2400*2)
    for (let i=0;i<2400;i++) pcm.writeInt16LE(Math.trunc(1200*Math.sin(i*2*Math.PI*440/24000)),i*2)
    let mode='success'
    const requests=[],errors=[]
    server=http.createServer(async(req,res)=>{
      const pathname=new URL(req.url,'http://localhost').pathname
      if(pathname==='/') {res.setHeader('Content-Type','text/html; charset=utf-8');res.end('<meta charset="utf-8"><meta name="viewport" content="width=device-width"><div id="root"></div><script src="/bundle.js"></script>');return}
      if(pathname==='/bundle.js') {res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(js);return}
      if(pathname!=='/api/app/my-coach/acquaintance/free-pilot' || req.method!=='POST') {res.writeHead(404).end();return}
      const chunks=[];for await(const chunk of req)chunks.push(chunk)
      requests.push({body:JSON.parse(Buffer.concat(chunks)),account:req.headers['x-hh-account-id']})
      if(mode==='quota') {res.writeHead(429).end();return}
      if(mode==='unavailable') {res.writeHead(503).end();return}
      res.writeHead(200, {'Content-Type':'application/x-ndjson','Cache-Control':'no-store'})
      const write=event=>res.write(JSON.stringify(event)+'\n')
      write({type:'started',remainingMs:180000})
      if(mode==='stop') return
      const receipt = {model:'gemini-3.1-flash-live-preview',resumed:true,
        stages:stages.map(stageId=>({stageId,latencyMs:70,outputBytes:pcm.length,interrupted:stageId==='support'}))}
      for(const stageId of stages) {
        if(mode==='skip' && stageId==='continuity') continue
        write({type:'stage',stageId})
        const audio = {type:'audio',stageId,audio:{mimeType:'audio/pcm;rate=24000',data:pcm.toString('base64')}}
        if(stageId==='support' && mode!=='no-interruption') {
          write(audio)
          write({type:'interrupted',stageId})
        }
        if(mode!=='no-audio' || stageId!=='review') write(audio)
        const turn = {type:'turn',stageId,inputTranscript:'Sample '+stageId,outputTranscript:'Reply '+stageId}
        if(mode==='missing-input' && stageId==='review') delete turn.inputTranscript
        write(turn)
        if(mode==='duplicate-turn' && stageId==='contact') write(turn)
      }
      if(mode==='forged-bytes') receipt.stages[0].outputBytes += 4
      if(mode==='missing-receipt-stage') receipt.stages.pop()
      if(mode==='wrong-order') receipt.stages.reverse()
      if(mode==='no-resume') receipt.resumed = false
      if(mode==='unknown-model') receipt.model = 'wrong-model'
      if(mode==='negative-latency') receipt.stages[0].latencyMs = -1
      if(mode!=='eof') write({type:'complete', receipt:mode==='no-receipt'?undefined:receipt})
      res.end()
    })
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
    browser=await webkit.launch({executablePath:webkit.executablePath()})
    const page=await browser.newPage({...devices['iPhone 13']})
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(()=>{
      if(navigator.mediaDevices) navigator.mediaDevices.getUserMedia=()=>{
        throw Error('Unexpected microphone access in synthetic fixture')
      }
    })
    const origin='http://127.0.0.1:'+server.address().port
    async function open(locale,coach) {
      await page.goto(origin+'/?locale='+locale+'&coach='+coach)
      await page.getByRole('button').click()
    }
    for(const [locale,done] of Object.entries(locales)) {
      for(const coach of coaches) {
        await open(locale,coach)
        await page.getByText(done,{exact:true}).waitFor({timeout:10000})
        await page.waitForFunction(()=>window.previews.at(-1)?.busy===false)
        const {activeStages,last,overflow} = await page.evaluate(()=>({
          activeStages:[...new Set(window.previews.map(v=>v.protocol?.activeStageId).filter(Boolean))],
          last:window.previews.at(-1),overflow:document.documentElement.scrollWidth>innerWidth
        }))
        assert.deepEqual(activeStages,stages);assert.equal(last.turns.length,12)
        const receipt=JSON.parse(await page.locator('details pre').textContent())
        assert.deepEqual(receipt.stages.map(stage=>stage.stageId),stages)
        assert.equal(receipt.resumed,true);assert.equal(receipt.model,'gemini-3.1-flash-live-preview')
        assert.equal(last.locale,locale);assert.equal(last.personaId,coach);assert.equal(overflow,false)
        assert.deepEqual(requests.at(-1),{account:'fixture-staff',body:{locale,personaId:coach,syntheticAudioConsent:true}})
      }
    }
    const unavailable='Voice test unavailable. You can start in text.'
    const incomplete=['skip','no-interruption','no-audio','missing-input','duplicate-turn','forged-bytes',
      'missing-receipt-stage','wrong-order','no-resume','unknown-model','negative-latency','eof','no-receipt']
    for(const [failure,expected] of [...incomplete.map(mode=>[mode,unavailable]),['quota','The free voice limit was reached. You can start in text.'],
      ['unavailable','Voice test unavailable. You can start in text.'],['stop','Test stopped']]) {
      mode=failure
      await open('en','mira')
      if(mode==='stop') {
        await page.getByRole('button',{name:'Stop test'}).click()
      }
      await page.getByText(expected,{exact:true}).waitFor({timeout:5000})
      assert.equal(await page.locator('details pre').count(),0)
      await page.waitForFunction(()=>window.previews.at(-1)?.busy===false)
    }
    assert.deepEqual(errors,[])
    console.log('Mobile WebKit '+browser.version()+' passed 24 component runs, 13 invalid stream/receipt cases and quota, unavailable, cancellation. Simulated transport and PCM only.')
  } finally {
    await browser?.close()
    server?.closeAllConnections()
    if(server?.listening) await new Promise(resolve=>server.close(resolve))
    await fs.rm(dir,{recursive:true,force:true})
  }
}
main().catch(error=>{console.error(error);process.exitCode=1})
