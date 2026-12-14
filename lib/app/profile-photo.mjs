// Only the authenticated account's Google-hosted avatar; never a client-supplied arbitrary URL.
export function googleProfilePhotoUrl(metadata){
 for(const candidate of [metadata?.avatar_url,metadata?.picture]){
  if(typeof candidate!=='string'||candidate.length>2048)continue
  try{
   const url=new URL(candidate)
   if(url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&/^lh[1-6]\.googleusercontent\.com$/.test(url.hostname)&&url.pathname.startsWith('/'))return url.href
  }catch{}
 }
 return null
}
