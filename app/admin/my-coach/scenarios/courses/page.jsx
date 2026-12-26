import Link from 'next/link'
import {redirect} from 'next/navigation'
import {requireAdminActor} from '@/lib/prescriptions/admin'
import {STANDARD_SCENARIO_RUNTIME_ROWS as rows} from '@/lib/coaching/scenario-modules/runtime-index.mjs'
import {listSources,listStudioCourses} from '../actions'
import Courses from './editor'
import styles from '../../coaches/studio.module.css'

export const dynamic='force-dynamic'
export const metadata={title:'Курсы · My Coach Studio',robots:{index:false,follow:false}}
export default async function CourseStudioPage(){
  if(!await requireAdminActor())redirect('/admin/login')
  const [courses,scenarios]=await Promise.all([listStudioCourses(),listSources()])
  const builtIn=rows.map(row=>({kind:'standard',id:row.id,title:row.title.ru??row.slug}))
  const own=(scenarios.drafts??[]).map(row=>({kind:'draft',id:row.id,revision:row.revision,title:row.source.title?.ru||row.source.slug}))
  return <main className={styles.page} data-hh-design="holistic-light">
    <nav><Link href="/admin/my-coach/coaches">Коучи</Link> · <Link href="/admin/my-coach/scenarios">Сценарии</Link></nav>
    <h1>Курсы</h1>
    <p>Соберите курс из отдельных сценариев. Порядок можно менять, не правя сами сценарии.</p>
    {courses.error||scenarios.error ? <p role="alert">{courses.error||scenarios.error}</p>
      : <Courses initial={courses.courses} options={[...own,...builtIn]}/>}
  </main>
}
