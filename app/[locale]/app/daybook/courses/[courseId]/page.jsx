import {notFound,redirect} from 'next/navigation'
import {parseCourseLesson} from '@/lib/app/business-course-navigation.mjs'
import {parseDiscoveryTab} from '@/lib/app/discovery-course-tabs.mjs'
import DiscoveryCourseHub from '@/components/app/discovery-course-hub'
import {discoveryCourseDefinition,discoveryCourseCatalog,discoveryCourseOutline,discoveryCourseReleased} from '@/lib/app/discovery-course-registry.mjs'
export const dynamic='force-dynamic'
export const revalidate=0
export async function generateMetadata({params}){
 const {locale,courseId}=await params
 return {title:(discoveryCourseDefinition(courseId)?.title[locale]||'Courses')+' | Holistic House',robots:{index:false,follow:false},referrer:'no-referrer'}
}
export default async function CoursePage({params,searchParams}){
 const {locale,courseId}=await params
 if(!['ru','en','es'].includes(locale)||!discoveryCourseDefinition(courseId))notFound()
 if(courseId==='self-discovery')redirect('/'+locale+'/app/daybook/self-discovery?version=13')
 const query=await searchParams
 const lesson=parseCourseLesson(query?.lesson)
 const tab=lesson?'feed':parseDiscoveryTab(query?.tab)||'feed'
 const catalog=discoveryCourseCatalog(courseId)
 return <DiscoveryCourseHub key={courseId+':'+locale+':'+lesson+':'+tab} initialLesson={lesson} initialTab={tab} locale={locale} outline={discoveryCourseOutline(courseId,locale)} released={discoveryCourseReleased(catalog,process.env)}/>
}
