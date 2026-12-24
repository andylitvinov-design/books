import Link from 'next/link'
import {redirect} from 'next/navigation'
import {openCoachStudio} from '@/lib/app/my-coach-studio-drafts'
import styles from './studio.module.css'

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
        {result.drafts.length === 0 ? <p>Черновиков пока нет.</p> :
          <ul className={styles.list}>{result.drafts.map(draft =>
            <li className={styles.panel} key={draft.id}>
              <Link href={'/admin/my-coach/coaches/' + draft.id}>{draft.name?.ru || draft.name?.en || draft.name?.es || draft.slug}</Link>
              <p>{draft.active_version ? 'Карточка опубликована · версия ' + draft.active_version :
                draft.reviewed_revision === draft.revision ? 'Проверен' : 'Черновик'} · ревизия {draft.revision}</p>
              <time dateTime={draft.updated_at}>{new Intl.DateTimeFormat('ru', {dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC'}).format(new Date(draft.updated_at))} UTC</time>
            </li>
          )}</ul>}
      </>}
  </main>
}
