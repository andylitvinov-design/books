import {appFetch} from './client-fetch'
import {courseChatLesson} from './course-chat.mjs'

// Use the existing owner-verified course data and exactly the same next-lesson
// selectors as the course pages. Only the chosen thread requests progress.
export async function loadCourseChatLesson({id,locale,accountId,signal}){
 if(!accountId||!['ru','en','es'].includes(locale))return null
 const fetcher=(path,body,method,opts)=>appFetch(path,body,method,{...opts,accountId,signal})
 if(id==='business-efficiency'){
  const [snapshot,{discoveryCourseProgress}]=await Promise.all([
   fetcher('discovery-courses/'+id+'/'+locale),import('./discovery-course-engine.mjs')
  ])
  if(snapshot?.accountId!==accountId||snapshot.courseId!==id||snapshot.locale!==locale||
   snapshot.outline?.courseId!==id||snapshot.outline.release!==snapshot.release||
   snapshot.outline.revision!==snapshot.revision)throw Error('INVALID_COURSE_SNAPSHOT')
  const view=discoveryCourseProgress(snapshot)
  const row=view.next||(!snapshot.enrolled?Array.from(view.lessons.values()).find(x=>x.action==='open'):null)
  return courseChatLesson(id,locale,row&&{number:row.lesson.number,title:row.lesson.title,resume:row.action==='resume'})
 }
 if(id!=='self-discovery')return null
 const [{collectJournalExport},{buildExplorerEntries},{verifiedHistoryResult},
  {V14_COURSE_MODULES,v14ReuseHistory},{v14LocalizedEntries},{journeyCards,journeyCurrent},
  {v13Progress},{v13OwnedHistory,v13LibraryHref},{v13LanguagePins,v13AutomaticResumePin},
  {externalRecorded,hasExternalForm},{v14Lesson}]=await Promise.all([
  import('./daybook-journal-export.mjs'),import('../assessments/test-explorer'),import('../assessments/verified-history'),
  import('./personality-v14-course.mjs'),import('./personality-v14-localized-entry.mjs'),import('./personality-v13-course-path.mjs'),
  import('./personality-v13-progress.mjs'),import('./personality-v13-journey.mjs'),import('./personality-v13-language.mjs'),
  import('./v13-external-results.mjs'),import('./personality-v13-lesson-flow.mjs')
 ])
 const boot=await fetcher('bootstrap')
 if(boot?.account?.id!==accountId||boot.account.onboardingState!=='active'||!Array.isArray(boot.results)||
  boot.results.some(row=>row?.accountId&&row.accountId!==accountId))throw Error('INVALID_COURSE_SNAPSHOT')
 const {entries:journal}=await collectJournalExport(fetcher,accountId,()=>!signal?.aborted)
 const results=boot.results.filter(row=>row&&typeof row.id==='string'&&row.id)
  .slice().sort((a,b)=>(Date.parse(b.measurementAt)||0)-(Date.parse(a.measurementAt)||0)||String(b.id).localeCompare(String(a.id)))
 const ids=boot.localizedAssessmentIds||[]
 const en=buildExplorerEntries({locale:'en',audience:'account',localizedAssessmentIds:ids})
 const entries={en,ru:v14LocalizedEntries(en,buildExplorerEntries({locale:'ru',audience:'account'}),'ru',ids,{selfDiscovery:true}),es:v14LocalizedEntries(en,buildExplorerEntries({locale:'es',audience:'account'}),'es',ids)}
 const pins=slot=>v13LanguagePins(slot.pins.filter(pin=>v13LibraryHref(slot,pin,locale,entries[pin.locale]||[])),locale)
 const progress=v14ReuseHistory(v13Progress(journal,results,boot.runs||[],accountId,verifiedHistoryResult),results,accountId,v13OwnedHistory,verifiedHistoryResult)
 const cards=journeyCards(V14_COURSE_MODULES,progress,true,slot=>pins(slot).length>0,false,null,
  slot=>hasExternalForm(slot)?{recorded:externalRecorded(journal,slot)}:null,
  (slot,record)=>Boolean(v13AutomaticResumePin(pins(slot),locale,record)))
 const row=journeyCurrent(cards),lesson=v14Lesson(row?.number)
 return courseChatLesson(id,locale,lesson&&{number:row.number,title:lesson.lesson.title[locale],resume:row.started||row.hasProgress})
}
