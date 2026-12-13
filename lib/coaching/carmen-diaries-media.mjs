// This profile clip has two approved, versioned public variants. Do not put
// external media in the coach feed, or list an unapproved language fallback.
const ROOT='https://carmen-diaries-media.pages.dev/carmen/ep01/'
const EPISODE=Object.freeze({
  ru:Object.freeze({title:'Самый длинный поцелуй',src:ROOT+'ru-018e6a56.mp4'}),
  en:Object.freeze({title:'The Longest Kiss',src:ROOT+'en-3c2d07a8.mp4'}),
})
export function carmenDiariesEpisode(locale,coachId,poster){
  if(coachId!=='carmen'||!Object.hasOwn(EPISODE,locale))return null
  return {id:'carmen:diaries-ep01',kind:'episode',...EPISODE[locale],poster,spoken:true,captions:null}
}
export function carmenDiariesProfilePath(pathname){
  return /^\/(?:en|ru)\/my-coach\/profile\/carmen\/?$/.test(pathname)
}
export const CARMEN_DIARIES_MEDIA_CSP=Object.values(EPISODE).map(({src})=>src).join(' ')
