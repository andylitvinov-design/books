import {coachCourseTitle} from '@/lib/coaching/course-catalog.mjs'
import {notFound} from 'next/navigation'
import SelfDiscovery from '@/components/app/self-discovery'
import PersonalityV16RussianHub from '@/components/app/personality-v16-russian-hub'
import {discoveryTheme,discoveryView} from '@/lib/app/self-discovery-themes.mjs'
import {discoveryV4Session} from '@/lib/app/self-discovery-v4-catalog.mjs'
import {parseV13Lesson} from '@/lib/app/personality-v13-lesson-flow.mjs'
import {parseDiscoveryTab} from '@/lib/app/discovery-course-tabs.mjs'
export const dynamic='force-dynamic'
export const revalidate=0
export async function generateMetadata({params}){
 const {locale}=await params
 return {title:coachCourseTitle('self-discovery',locale)+' | Holistic House',robots:{index:false,follow:false},referrer:'no-referrer'}
}
export default async function SelfDiscoveryPage({params,searchParams}){
 const {locale}=await params
 if(!['en','ru','es'].includes(locale))notFound()
 const query=await searchParams
 if(query?.version==='16'){
  if(locale!=='ru')notFound()
  const lesson=query.lesson===undefined?null:parseV13Lesson(query.lesson)
  if(query.lesson!==undefined&&!lesson)notFound()
  return <PersonalityV16RussianHub initialLesson={lesson} initialPractice={Boolean(lesson)&&query.phase==='practice'}/>
 }
 const session=query?.session
 const v13Lesson=query?.version==='13'?parseV13Lesson(query?.lesson):null
 if(query?.version==='13'&&query?.lesson!==undefined&&!v13Lesson)notFound()
 if(session!==undefined&&!discoveryV4Session(session))notFound()
 return <SelfDiscovery locale={locale} initialTheme={discoveryTheme(query?.theme===undefined?'wellbeing':query.theme)} initialView={discoveryView(query?.view)} initialSession={session||null} initialV13Results={query?.version==='13'&&query?.tab==='results'&&!v13Lesson} initialV13Tab={query?.version==='13'&&!v13Lesson?parseDiscoveryTab(query?.tab):null} initialV13Lesson={v13Lesson} initialV13Practice={query?.phase==='practice'&&Boolean(v13Lesson)} initialV13Audio={query?.audio==='1'&&Boolean(v13Lesson)} initialV4={Boolean(session)||(!query?.theme&&!query?.view)} initialVersion={session?discoveryV4Session(session).curriculumVersion:query?.version==='6'?6:query?.version==='13'?13:8}/>
}
