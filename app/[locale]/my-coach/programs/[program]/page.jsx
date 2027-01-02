import {standardCoachPortraitHref} from '@/lib/coaching/coach-profile-navigation.mjs'
import EroticFantasiesLanding from '@/components/erotic-fantasies-landing'
import {resolveScenarioModuleRenderer} from '@/components/scenario-module-renderers'
import {getScenarioModule,scenarioModuleIds} from '@/lib/coaching/scenario-module-catalog.mjs'
import BrightMindCourse from '@/components/bright-mind-course'
import PublicCoachProgramLanding from '@/components/public-coach-program-landing'
import {NEW_COACH_OFFER_IDS} from '@/lib/coaching/public-coach-offers.mjs'
import InnerPowerCourse from '@/components/inner-power-course'
import SelfDiscoveryCourse from '@/components/self-discovery-course'
import PsychosomaticsCoursePreview from '@/components/psychosomatics-course-preview'
import ExpressRelaxCourse from '@/components/express-relax-course'
import {notFound,permanentRedirect,redirect} from 'next/navigation'
import {hasVoicePracticeEntry,meditationLiveEntry} from '@/lib/coaching/meditation-live-entry.mjs'
import {TAROT_SESSION_ID} from '@/lib/coaching/coach-tarot-session-id.mjs'
import {standardScenarioTopic} from '@/lib/coaching/standard-scenario-public.mjs'
import Link from 'next/link'
import {metadataBaseFor} from '@/data/site-metadata'
import {COACH_LAUNCH_IDS,COACH_COMPARISON_LOCALES} from '@/lib/coach-program-comparison.mjs'
import {getCoachCourseLaunch,normalizeLaunchCoach,coachCourseLaunchHref} from '@/lib/coach-course-launch.mjs'
import MyCoachCourseLaunch from '@/components/my-coach-course-launch'

export function generateStaticParams(){return COACH_COMPARISON_LOCALES.flatMap(locale=>[...new Set([...COACH_LAUNCH_IDS,...scenarioModuleIds])].map(program=>({locale,program})))}
export async function generateMetadata({params}){
 const {locale,program}=await params
 const scenario=getScenarioModule(program)
 if(scenario&&COACH_COMPARISON_LOCALES.includes(locale)){const card=scenario.card(locale);return {title:card.cta+' | Holistic House',description:card.description,robots:{index:false}}}
 const topic=standardScenarioTopic(program)||(program==='tarot-session'?standardScenarioTopic(TAROT_SESSION_ID):null)
 if(topic&&COACH_COMPARISON_LOCALES.includes(locale))return {title:topic.title[locale]+' | Holistic House',description:topic.description[locale],robots:{index:false}}
 const launch=getCoachCourseLaunch(locale,program)
 if(!launch)return {title:'Not found',robots:{index:false}}
 return {metadataBase:metadataBaseFor(),title:launch.course.title+' | Holistic House',description:launch.intro,
  alternates:{canonical:coachCourseLaunchHref(locale,program),languages:Object.fromEntries(COACH_COMPARISON_LOCALES.map(lang=>[lang,coachCourseLaunchHref(lang,program)]))}}
}
export default async function CoachCourseLaunchPage({params,searchParams}){
 const {locale,program}=await params
 const scenario=getScenarioModule(program)
 if(scenario||standardScenarioTopic(program)||hasVoicePracticeEntry(program)){
  const query=await searchParams,coach=normalizeLaunchCoach(query?.coach)
  if(!COACH_COMPARISON_LOCALES.includes(locale)||query?.coach!==undefined&&query.coach!==coach)notFound()
  const live=meditationLiveEntry(program,locale,coach)
  // Historical local entries remain reachable only by an explicit archive
  // link for a saved draft. New starts go straight to the coach portrait.
  if(live&&(!scenario||query?.view!=='archive')){
   if(live.href)redirect(standardCoachPortraitHref(locale,coach,live.target)||live.href)
   return <main data-coach-module-voice-unavailable lang={locale} style={{maxWidth:620,margin:'32px auto',padding:16}}>
    <h1>La sesión de voz aún no está disponible en español</h1>
    <p>Puedes abrir la misma sesión con el mismo coach en inglés o ruso.</p>
    <p><Link href={live.alternatives[0]} prefetch={false}>Abrir en inglés</Link></p>
    <p><Link href={live.alternatives[1]} prefetch={false}>Abrir en ruso</Link></p>
   </main>
  }
 }
 if(scenario){
  // Editorial registration is not provider admission. Only this existing local renderer is wired.
  const Renderer=resolveScenarioModuleRenderer(scenario)
  if(!Renderer||!COACH_COMPARISON_LOCALES.includes(locale))notFound()
  const query=await searchParams,coach=normalizeLaunchCoach(query?.coach)
  if(query?.coach!==undefined&&query.coach!==coach)notFound()
  // Google continuation requires the same explicit coach as the renderer.
  // Canonicalize shared bare links instead of presenting an unreturnable start.
  if(query?.coach===undefined){
   const canonical=scenario.href(locale,coach)
   permanentRedirect(program==='new-year-dream-session'&&query?.view==='archive'?canonical+'&view=archive':canonical)
  }
  return <Renderer key={scenario.release+':'+locale+':'+coach} locale={locale} coachId={coach} scenarioId={scenario.id}/>
 }
 const launch=getCoachCourseLaunch(locale,program)
 if(!launch)notFound()
 const query=await searchParams
 if(program==='bright-mind-coaching')return <BrightMindCourse locale={locale} tradition={query?.tradition} course={launch.course}/>
 if(program==='personality-assessment')return <SelfDiscoveryCourse locale={locale} publicId="personality-assessment"/>
 if(program==='erotic-fantasies')return <EroticFantasiesLanding locale={locale} course={launch.course} coach={normalizeLaunchCoach(query?.coach)}/>
 if(NEW_COACH_OFFER_IDS.includes(program))return <PublicCoachProgramLanding locale={locale} course={launch.course} coach={normalizeLaunchCoach(query?.coach)} variant={query?.variant}/>
 if(program==='inner-power')return <InnerPowerCourse locale={locale}/>
 if(launch.course.previewOnly)return <PsychosomaticsCoursePreview locale={locale}/>
 if(program==='express-relax')return <ExpressRelaxCourse locale={locale} coach={query?.coach===undefined?undefined:typeof query.coach==='string'?query.coach:''}/>
 if(program==='self-discovery')return <SelfDiscoveryCourse locale={locale}/>
 if(launch.course.id!==program)permanentRedirect(coachCourseLaunchHref(locale,launch.course.id,query?.coach))
 // Clarity's LCP is the CSS background of the course header. Expose its
 // existing URL to the preload scanner only on the canonical course page.
 return <>
  {program==='clarity'&&<link rel="preload" as="image" href="/images/holistic-house/reiki-approved-sunrise-v3.webp" fetchPriority="high"/>}
  <MyCoachCourseLaunch key={locale+':'+program+':'+normalizeLaunchCoach(query?.coach)} launch={launch} initialCoach={normalizeLaunchCoach(query?.coach)}/>
 </>
}
