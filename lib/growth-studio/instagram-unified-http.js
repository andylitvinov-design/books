import {NextResponse} from 'next/server'
import {UNIFIED_ORIGIN,UNIFIED_ROUTE,InstagramUnifiedError} from './meta-instagram-unified.mjs'
const cookie='__Secure-hh-ig-unified'
const options={httpOnly:true,secure:true,sameSite:'lax',path:UNIFIED_ROUTE,maxAge:600}
export const unifiedHeaders={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}
export function unifiedPostIsSameOrigin(req){
 return new URL(req.url).origin===UNIFIED_ORIGIN&&req.headers.get('origin')===UNIFIED_ORIGIN
}
export function unifiedReturn(code){
 const url=new URL('/admin/growth-studio',UNIFIED_ORIGIN)
 url.searchParams.set('instagram_unified',code)
 const res=NextResponse.redirect(url,{status:303,headers:unifiedHeaders})
 res.cookies.set(cookie,'',{...options,maxAge:0})
 return res
}
export function unifiedFail(error){
 return unifiedReturn(error instanceof InstagramUnifiedError?error.code:'instagram_unified_unavailable')
}
export function unifiedStart(url,seal){
 const res=NextResponse.redirect(url,{status:303,headers:unifiedHeaders})
 res.cookies.set(cookie,seal,options)
 return res
}
export function unifiedCookie(req){return req.cookies.get(cookie)?.value}
