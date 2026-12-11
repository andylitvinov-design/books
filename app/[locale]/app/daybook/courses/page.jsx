import Link from 'next/link'
import {notFound} from 'next/navigation'
import {DISCOVERY_COURSE_IDS,discoveryCourseDefinition,discoveryCourseHref,discoveryCourseReleased} from '@/lib/app/discovery-course-registry.mjs'
export const dynamic='force-dynamic'
export const metadata={robots:{index:false,follow:false},referrer:'no-referrer'}
export default async function CoursesPage({params}){
 const {locale}=await params
 if(!['ru','en','es'].includes(locale))notFound()
 const t={ru:['Мои курсы','Открыть курс','Посмотреть программу'],en:['My courses','Open course','View programme'],es:['Mis cursos','Abrir curso','Ver programa']}[locale]
 return <main className="hh-app"><section className="hh-panel"><h1>{t[0]}</h1></section>{DISCOVERY_COURSE_IDS.map(id=>{const course=discoveryCourseDefinition(id);return <section className="hh-panel" key={id}><h2>{course.title[locale]}</h2><Link className="hh-primary" href={discoveryCourseHref(locale,id)} prefetch={false}>{course.legacy||discoveryCourseReleased(course,process.env)?t[1]:t[2]}</Link></section>})}</main>
}
