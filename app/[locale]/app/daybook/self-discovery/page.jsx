import {coachCourseTitle} from '@/lib/coaching/course-catalog.mjs'
import {notFound} from 'next/navigation'
import SelfDiscovery from '@/components/app/self-discovery'
import {discoveryTheme,discoveryView} from '@/lib/app/self-discovery-themes.mjs'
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
 return <SelfDiscovery locale={locale} initialTheme={discoveryTheme(query?.theme===undefined?'wellbeing':query.theme)} initialView={discoveryView(query?.view)}/>
}
