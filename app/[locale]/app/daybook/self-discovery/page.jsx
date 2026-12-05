import {coachCourseTitle} from '@/lib/coaching/course-catalog.mjs'
import {notFound} from 'next/navigation'
import SelfDiscovery from '@/components/app/self-discovery'
import {discoveryTheme,discoveryView} from '@/lib/app/self-discovery-themes.mjs'
import {discoveryV4Session} from '@/lib/app/self-discovery-v4-catalog.mjs'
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
 const session=query?.session
 if(session!==undefined&&!discoveryV4Session(session))notFound()
 return <SelfDiscovery locale={locale} initialTheme={discoveryTheme(query?.theme===undefined?'wellbeing':query.theme)} initialView={discoveryView(query?.view)} initialSession={session||null} initialV4={Boolean(session)||(!query?.theme&&!query?.view)} initialVersion={session?discoveryV4Session(session).curriculumVersion:query?.version==='6'?6:query?.version==='13'?13:8}/>
}
