import {standardCoachPortraitHref} from '@/lib/coaching/coach-profile-navigation.mjs'
import {getScenarioModule} from '@/lib/coaching/scenario-module-catalog.mjs'
import {discoveryLesson} from '@/lib/app/self-discovery-lessons.mjs'
import {approvedExpressProvider} from '@/lib/app/coach-express-relay.js'
import {clarityResumeRunId} from '@/lib/coaching/clarity-resume-scope.mjs'
import {clarityDay} from '@/lib/coaching/clarity-course.mjs'
import { notFound,redirect } from 'next/navigation'
import { PublicSiteHeader } from '@/components/public-site-header'
import PublicCoachingDiscovery from '@/components/public-coaching-discovery'
import StagedCoachAudition from '@/components/staged-coach-audition'
import {readStagedAuditionQuery} from '@/lib/coaching/staged-audition-navigation.mjs'
import { getPublicCoachingCatalog } from '@/lib/coaching/public-coaching-catalog'
import {sexGuidedEntry} from '@/lib/coaching/sex-coaching-guided-catalog.mjs'
import {sexGuidedRequested} from '@/lib/coaching/sex-coaching-guided-flow.mjs'
import {coachCourseLaunchHref} from '@/lib/coach-course-launch.mjs'
import { resolveCoachSelection } from '@/lib/coaching/persona-registry.mjs'
import {businessDaybookCoachSession} from '@/lib/coaching/business-daybook-coach-scenarios.mjs'
import { goalTopicById } from '@/lib/coaching/coach-program-topics.mjs'
import {coachChannelEntry} from '@/lib/coaching/goal-entry-link.mjs'
import styles from './page.module.css'
import { metadataBaseFor } from '@/data/site-metadata'

export const dynamic='force-dynamic'
export const revalidate=0

