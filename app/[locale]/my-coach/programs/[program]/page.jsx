import CourseLanding from '@/components/course-landing'
import {NEW_COACH_OFFER_IDS,publicCoachOfferCopy,publicCoachVariantSummary} from '@/lib/coaching/public-coach-offers.mjs'
import {coachCourseEntryHref} from '@/lib/coaching/course-catalog.mjs'
import InnerPowerCourse from '@/components/inner-power-course'
import SelfDiscoveryCourse from '@/components/self-discovery-course'
import PsychosomaticsCoursePreview from '@/components/psychosomatics-course-preview'
import ExpressRelaxCourse from '@/components/express-relax-course'
import {notFound,permanentRedirect} from 'next/navigation'
import {metadataBaseFor} from '@/data/site-metadata'
import {COACH_LAUNCH_IDS,COACH_COMPARISON_LOCALES} from '@/lib/coach-program-comparison.mjs'
import {getCoachCourseLaunch,normalizeLaunchCoach,coachCourseLaunchHref} from '@/lib/coach-course-launch.mjs'
import MyCoachCourseLaunch from '@/components/my-coach-course-launch'

export function generateStaticParams(){return COACH_COMPARISON_LOCALES.flatMap(locale=>COACH_LAUNCH_IDS.map(program=>({locale,program})))}
export async function generateMetadata({params}){
 const {locale,program}=await params
 const launch=getCoachCourseLaunch(locale,program)
 if(!launch)return {title:'Not found',robots:{index:false}}
 return {metadataBase:metadataBaseFor(),title:launch.course.title+' | Holistic House',description:launch.intro,
  alternates:{canonical:coachCourseLaunchHref(locale,program),languages:Object.fromEntries(COACH_COMPARISON_LOCALES.map(lang=>[lang,coachCourseLaunchHref(lang,program)]))}}
}
export default async function CoachCourseLaunchPage({params,searchParams}){
 const {locale,program}=await params
 const launch=getCoachCourseLaunch(locale,program)
 if(!launch)notFound()
 const query=await searchParams
 if(NEW_COACH_OFFER_IDS.includes(program)){
 const course=launch.course,t=publicCoachOfferCopy(locale),coach=normalizeLaunchCoach(query?.coach)
 const startHref=program==='basic-coaching'?coachCourseEntryHref(locale,'clarity',coach):program==='personality-assessment'?coachCourseEntryHref(locale,'self-discovery',coach):null
 const note=program==='personality-assessment'?({en:'Reflective self-assessment, not a clinical diagnosis.',ru:'Самопознание и самооценка, не клиническая диагностика.',es:'Autoevaluación reflexiva, no diagnóstico clínico.'})[locale]:null
 return <CourseLanding lang={locale} id={program} title={course.title} description={course.description} price={course.price} count={course.count} minutes={course.durationMinutes} startHref={startHref} startLabel={program==='personality-assessment'?t.open:t.start} preview={!startHref} unavailableLabel={!startHref?t.soon:undefined} footer={course.variants||note?<>{course.variants?.map(v=><p key={v.id}>{publicCoachVariantSummary(locale,v)}</p>)}{note&&<p>{note}</p>}</>:null}/>
 }
 if(program==='inner-power')return <InnerPowerCourse locale={locale}/>
 if(launch.course.previewOnly)return <PsychosomaticsCoursePreview locale={locale}/>
 if(program==='express-relax')return <ExpressRelaxCourse locale={locale}/>
 if(program==='self-discovery')return <SelfDiscoveryCourse locale={locale}/>
 if(launch.course.id!==program)permanentRedirect(coachCourseLaunchHref(locale,launch.course.id,query?.coach))
 return <MyCoachCourseLaunch key={locale+':'+program+':'+normalizeLaunchCoach(query?.coach)} launch={launch} initialCoach={normalizeLaunchCoach(query?.coach)}/>
}
