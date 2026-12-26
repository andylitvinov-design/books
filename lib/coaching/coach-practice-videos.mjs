// One locale-specific catalog for the coach profile and the portrait practice feed.
// Release this catalog only after the immutable objects have been verified on Pages.
const root='https://carmen-diaries-media.pages.dev/practice/ru/'
const records=Object.freeze({
 merlin:Object.freeze({title:'Лесная тишина',file:'merlin-c4374a0d.mp4',seconds:32}),
 mira:Object.freeze({title:'Тихая опора',file:'mira-6821d8e1.mp4',seconds:29}),
 sofia:Object.freeze({title:'Мягкость к себе',file:'sofia-1785039e.mp4',seconds:27}),
})
export function coachPracticeVideos(locale,coachId){
 if(locale!=='ru'||!Object.hasOwn(records,coachId))return []
 const {title,file,seconds}=records[coachId]
 return [{id:coachId+':practice:'+file.slice(0,-4),kind:'practice',title,durationSec:seconds,src:root+file,
  poster:'/images/my-coach/practice/ru/'+coachId+'.webp',spoken:true,captions:null,categories:['relax']}]
}
export function coachPracticeVideoPath(pathname) {
 return /^\/(?:ru|en|es)\/(?:my-coach(?:\/profile\/[a-z0-9-]+)?|coaching\/sessions)\/?$/.test(pathname)
}
export const COACH_PRACTICE_VIDEO_CSP=Object.values(records).map(({file})=>root+file).join(' ')
