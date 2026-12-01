import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { brotliCompressSync, brotliDecompressSync, gunzipSync, gzipSync } from 'node:zlib'
import { join } from 'node:path'
import test from 'node:test'
import { createServer } from 'node:http'
import { requestHomeDocument } from '../scripts/public-home-http.mjs'
import { publicHomeDocumentLocale, publicHomeEncoding } from '../lib/public-home-document-request.mjs'
import { GET as getHomeEntry, HEAD as headHomeEntry } from '../app/hh-home-entry/[locale]/route.js'
import { GET, generateStaticParams, revalidate } from '../app/hh-public-document/[locale]/route.js'

function select(pathname = '/', fields = {}, method = 'GET', search = '') {
  return publicHomeDocumentLocale({ pathname, method, search, headers: new Headers(fields) })
}

test('only canonical anonymous document navigations qualify for shared home HTML', () => {
  for (const [path, locale] of [['/en/my-coach', 'en'], ['/ru/my-coach', 'ru'], ['/es/my-coach', 'es']]) {
    assert.equal(select(path, { accept: 'text/html,application/xhtml+xml,*/*;q=0.8', 'sec-fetch-dest': 'document', 'sec-fetch-mode': 'navigate' }), locale)
    assert.equal(select(path, { accept: '*/*' }, 'HEAD'), locale)
    assert.equal(select(path, { 'cache-control': 'max-age=0' }), locale)
    assert.equal(select(path, { cookie: 'holistic_house_public_locale=es; holistic_house_ui_locale=ru' }), locale)
    for (const query of ['?lang=ru', '?full=1', '?_rsc=ax', '?test=1']) assert.equal(select(path, {}, 'GET', query), null)
  }
  for (const path of ['/', '/en', '/ru', '/es', '/ru/', '/en/about', '/api/app/sessions', '/es/client', '/hh-public-document/my-coach-en']) assert.equal(select(path), null)
  for (const method of ['POST', 'PUT', 'DELETE', 'OPTIONS']) assert.equal(select('/en/my-coach', {}, method), null)
  for (const headers of [
    { authorization: 'fixture' }, { 'proxy-authorization': 'fixture' }, { cookie: 'session=test' },
    { cookie: 'holistic_house_public_locale=en; new_account_cookie=1' }, { cookie: '__prerender_bypass=test' },
    { cookie: 'holistic_house_ui_locale=arbitrary' }, { rsc: '1' }, { 'next-url': '/ru' },
    { 'next-action': 'fixture' }, { 'next-router-state-tree': '[]' }, { 'next-router-prefetch': '1' },
    { 'next-router-segment-prefetch': '/_tree' }, { 'x-nextjs-data': '1' }, { 'x-middleware-prefetch': '1' },
    { 'x-hh-render-public-home': '1' }, { 'sec-purpose': 'prefetch;prerender' }, { purpose: 'prefetch' },
    { 'cache-control': 'no-store' }, { pragma: 'no-cache' }, { 'cache-control': 'no-cache' },
    { accept: 'application/json' }, { accept: 'text/x-component' }, { 'sec-fetch-dest': 'script' },
    { 'sec-fetch-mode': 'cors' }, { range: 'bytes=0-42' }, { 'x-prerender-revalidate': 'fixture' },
  ]) assert.equal(select('/en/my-coach', headers), null, Object.keys(headers)[0])
})

test('localized home redirects retain course and tracking parameters without sharing their response', async () => {
  const runId = '00000000-0000-4000-8000-000000000001'
  for (const locale of ['en', 'ru', 'es']) {
    for (const query of [
      'clarityDay=2&courseRunId=' + runId,
      'goalCourse=goal_plan&utm_content=a%2Bb&utm_content=caf%C3%A9',
    ]) {
      for (const [method, handler] of [['GET', getHomeEntry], ['HEAD', headHomeEntry]]) {
        const request = new Request('https://fixture.invalid/hh-home-entry/' + locale + '?lang=es&' + query + '&lang=en', {
          method, headers: { 'x-hh-home-entry-locale': locale },
        })
        const response = await handler(request, { params: Promise.resolve({ locale }) })
        assert.equal(response.status, 308)
        assert.equal(response.headers.get('location'), '/' + locale + '/my-coach?' + query)
        assert.equal(response.headers.get('cache-control'), 'private, no-store')
        assert.equal(response.headers.get('vercel-cdn-cache-control'), null)
      }
    }
  }
})

