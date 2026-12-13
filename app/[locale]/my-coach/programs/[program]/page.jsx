import EroticFantasiesLanding from '@/components/erotic-fantasies-landing'
import BrightMindCourse from '@/components/bright-mind-course'
import PublicCoachProgramLanding from '@/components/public-coach-program-landing'
import {NEW_COACH_OFFER_IDS} from '@/lib/coaching/public-coach-offers.mjs'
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
 if(program==='bright-mind-coaching')return <BrightMindCourse locale={locale} tradition={query?.tradition} course={launch.course}/>
 if(program==='personality-assessment')return <SelfDiscoveryCourse locale={locale} publicId="personality-assessment"/>
 if(program==='erotic-fantasies')return <EroticFantasiesLanding locale={locale} course={launch.course} coach={normalizeLaunchCoach(query?.coach)}/>
 if(NEW_COACH_OFFER_IDS.includes(program))return <PublicCoachProgramLanding locale={locale} course={launch.course} coach={normalizeLaunchCoach(query?.coach)} variant={query?.variant}/>
 if(program==='inner-power')return <InnerPowerCourse locale={locale}/>
 if(launch.course.previewOnly)return <PsychosomaticsCoursePreview locale={locale}/>
 if(program==='express-relax')return <ExpressRelaxCourse locale={locale} coach={normalizeLaunchCoach(query?.coach)}/>
 if(program==='self-discovery')return <SelfDiscoveryCourse locale={locale}/>
 if(launch.course.id!==program)permanentRedirect(coachCourseLaunchHref(locale,launch.course.id,query?.coach))
 return <MyCoachCourseLaunch key={locale+':'+program+':'+normalizeLaunchCoach(query?.coach)} launch={launch} initialCoach={normalizeLaunchCoach(query?.coach)}/>
}
