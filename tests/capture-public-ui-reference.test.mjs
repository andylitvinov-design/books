import test from 'node:test'
import assert from 'node:assert/strict'
import {parseCaptureArgs} from '../scripts/capture-public-ui-reference.mjs'

test('public capture defaults to safe guest-only loopback Practice and a reproducible viewport',()=>{
  const p=parseCaptureArgs([])
  assert.equal(p.route,'/ru/practice')
  assert.equal(p.width,390)
  assert.equal(p.height,844)
  assert.equal(p.origin,'http://127.0.0.1:3119')
  assert.equal(p.browser,'chromium')
})

test('capturing a legitimate public EN/RU/ES route uses known canonical/loopback origins',()=>{
  const p=parseCaptureArgs(['--origin=https://holistichouse.vercel.app','--route=/en/holistic-support/mobile','--width=430','--browser=webkit'])
  assert.equal(p.origin,'https://holistichouse.vercel.app')
  assert.equal(p.route,'/en/holistic-support/mobile')
  assert.equal(p.width,430)
  assert.equal(p.browser,'webkit')
})

test('never capture private reports, client accounts, auth/checkout or signed-in query tokens',()=>{
  for(const route of [
    '/ru/app/practice','/en/client','/en/admin','/ru/api/app/auth',
    '/es/checkout','/en/account','/ru/practice?ready=service','/ru/practice#private',
    '/ru/%2e%2e/admin','//other.site/ru/practice','/ru\\app\\private'
  ]) assert.throws(()=>parseCaptureArgs(['--route',route]),/routes|tokens|paths|forbidden/,route)
  for(const origin of ['https://not-our-site.example','http://holistichouse.vercel.app','https://holistichouse.vercel.app.evil.org']){
    assert.throws(()=>parseCaptureArgs(['--origin',origin]),/canonical public Holistic House/,origin)
  }
})

test('rejects unsupported browser engines and invalid screenshot sizes',()=>{
  assert.throws(()=>parseCaptureArgs(['--browser=firefox']),/chromium or webkit/)
  assert.throws(()=>parseCaptureArgs(['--width=200']),/supported/)
  assert.throws(()=>parseCaptureArgs(['--height=99999']),/supported/)
})

test('build stylesheet evidence detects cached HTML or network failure without capturing URL data',async()=>{
  const {buildStylesheetFailure}=await import('../scripts/capture-public-ui-reference.mjs');
  const base={origin:'https://holistichouse.vercel.app',url:'https://holistichouse.vercel.app/_next/static/css/a.css?dpl=synthetic',resourceType:'stylesheet'};
  assert.equal(buildStylesheetFailure({...base,status:200,contentType:'text/html'}),'BUILD_STYLESHEET_MIME');
  assert.equal(buildStylesheetFailure({...base,status:404,contentType:'text/html'}),'BUILD_STYLESHEET_HTTP');
  assert.equal(buildStylesheetFailure({...base,failed:true}),'BUILD_STYLESHEET_REQUEST_FAILED');
  assert.equal(buildStylesheetFailure({...base,status:200,contentType:'text/css; charset=utf-8'}),null);
  assert.equal(buildStylesheetFailure({...base,status:304}),null);
  assert.equal(buildStylesheetFailure({...base,status:302}),null);
  assert.equal(buildStylesheetFailure({...base,url:'https://other.example/_next/static/css/a.css',status:404}),null);
  assert.equal(buildStylesheetFailure({...base,resourceType:'fetch',status:404}),null);
  assert.equal(buildStylesheetFailure({...base,url:base.origin+'/api/private',failed:true}),null);
});

test('guest capture records stylesheet response and failed-request evidence in the snapshot (mock browser)',async()=>{
  const {capturePublicPage}=await import('../scripts/capture-public-ui-reference.mjs');
  const {mkdtemp,writeFile,readFile,rm}=await import('node:fs/promises');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const dir=await mkdtemp(join(tmpdir(),'hh-css-evidence-'));
  const previous=process.env.HH_PLAYWRIGHT_PACKAGE;
  try{
    const fixture=join(dir,'fake-playwright.cjs');
    await writeFile(fixture,`
      const events={};
      const url='https://holistichouse.vercel.app/_next/static/css/a.css?dpl=synthetic-secret';
      const page={
        on:(name,fn)=>{events[name]=fn},
        goto:async()=>{
          events.response?.({url:()=>url,request:()=>({resourceType:()=> 'stylesheet'}),
            headers:()=>({'content-type':'text/html'}),status:()=>200});
          events.requestfailed?.({url:()=>url,resourceType:()=> 'stylesheet'});
          return {status:()=>200};
        },
        url:()=> 'https://holistichouse.vercel.app/ru/practice',
        evaluate:async()=>({pathname:'/ru/practice',viewport:{width:390,height:844,scrollWidth:390},landmarks:[]}),
        waitForTimeout:async()=>{},screenshot:async()=>{}
      };
      module.exports={chromium:{launch:async()=>({newPage:async()=>page,close:async()=>{}})}};
    `);
    process.env.HH_PLAYWRIGHT_PACKAGE=fixture;
    await capturePublicPage(parseCaptureArgs(['--origin=https://holistichouse.vercel.app','--out='+dir]));
    const raw=await readFile(join(dir,'chromium-390-ru-practice.json'),'utf8');
    assert.deepEqual(JSON.parse(raw).assetErrors,['BUILD_STYLESHEET_MIME','BUILD_STYLESHEET_REQUEST_FAILED']);
    assert.ok(!raw.includes('synthetic-secret'));
  }finally{
    if(previous===undefined)delete process.env.HH_PLAYWRIGHT_PACKAGE;
    else process.env.HH_PLAYWRIGHT_PACKAGE=previous;
    await rm(dir,{recursive:true,force:true});
  }
});
