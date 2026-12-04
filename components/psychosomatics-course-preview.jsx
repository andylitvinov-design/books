import {psychosomaticsPreview} from '@/lib/coaching/psychosomatics-product.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import CourseLanding from './course-landing'

export default function PsychosomaticsCoursePreview({locale='en'}){
 const lang=['en','ru','es'].includes(locale)?locale:'en',course=psychosomaticsPreview(lang)
 const rows=course.rows.map(s=>{const persona=getCoachPersona(s.coachId);return {...s,coachName:persona?localCoachText(persona.name,lang):s.coachId}})
 return <CourseLanding lang={lang} id={course.id} title={course.title} description={course.description} badge={course.planned} price={course.price} count={course.count} minutes={course.durationMinutes} rows={rows} art="body" preview backHref={'/'+lang+'/my-coach/programs'} footer={<><h2>{course.report}</h2><p>{course.reportDescription}</p><p role="note">{course.note}</p></>}/>
}
