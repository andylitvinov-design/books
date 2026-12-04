import Link from 'next/link'
import CourseLanding from './course-landing'
import {innerPowerPreview} from '@/lib/coaching/inner-power.mjs'
export default function InnerPowerCourse({locale='en'}){
 const lang=['en','ru','es'].includes(locale)?locale:'en',course=innerPowerPreview(lang)
 return <CourseLanding lang={lang} id={course.id} title={course.title} description={course.description} badge={course.planned} price={course.price} count={course.count} minutes={course.durationMinutes} rows={course.rows} art="relax" preview backHref={'/'+lang+'/my-coach/programs'} footer={<><h2>{course.report}</h2><p>{course.reportDescription}</p><p role="note">{course.note}</p><Link href={'/'+lang+'/app/daybook?program=inner-power'} prefetch={false}>{course.practice}</Link></>}/>
}
