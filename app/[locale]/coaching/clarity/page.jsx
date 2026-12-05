import {notFound} from 'next/navigation'
import {ClarityDetails} from '@/components/app/clarity-program'
import {coachCourseTitle} from '@/lib/coaching/course-catalog.mjs'
export async function generateMetadata({params}){
 const {locale}=await params
 return {title:coachCourseTitle('clarity',locale)+' | Holistic House'}
}
// Old bookmarks retain their localized course details.
export default async function ClarityPage({params}){
 const {locale}=await params
 if(!['en','ru','es'].includes(locale))notFound()
 return <ClarityDetails locale={locale}/>
}