test('anonymous HTML negotiates explicit, wildcard and forbidden encodings', () => {
  for (const [expected, headers] of [
    ['identity', [null, '', 'identity', 'gzip;q=bad', 'gzip;q=0.2,identity;q=1', 'zstd']],
    ['gzip', ['gzip', 'br;q=0.3, gzip;q=0.5', 'br;q=0, *;q=1', 'BR; q=0, GZIP']],
    ['br', ['br', 'BR, GZIP', 'br,gzip;q=0', 'gzip;q=0, *;q=1', '*;q=1, gzip;q=0', '*;q=0.7']],
    [null, ['identity;q=0', '*;q=0', 'br;q=0,gzip;q=0,identity;q=0', 'br;q=1, br;q=0, *;q=0']],
  ]) for (const header of headers) assert.equal(publicHomeEncoding(header), expected, header)
})

test('the delivered document, policy and optional preload come from the same completed build', async () => {
  assert.equal(revalidate, 0)
  assert.deepEqual(generateStaticParams(), [])
  const cwd = process.cwd(), previous = process.env.HH_COMPILED_PUBLIC_HOME_BUILD_ID
  const dir = await mkdtemp(join(tmpdir(), 'hh-public-document-'))
  const response = (key, fields = {}) => GET(new Request('https://fixture.invalid/hh-public-document/'+key, {
    headers: {'x-hh-public-home-encoding': key.endsWith('-br')?'br':key.endsWith('-gzip')?'gzip':'identity', ...fields}
  }), { params: Promise.resolve({ locale: key }) })
  const policy = "default-src 'self'; script-src 'sha256-fixture' 'strict-dynamic'"
  const snapshot = { buildId: 'build-a', html: '<!DOCTYPE html><html lang="ru"><body>fixture</body></html>', policy, portrait: '/images/holistic-house/my-coach-motion/mira-still.webp' }
  try {
    process.chdir(dir)
    await mkdir('.home-documents')
    process.env.HH_COMPILED_PUBLIC_HOME_BUILD_ID = 'build-a'
    snapshot.gzip = gzipSync(snapshot.html).toString('base64')
    snapshot.br = brotliCompressSync(snapshot.html).toString('base64')
    await writeFile('.home-documents/my-coach-ru.json', JSON.stringify(snapshot))
    let reply = await response('my-coach-ru')
    assert.equal(await reply.text(), snapshot.html)
    assert.equal(reply.headers.get('content-security-policy'), policy)
    assert.match(reply.headers.get('link'), /mira-still\.webp>; rel=preload/)
    assert.equal(reply.headers.get('cache-control'), 'public, max-age=0, must-revalidate, no-transform')
    assert.equal(reply.headers.get('vercel-cdn-cache-control'), 'public, max-age=3600')
    assert.equal(reply.headers.get('cdn-cache-control'), 'private, no-store')
    assert.doesNotMatch(reply.headers.get('cache-control'), /\bs-maxage=[1-9]/i)
    assert.equal(reply.headers.get('set-cookie'), null)
    assert.equal(reply.headers.get('content-encoding'), null)
    assert.match(reply.headers.get('vary'), /Accept-Encoding/)
    assert.match(reply.headers.get('vary'), /X-HH-Public-Home-Encoding/)
    assert.doesNotMatch(reply.headers.get('vary'), /(?:^|,\s*)Cookie(?:,|$)/i)
    for(const fields of [
      {cookie:'session=fixture'}, {authorization:'Bearer fixture'}, {rsc:'1'},
      {'x-hh-public-home-encoding':'gzip'}, {'cache-control':'no-cache'}
    ]) {
      const excluded=await response('my-coach-ru',fields)
      assert.equal(excluded.status,307)
      assert.match(excluded.headers.get('cache-control'),/private, no-store/)
      assert.equal(excluded.headers.get('vercel-cdn-cache-control'),null)
    }
    const brotli = await response('my-coach-ru-br')
    assert.equal(brotli.headers.get('content-encoding'), 'br')
    assert.equal(brotliDecompressSync(Buffer.from(await brotli.arrayBuffer())).toString(), snapshot.html)
    const encoded = await response('my-coach-ru-gzip')
    assert.equal(encoded.headers.get('content-encoding'), 'gzip')
    assert.equal(gunzipSync(Buffer.from(await encoded.arrayBuffer())).toString(), snapshot.html)
    assert.equal(encoded.headers.get('content-security-policy'), policy)
    const protocolFallback = await response('my-coach-en-full')
    assert.equal(protocolFallback.status, 307)
    assert.equal(protocolFallback.headers.get('location'), '/en/my-coach?full=1')
    await writeFile('.home-documents/my-coach-ru.json', JSON.stringify({ ...snapshot, portrait: 'https://example.com/test' }))
    assert.equal((await response('my-coach-ru')).headers.get('link'), null)
    process.env.HH_COMPILED_PUBLIC_HOME_BUILD_ID = 'build-b'
    reply = await response('my-coach-ru')
    assert.equal(reply.status, 307)
    assert.equal(reply.headers.get('location'), '/ru/my-coach?full=1')
    assert.match(reply.headers.get('cache-control'), /no-store/)
    assert.equal((await response('my-coach-en')).headers.get('location'), '/en/my-coach?full=1')
    await writeFile('.home-documents/my-coach-es.json', 'invalid')
    assert.equal((await response('my-coach-es')).headers.get('location'), '/es/my-coach?full=1')
    assert.equal((await response('../other')).status, 404)
  } finally {
    process.chdir(cwd)
    if (previous === undefined) delete process.env.HH_COMPILED_PUBLIC_HOME_BUILD_ID
    else process.env.HH_COMPILED_PUBLIC_HOME_BUILD_ID = previous
    await rm(dir, { recursive: true, force: true })
  }
})


