// One locale-specific catalog for the coach profile and the portrait practice feed.
// Release this catalog only after the immutable objects have been verified on Pages.
const root='https://carmen-diaries-media.pages.dev/practice/ru/'
const records=Object.freeze({
 merlin:Object.freeze({title:'Лесная тишина',file:'merlin-c4374a0d.mp4',seconds:32}),
 mira:Object.freeze({title:'Тихая опора',file:'mira-6821d8e1.mp4',seconds:29}),
 sofia:Object.freeze({title:'Мягкость к себе',file:'sofia-1785039e.mp4',seconds:27}),
})
// English clips are only registered after their immutable media-host receipts
// and visual caption checks. Prepared archives are not publication evidence.
const EN_ROOT='https://carmen-diaries-media.pages.dev/practice/en/'
const EN_TITLES=Object.freeze({merlin:'Forest stillness',mira:'Quiet support',sofia:'Kindness to yourself'})
const EN_POSTER_FILES=Object.freeze({"merlin":"merlin-3fc0673f63a4.webp","mira":"mira-34486907f96f.webp","sofia":"sofia-2945b07fc1fa.webp"})
export const VERIFIED_EN_PRACTICE_RELEASES=Object.freeze([])

function releasedEnglishRecords(releases) {
 if(!Array.isArray(releases))return []
 return Object.keys(EN_TITLES).flatMap(coachId=>{
  const rows=releases.filter(row=>row?.coachId===coachId)
  if(rows.length!==1)return []
  const record=rows[0]
  if(record.locale!=='en'||typeof record.sha256!=='string'||!/^[a-f0-9]{64}$/.test(record.sha256)||
     record.file!==coachId+'-'+record.sha256.slice(0,12)+'.mp4'||
     record.contentType!=='video/mp4'||record.rangeStatus!==206||record.visibleCaptionsVerified!==true||
     !Number.isSafeInteger(record.bytes)||record.bytes<=0||record.bytes>25*1024*1024||
     record.contentRange!==`bytes 0-0/${record.bytes}`||record.rangeBytes!==1||
     !Number.isFinite(record.seconds)||record.seconds<5||record.seconds>60)return []
  return [{coachId,file:record.file,seconds:Math.round(record.seconds),title:EN_TITLES[coachId]}]
 })
}
export function coachPracticeVideos(locale,coachId,englishReleases=VERIFIED_EN_PRACTICE_RELEASES){
 const record=locale==='en'?releasedEnglishRecords(englishReleases).find(item=>item.coachId===coachId):
  locale==='ru'&&Object.hasOwn(records,coachId)?records[coachId]:null
 if(!record)return []
 const {title,file,seconds}=record
 return [{id:coachId+':practice:'+file.slice(0,-4),kind:'practice',title,durationSec:seconds,
  src:(locale==='en'?EN_ROOT:root)+file,
  poster:locale==='en'?'/images/my-coach/practice/en/'+EN_POSTER_FILES[coachId]:'/images/my-coach/practice/ru/'+coachId+'.webp',spoken:true,captions:null,categories:['relax']}]
}
export function coachPracticeVideoPath(pathname) {
 return /^\/(?:ru|en|es)\/(?:my-coach(?:\/profile\/[a-z0-9-]+)?|coaching\/sessions)\/?$/.test(pathname)
}
export function coachPracticeMediaSources(englishReleases=VERIFIED_EN_PRACTICE_RELEASES) {
 return [...Object.values(records).map(({file})=>root+file),
  ...releasedEnglishRecords(englishReleases).map(({file})=>EN_ROOT+file)].join(' ')
}
export const COACH_PRACTICE_VIDEO_CSP=coachPracticeMediaSources()
