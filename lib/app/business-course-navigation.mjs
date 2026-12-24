// Navigation hints never select an account, release, edition, test run or score.
const locales=['en','ru','es']
export const parseCourseLesson=value=>typeof value==='string'&&/^(?:[1-9]|1[0-6])$/.test(value)?Number(value):null
export function businessResultHref(locale,id,lesson){
 if(!locales.includes(locale)||!id||!Number.isInteger(lesson)||!parseCourseLesson(String(lesson)))return null
 return '/'+(locale==='es'?'en':locale)+'/app/results/'+encodeURIComponent(id)+'?from=business-efficiency&courseLocale='+locale+'&courseLesson='+lesson
}
export function businessLessonReturn(query,accountLocale){
 if(!query||query.getAll('from').length!==1||query.get('from')!=='business-efficiency'||query.getAll('courseLocale').length!==1||query.getAll('courseLesson').length!==1)return null
 const locale=query.get('courseLocale'),lesson=parseCourseLesson(query.get('courseLesson'))
 if(!lesson||!locales.includes(locale)||(accountLocale!==locale&&!(accountLocale==='en'&&locale==='es')))return null
 return {href:'/'+locale+'/app/daybook/courses/business-efficiency?lesson='+lesson,locale,lesson}
}
export function requestedCourseLesson(view,number){
 if(!number)return null
 return Array.from(view.lessons.values()).find(row=>row.lesson.number===number&&row.action!=='unavailable')||null
}