test('built canonical CSS delivery is edge-cacheable only for anonymous requests and isolates cookie, authorization and router requests', {
  skip: !process.env.HH_PUBLIC_HOME_TEST_ORIGIN,
}, async () => {
  const origin=new URL(process.env.HH_PUBLIC_HOME_TEST_ORIGIN)
  assert.ok(['localhost','127.0.0.1'].includes(origin.hostname), 'local build only')
  const request=(path,fields={},method='GET')=>requestHomeDocument(new URL(path,origin),{method,headers:fields})
  for (const [path, target] of [
    ['/', '/en/my-coach'], ['/en?lang=ru', '/ru/my-coach'],
    ['/ru?lang=en&topic=one&topic=two', '/ru/my-coach?topic=one&topic=two'],
    ['/?lang=es&topic=one&topic=two', '/es/my-coach?topic=one&topic=two'],
    ['/?lang=other', '/en/my-coach'], ['/es', '/es/my-coach'],
  ]) {
    for (const [method, headers] of [['GET', {}], ['HEAD', {}], ['GET', { rsc: '1' }]]) {
      const response = await request(path, headers, method)
      assert.equal(response.status, 308, path)
      assert.equal(response.headers.get('location'), target, path)
    }
  }
  const isHashDocument=response=>{
    const csp=response.headers.get('content-security-policy')||''
    return /'sha256-/.test(csp)&&!/'nonce-/.test(csp)
  }
  const privateResponse=response=>{
    assert.match(response.headers.get('cache-control')||'',/no-store|private/i)
    assert.ok(!isHashDocument(response),'excluded request must not receive shared guest document')
    assert.equal(response.headers.get('vercel-cdn-cache-control'),null)
    assert.doesNotMatch(response.headers.get('cache-control')||'',/\bs-maxage=[1-9]/i)
  }
  for(const path of ['/en/my-coach', '/ru/my-coach', '/es/my-coach']){
    const first=await request(path)
    assert.equal(first.status,200,path)
    assert.ok(isHashDocument(first),path+' guest hash CSP')
    assert.match(first.headers.get('cache-control')||'',/max-age=0.*must-revalidate/i,path+' browser revalidation')
    assert.equal(first.headers.get('vercel-cdn-cache-control'),'public, max-age=3600')
    assert.equal(first.headers.get('cdn-cache-control'),'private, no-store')
    assert.doesNotMatch(first.headers.get('cache-control')||'',/\bs-maxage=[1-9]/i)
    assert.equal(first.headers.get('set-cookie'),null)
    assert.doesNotMatch(first.headers.get('vary')||'',/(?:^|,\s*)Cookie(?:,|$)/i)
    const body=await first.text()
    assert.match(body,/data-my-coach-catalog/)
    assert.match(body,/<img\b[^>]*src="\/images\/holistic-house\/(?:ali-inner-alchemist-hero\.webp|my-coach-motion\/[a-z0-9_-]+\.webp)"[^>]*>/i,path+' original URL portrait')
    assert.doesNotMatch(body,/<img\b[^>]*src="data:image\/webp;base64,[^"]+"[^>]*>/i,path+' no inline hero data URL')
    const brotli=await request(path,{'accept-encoding':'gzip, br'})
    assert.equal(brotli.headers.get('content-encoding'),'br')
    assert.equal(await brotli.text(),body)
    const forbidden=await request(path,{'accept-encoding':'*;q=0'})
    assert.equal(forbidden.status,406)
    privateResponse(forbidden)
    const compressed=await request(path,{'accept-encoding':'gzip'})
    assert.equal(compressed.status,200,path+' gzip')
    assert.equal(compressed.headers.get('content-encoding'),'gzip',path+' gzip wire representation')
    assert.equal(compressed.headers.get('vercel-cdn-cache-control'),'public, max-age=3600')
    assert.equal(compressed.headers.get('cdn-cache-control'),'private, no-store')
    assert.equal(await compressed.text(),body)
    for(const headers of [
      {cookie:'hh_test_session=fixture'},
      {authorization:'Bearer hh-local-fixture'},
      {cookie:'hh_test_session=fixture','x-hh-public-home-encoding':'gzip'},
      {'cache-control':'no-cache','x-hh-public-home-encoding':'identity'},
      {rsc:'1','x-hh-public-home-encoding':'identity'},
      {'sec-fetch-mode':'cors'},
      {'sec-fetch-dest':'script'},
    ]){
      const excluded=await request(path,headers)
      privateResponse(excluded)
      await excluded.arrayBuffer()
    }
    const full=await request(path+'?full=1')
    privateResponse(full)
    await full.arrayBuffer()
    const again=await request(path)
    assert.equal(again.status,200)
    assert.ok(isHashDocument(again))
    assert.equal(await again.text(),body)
  }
  for(const path of ['/hh-public-document/my-coach-en','/hh-public-document/my-coach-ru-gzip','/hh-public-document/my-coach-es-br','/hh-public-document/my-coach-es']){
    const response=await request(path,{'x-hh-public-home-encoding':'identity'})
    assert.equal(response.status,404)
    privateResponse(response)
    await response.arrayBuffer()
  }
})

