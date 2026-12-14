import Link from 'next/link'
import {notFound} from 'next/navigation'
import {requireAdminRequest} from '@/lib/prescriptions/admin'
import {DISCOVERY_COURSE_IDS,discoveryCourseCatalog} from '@/lib/app/discovery-course-registry.mjs'
import DiscoveryCourseOwnerEditor from '@/components/app/discovery-course-owner-editor'
export const dynamic='force-dynamic'
export const revalidate=0
export const metadata={title:'Конструктор курсов | Holistic House',robots:{index:false,follow:false},referrer:'no-referrer'}
export default async function DiscoveryEditorPage(){
 if(!await requireAdminRequest())notFound()
 const courses=DISCOVERY_COURSE_IDS.filter(id=>discoveryCourseCatalog(id)).map(id=>({id,title:discoveryCourseCatalog(id).title.ru}))
 return <main className="hh-app"><section className="hh-panel"><Link href="/admin">К кабинету владельца</Link><h1>Конструктор курсов</h1><p>Один редактор для программ на общем ядре.</p><Link href="/admin/self-discovery-v16">Самопознание V16 · действующий редактор</Link></section><DiscoveryCourseOwnerEditor courses={courses}/></main>
}