const metadata={
 en:{title:'Self-guided coaching sessions | Holistic House',
   description:'Find free coaching sessions, ancient goal planning and personal coaching by topic, time, format or your own question.'},
 ru:{title:'Самостоятельные коучинг-сессии | Holistic House',
   description:'Разные коучинг-сессии в одной гостиной: бесплатные модели, авторские курсы, личный коучинг. Фильтры и подбор по вашему запросу.'},
 es:{title:'Sesiones de coaching autoguiado | Holistic House',
   description:'Descubre modelos de coaching gratis, cursos simbólicos y sesiones con Andrey filtrados por tema, tiempo o tu propia pregunta.'},
}
const locales=['en','ru','es']
export function generateStaticParams(){return locales.map(locale=>({locale}))}
export async function generateMetadata({params,searchParams}){
 const {locale}=await params
 if((await searchParams)?.audition!==undefined)return {title:'Coach voice audition',robots:{index:false,follow:false}}
 if(!locales.includes(locale))return {title:'Not found',robots:{index:false}}
 return {metadataBase:metadataBaseFor(),...metadata[locale],
  alternates:{canonical:'/'+locale+'/coaching/sessions',languages:{
    en:'/en/coaching/sessions',ru:'/ru/coaching/sessions',es:'/es/coaching/sessions','x-default':'/en/coaching'}}}
}
export default async function PublicCoachingPage({params,searchParams}){
 const {locale}=await params
 if(!locales.includes(locale))notFound()
 const query=await searchParams
 if(query?.audition!==undefined){
  const audition=readStagedAuditionQuery(query,locale)
  if(!audition)notFound()
  if(audition.personaId){
   const {stagedCoachAuditionDescriptor}=await import('@/lib/coaching/staged-coach-audition.mjs')
   if(!stagedCoachAuditionDescriptor(audition.personaId,locale))notFound()
  }
  return <div className={styles.fullWidth} lang={locale} data-coaching-full-width><StagedCoachAudition key={locale+':'+(audition.personaId||'all')} locale={locale} initialPersonaId={audition.personaId}/></div>
 }
 if(sexGuidedRequested(query)){
   const entry=sexGuidedEntry(query)
   if(!entry)notFound()
   // A separate explicit guest scope using the existing runner; no live
   // persona selection, database, memory lookup or provider is initialized.
   return <div className={styles.fullWidth} lang={locale} data-coaching-full-width>
     <div className={styles.header}><PublicSiteHeader locale={locale}/></div>
     <PublicCoachingDiscovery key={entry.scheme.schemeKey} locale={locale} catalog={entry.catalog} guidedEntry={entry.scheme}/>
   </div>
 }
 const discoveryContext=discoveryLesson(query?.selfDiscoveryLesson)
 const selection=resolveCoachSelection(query)
 const channelEntry=coachChannelEntry(query)
 if(channelEntry&&(channelEntry.invalid||!selection||['clarityDay','courseRunId','goalCourse','businessCourse','businessRunId','acquaintance','greetingProgram','greetingTopic','expressRelax','selfDiscoveryLesson'].some(k=>query?.[k]!==undefined)))notFound()
 const day=clarityDay(query?.clarityDay),courseRunId=clarityResumeRunId(query?.courseRunId)
 const goalCourseId=goalTopicById(query?.goalCourse)?.id??null
 const continueAcquaintance=query?.acquaintance==='continue'
 if((query?.clarityDay!==undefined&&!day)||(query?.goalCourse!==undefined&&(!goalCourseId||day)))notFound()
 if(query?.courseRunId!==undefined&&(!day||!courseRunId||!selection))notFound()
 if(query?.acquaintance!==undefined&&(!continueAcquaintance||!selection||day||goalCourseId||courseRunId||query?.businessCourse!==undefined||query?.businessRunId!==undefined))notFound()
 if(selection&&!day&&!query?.goalCourse&&!courseRunId&&!continueAcquaintance&&query?.businessCourse===undefined&&query?.businessRunId===undefined){
   const previous=query?.greetingProgram
   if(['love','health'].includes(previous))redirect(coachCourseLaunchHref(locale,previous,selection.personaId))
 }
 const personaSelection=selection?{...selection,clarityDay:day,courseRunId,continueAcquaintance,channelEntry}:null
 const businessRunId=clarityResumeRunId(query?.businessRunId)
 const businessCourseId=typeof query?.businessCourse==='string'&&businessDaybookCoachSession(query?.businessCourse)?.id
 if(query?.businessRunId!==undefined&&(!businessRunId||!businessCourseId))notFound()
 if(query?.businessCourse!==undefined&&(!businessRunId||!businessCourseId||!selection||day||courseRunId||goalCourseId||query?.greetingTopic!==undefined||query?.greetingProgram!==undefined))notFound()
 // Normalize unbound shared practice links before mounting the player.
 // Keep signed return, draft recovery and course-bound requests in their own scope.
 if(selection&&goalCourseId&&!day&&!courseRunId&&!businessRunId&&!channelEntry&&
    Object.keys(query).every(key=>['coach','goalCourse','method','warmth','directness','pace','depth'].includes(key))){
   const portrait=standardCoachPortraitHref(locale,selection.personaId,goalCourseId,query)
   if(portrait)redirect(portrait)
 }
 const scenarioModule=getScenarioModule(goalCourseId)
 if(scenarioModule){
  if(!selection||day||courseRunId||businessCourseId||businessRunId||continueAcquaintance||query?.greetingProgram!==undefined||query?.greetingTopic!==undefined)notFound()
  redirect(scenarioModule.href(locale,selection.personaId))
 }
 let catalog=null
 try{
   // Read exactly the same published, reviewed Supabase reference catalog used
   // by the private course. No client identity, answers, CRM or account record.
   catalog=await getPublicCoachingCatalog()
 }catch{
   // Keep booking/help reachable if the backend is temporarily unavailable.
 }
 return <div className={styles.fullWidth} lang={locale} data-coaching-full-width>
   {!personaSelection&&<div className={styles.header}><PublicSiteHeader locale={locale}/></div>}
   <PublicCoachingDiscovery discoveryContext={discoveryContext?discoveryContext.title[locale]:null} expressAvailable={Boolean(approvedExpressProvider)} locale={locale} catalog={catalog} personaSelection={personaSelection} goalCourseId={goalCourseId} businessCourseId={businessCourseId||null} businessRunId={businessRunId}/>
 </div>
}
