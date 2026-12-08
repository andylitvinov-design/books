import {NEW_YEAR_DREAM_ID,newYearDreamScenario} from '@/lib/coaching/new-year-dream-session.mjs'
import {newYearDreamCard} from '@/lib/coaching/new-year-dream-entry.mjs'
import {coachSessionHref} from '@/lib/coaching/persona-registry.mjs'
import Link from 'next/link'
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

export function generateStaticParams(){return COACH_COMPARISON_LOCALES.flatMap(locale=>[...COACH_LAUNCH_IDS,NEW_YEAR_DREAM_ID].map(program=>({locale,program})))}
export async function generateMetadata({params}){
 const {locale,program}=await params
 if(program===NEW_YEAR_DREAM_ID&&COACH_COMPARISON_LOCALES.includes(locale)){const card=newYearDreamCard(locale);return {title:card.title+' | Holistic House',description:card.description,robots:{index:false}}}
 const launch=getCoachCourseLaunch(locale,program)
 if(!launch)return {title:'Not found',robots:{index:false}}
 return {metadataBase:metadataBaseFor(),title:launch.course.title+' | Holistic House',description:launch.intro,
  alternates:{canonical:coachCourseLaunchHref(locale,program),languages:Object.fromEntries(COACH_COMPARISON_LOCALES.map(lang=>[lang,coachCourseLaunchHref(lang,program)]))}}
}
export default async function CoachCourseLaunchPage({params,searchParams}){
 const {locale,program}=await params
 if(program===NEW_YEAR_DREAM_ID){
  if(!COACH_COMPARISON_LOCALES.includes(locale))notFound()
  const query=await searchParams,coach=normalizeLaunchCoach(query?.coach),card=newYearDreamCard(locale),scenario=newYearDreamScenario(locale)
  const preview={ru:'Сценарий подготовлен. Голосовая практика с личными ответами пока не подключена к разрешённому приватному каналу.',en:'The scenario is prepared. Personal live voice practice is not yet connected to an approved private channel.',es:'El escenario está preparado. La práctica personal por voz aún no está conectada a un canal privado autorizado.'}[locale]
  return <main style={{maxWidth:600,margin:'2rem auto',padding:'1.25rem',display:'grid',gap:'1rem'}}><p>My Coach · {card.duration}</p><h1>{card.title}</h1><p>{card.description}</p><p role="status">{preview}</p><ol>{scenario.stages.map(stage=><li key={stage.id}>{stage.title}</li>)}</ol><Link href={coachSessionHref(locale,coach)} prefetch={false}>{({ru:'Вернуться к выбранному коучу',en:'Return to selected coach',es:'Volver al coach elegido'})[locale]}</Link><Link href={'/'+locale+'/my-coach'}>{({ru:'Выбрать другого коуча',en:'Choose another coach',es:'Elegir otro coach'})[locale]}</Link></main>
 }
 const launch=getCoachCourseLaunch(locale,program)
 if(!launch)notFound()
 const query=await searchParams
 if(program==='bright-mind-coaching')return <BrightMindCourse locale={locale} tradition={query?.tradition} course={launch.course}/>
 if(program==='personality-assessment')return <SelfDiscoveryCourse locale={locale} publicId="personality-assessment"/>
 if(NEW_COACH_OFFER_IDS.includes(program))return <PublicCoachProgramLanding locale={locale} course={launch.course} coach={normalizeLaunchCoach(query?.coach)} variant={query?.variant}/>
 if(program==='inner-power')return <InnerPowerCourse locale={locale}/>
 if(launch.course.previewOnly)return <PsychosomaticsCoursePreview locale={locale}/>
 if(program==='express-relax')return <ExpressRelaxCourse locale={locale}/>
 if(program==='self-discovery')return <SelfDiscoveryCourse locale={locale}/>
 if(launch.course.id!==program)permanentRedirect(coachCourseLaunchHref(locale,launch.course.id,query?.coach))
 return <MyCoachCourseLaunch key={locale+':'+program+':'+normalizeLaunchCoach(query?.coach)} launch={launch} initialCoach={normalizeLaunchCoach(query?.coach)}/>
}
