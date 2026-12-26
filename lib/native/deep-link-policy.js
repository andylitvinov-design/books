import {directMessengerRecipient} from '../app/direct-messenger-handoff.mjs'
import {safePageAuthReturnPath} from '../app/page-auth-continuation.mjs'

export {classifyNativeLink,classifyHolisticHouseNativeLink} from './navigation-policy.js'

/** Accept only our app's OAuth return, never remote/open redirect URLs.
 * PKCE verifier stays in the WebView HttpOnly cookie. The code is exchanged
 * on the existing same-origin SSR callback, not inside the system browser. */
export function classifyHolisticHouseNativeAuth(rawUrl) {
  let url
  try { url = new URL(rawUrl) } catch { return { kind: 'invalid' } }
  if(url.protocol!=='holistichouse:'||url.hostname!=='auth'||url.pathname!=='/callback'||
    url.hash||url.username||url.password) return {kind:'unsupported'}
  const allowed=new Set(['code','error','locale','intent','service','continue','program','request','profi','recipientSlug','sb_flow_id','reikiJoin','returnPath'])
  if([...url.searchParams.keys()].some(k=>!allowed.has(k)||
    url.searchParams.getAll(k).length!==1)) return {kind:'unsupported'}
  const code=url.searchParams.get('code')
  const error=url.searchParams.get('error')
  if((!code&&!error)|| (code&&error) || (code && (code.length>4096||[...code].some(ch=>ch.charCodeAt(0)<32))))
    return {kind:'unsupported'}
  // A native OAuth deep link may contain only the selected PUBLIC master slug.
  // No arbitrary next URL, private message body or account identifier travels
  // through the system browser.
  if(url.searchParams.has('recipientSlug')){
    if(url.searchParams.get('continue')!=='direct-messages')return {kind:'unsupported'}
    try{directMessengerRecipient(url.searchParams.get('recipientSlug'))}
    catch{return {kind:'unsupported'}}
  }
  if(url.searchParams.has('reikiJoin') && (url.searchParams.get('continue')!=='energywork-daybook'||!(/^[a-f0-9]{32}$/).test(url.searchParams.get('reikiJoin')||'')))return {kind:'unsupported'}
  if(url.searchParams.has('returnPath')&&!safePageAuthReturnPath(url.searchParams.get('returnPath'),url.searchParams.get('continue'),url.searchParams.get('locale')))return {kind:'unsupported'}
  if(url.searchParams.get('continue')==='my-coach-action'&&!url.searchParams.has('returnPath'))return {kind:'unsupported'}
  const path=new URL('/api/app/auth/callback','https://holistichouse.vercel.app')
  for(const key of allowed) {
    if(key==='error')continue
    const val=url.searchParams.get(key)
    if(val!==null) path.searchParams.set(key,val)
  }
  if(error)path.searchParams.set('error','cancelled')
  return {kind:'hh-auth',path:path.pathname+path.search}
}
