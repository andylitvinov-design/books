import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolveHomeEntry,fastAnonymousHomeEntry} from '../lib/home-entry-routing.mjs'
const input=(search='',extra={})=>({pathname:'/',method:'GET',headers:new Headers({accept:'text/html,application/xhtml+xml'}),searchParams:new URLSearchParams(search),...extra})
test('anonymous cold document route uses the exact same locale and query as the server redirect',()=>{
 for(const [search,expected] of [['','/en/my-coach'],['lang=ru&welcome=es','/ru/my-coach?lang=ru&welcome=es'],['lang=de&welcome=es','/es/my-coach?lang=de&welcome=es'],['lang=en&campaign=1&lang=ru&campaign=2','/en/my-coach?lang=en&lang=ru&campaign=1&campaign=2'],['__proto__=x&constructor=y','/en/my-coach?__proto__=x&constructor=y'],['lang=//evil.test&redirect=https://evil.test','/en/my-coach?lang=%2F%2Fevil.test&redirect=https%3A%2F%2Fevil.test']]){
  const r=input(search)
  assert.equal(fastAnonymousHomeEntry(r),expected)
  const grouped=Object.create(null)
  for(const [k,v] of r.searchParams)(grouped[k]??=[]).push(v)
  assert.equal(fastAnonymousHomeEntry(r),resolveHomeEntry(grouped).redirectTo)
  assert.equal(new URL(expected,'https://holistic.test/').origin,'https://holistic.test')
  assert.equal(fastAnonymousHomeEntry({...r,method:'HEAD'}),expected)
 }
})
test('private requests, flight navigation and non-HTML traffic remain on their existing paths',()=>{
 for(const marker of ['cookie','authorization','rsc','next-router-state-tree','next-router-prefetch','next-router-segment-prefetch','next-url','x-nextjs-data','next-action','range','x-hh-snapshot-source','x-hh-snapshot-rewrite']){
  const r=input();r.headers.set(marker,'');assert.equal(fastAnonymousHomeEntry(r),null,marker)
 }
 assert.equal(fastAnonymousHomeEntry(input('_rsc=x')),null)
 assert.equal(fastAnonymousHomeEntry(input('',{headers:new Headers({accept:'*/*'})})),null)
 for(const method of ['POST','OPTIONS','PUT'])assert.equal(fastAnonymousHomeEntry(input('',{method})),null)
 for(const pathname of ['/ru','/en/my-coach','/en/app','/admin','/api/live','/internal-public-html/en/my-coach'])assert.equal(fastAnonymousHomeEntry(input('',{pathname})),null)
})
test('middleware fast-path respects host redirects and existing legacy/bridge gates before any auth/layout work',()=>{
 const source=readFileSync(new URL('../middleware.ts',import.meta.url),'utf8')
 const index=source.indexOf('const homeEntry = fastAnonymousHomeEntry(')
 assert.ok(index>source.indexOf('const redirectTarget = canonicalRedirectTarget('))
 assert.ok(index>source.indexOf('const fastLocale ='))
 assert.ok(index>source.indexOf('const bridge = privateMigrationBridge('))
 assert.ok(index<source.indexOf('const authCookieChanges = await refreshAdminAuth(request)'))
 assert.match(source.slice(index,source.indexOf('const authCookieChanges',index)),/NextResponse\.redirect\(new URL\(homeEntry,request.url\), \{\s*status:307,headers:\{'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'\}/)
 assert.match(readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8'),/redirect\(resolveHomeEntry\(await searchParams\).redirectTo\)/)
})
