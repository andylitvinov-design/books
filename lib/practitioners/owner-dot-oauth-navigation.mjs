// Fixed same-origin setup. A Google callback must not redirect straight to
// an admin page: Strict cookies may be withheld throughout that chain.
export const DOT_ORIGIN='https://holistichouse.pro'
export const DOT_PATH='/api/admin/dots-gmail-oauth'
export const DOT_CALLBACK=DOT_ORIGIN+DOT_PATH+'/callback'
export const DOT_SETUP=DOT_ORIGIN+'/admin/command-center/dots-gmail'
const states=new Set(['finish','denied','unavailable'])
export function dotIsCanonicalUrl(url){
 try{return new URL(url).origin===DOT_ORIGIN}catch{return false}
}
export function dotOAuthContinuation(status){
 const outcome=states.has(status)?status:'denied'
 const text=outcome==='finish'?'Finish Gmail setup':'Return to Gmail setup'
 return new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Holistic House · Gmail</title></head><body><main><h1>Holistic House · Gmail</h1><p><a href="'+DOT_SETUP+'?dots_gmail='+outcome+'">'+text+'</a></p></main></body></html>',{
  status:200,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer',
   'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",'X-Robots-Tag':'noindex, nofollow'}
 })
}
