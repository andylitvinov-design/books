// Playwright-only bridge for the existing loopback auth protocol double.
// This is not a Google test. It never permits traffic to an external provider.
import assert from 'node:assert/strict'

const fakeOrigin='https://hh-auth-double.invalid'
export function asSyntheticHttps(raw,authOrigin){
 const url=new URL(raw),auth=new URL(authOrigin)
 assert.equal(auth.protocol,'http:')
 assert.ok(['localhost','127.0.0.1'].includes(auth.hostname))
 assert.ok(auth.port&&auth.pathname==='/'&&!auth.search&&!auth.hash)
 assert.equal(url.origin,auth.origin)
 assert.equal(url.pathname,'/auth/v1/authorize')
 const target=new URL(url.pathname+url.search,fakeOrigin)
 return target.toString()
}
export function asLoopback(raw,authOrigin){
 const url=new URL(raw),auth=new URL(authOrigin)
 assert.equal(auth.protocol,'http:')
 assert.ok(['localhost','127.0.0.1'].includes(auth.hostname))
 assert.ok(auth.port&&auth.pathname==='/'&&!auth.search&&!auth.hash)
 assert.equal(url.origin,fakeOrigin)
 assert.equal(url.pathname,'/auth/v1/authorize')
 return new URL(url.pathname+url.search,auth.origin).toString()
}
export async function installOAuthLoopbackBridge(context,{appOrigin,authOrigin,actor='a',clientNumber=1}){
 assert.ok(['a','b'].includes(actor))
 assert.ok(Number.isInteger(clientNumber)&&clientNumber>=1&&clientNumber<=254)
 const app=new URL(appOrigin)
 assert.equal(app.protocol,'http:')
 assert.ok(['localhost','127.0.0.1'].includes(app.hostname)&&app.port)
 // Explicit allowlist: external network is denied, including payment and model APIs.
 await context.route('**/*',route=>{
  const url=new URL(route.request().url())
  return url.origin===app.origin||url.origin===new URL(authOrigin).origin?route.continue():route.abort('blockedbyclient')
 })
 await context.route(fakeOrigin+'/**',async route=>{
  const url=asLoopback(route.request().url(),authOrigin)
  const response=await route.fetch({url,maxRedirects:0,headers:{...route.request().headers(),cookie:'hh_test_actor='+actor}})
  const location=response.headers().location
  assert.ok(location,'Auth double must return an explicit callback redirect')
  const callback=new URL(location)
  assert.equal(callback.origin,app.origin)
  assert.equal(callback.pathname,'/api/app/auth/callback')
  // WebKit rejects fulfilling redirects; navigate only to the validated local callback.
  await route.fulfill({status:200,contentType:'text/html',body:`<!doctype html><script>location.replace(${JSON.stringify(callback.toString())})</script>`})
 })
 await context.route(app.origin+'/api/app/auth/start',async route=>{
  // Distinct synthetic clients exercise the real per-IP limit without exhausting it.
  const response=await route.fetch({headers:{...route.request().headers(),'x-forwarded-for':`192.0.2.${clientNumber}`}})
  if(!response.ok())return route.fulfill({response})
  const body=await response.json()
  body.redirectUrl=asSyntheticHttps(body.redirectUrl,authOrigin)
  await route.fulfill({response,json:body})
 })
}