test('raw navigation audit emits the intended browser metadata and decodes the actual gzip wire body', async () => {
  const raw = '<!DOCTYPE html><html lang="en">fixture</html>';
  const gz = gzipSync(raw);
  const observed = [];
  const server = createServer((req,res)=>{
    observed.push(req.headers);
    if(req.url==='/redirect'){res.writeHead(307,{location:'/'});res.end('redirect');return}
    res.writeHead(200,{'content-encoding':'gzip','content-type':'text/html'});
    res.end(gz);
  });
  try {
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
    const origin='http://127.0.0.1:'+server.address().port;
    const page=await requestHomeDocument(origin+'/',{headers:{'accept-encoding':'gzip'}});
    assert.equal(observed[0]['sec-fetch-mode'],'navigate');
    assert.equal(observed[0]['sec-fetch-dest'],'document');
    assert.equal(observed[0]['accept-encoding'],'gzip');
    assert.equal(page.wireBytes,gz.length);
    assert.equal(await page.text(),raw);
    const redirect=await requestHomeDocument(origin+'/redirect',{headers:{'sec-fetch-mode':'cors',cookie:'fixture=1'}});
    assert.equal(redirect.status,307);
    assert.equal(observed.length,2);
    assert.equal(observed[1]['sec-fetch-mode'],'cors');
    assert.equal(observed[1].cookie,'fixture=1');
  } finally {
    await new Promise(resolve=>server.close(resolve));
  }
});
