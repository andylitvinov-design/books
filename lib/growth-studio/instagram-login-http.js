import {NextResponse} from 'next/server'
import {IG_ORIGIN,IG_ROUTE} from './instagram-login-store.mjs'
import {InstagramLoginError} from './meta-instagram-login.mjs'
const cookieOptions={httpOnly:true,secure:true,sameSite:'lax',path:IG_ROUTE,maxAge:600}
const COOKIE='__Secure-hh-ig-login'
export const instagramNoStore={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}
export function instagramOwnerPost(request){
 return request.headers.get('origin')===IG_ORIGIN&&new URL(request.url).origin===IG_ORIGIN
}
export function instagramStoreError(error){
 return error instanceof InstagramLoginError?error.code:'instagram_login_unavailable'
}
export function instagramReturn(code){
 const url=new URL('/admin/growth-studio',IG_ORIGIN)
 url.searchParams.set('instagram',code)
 const res=NextResponse.redirect(url,{status:303,headers:instagramNoStore})
 res.cookies.set(COOKIE,'',{...cookieOptions,maxAge:0})
 return res
}
export function instagramOAuthRedirect(to,seal){
 const res=NextResponse.redirect(to,{status:303,headers:instagramNoStore})
 res.cookies.set(COOKIE,seal,cookieOptions)
 return res
}
export function instagramOAuthCookie(request){return request.cookies.get(COOKIE)?.value}
