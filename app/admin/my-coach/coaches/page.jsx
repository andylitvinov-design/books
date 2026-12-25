import Link from 'next/link'
import {redirect} from 'next/navigation'
import {openCoachStudio} from '@/lib/app/my-coach-studio-drafts'
import styles from './studio.module.css'
import CoachStudioList from './studio-list'

export const dynamic = 'force-dynamic'
export const metadata = {title: 'My Coach Studio · Holistic House', robots: {index: false, follow: false}, referrer: 'no-referrer'}

export default async function CoachStudioPage() {
  const result = await openCoachStudio()
  if (result.status === 'forbidden') redirect('/admin/login')
  return <main className={styles.page} data-hh-design="holistic-light">
    <p><Link href="/admin/tools">Админка</Link> / My Coach</p>
    <h1>Коучи</h1>
    <p><Link href="/admin/my-coach/scenarios">Сценарии и проверка протоколов</Link></p>
    {result.status !== 'ok'
      ? <p role="status">Хранилище черновиков недоступно.</p>
      : <>
        <p><Link className={styles.primary} href="/admin/my-coach/coaches/new">Новый коуч</Link></p>
        <CoachStudioList drafts={result.drafts}/>
      </>}
  </main>
}
