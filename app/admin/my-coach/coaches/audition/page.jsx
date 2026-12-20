import {notFound, redirect} from 'next/navigation'
import {openCoachStudio} from '@/lib/app/my-coach-studio-drafts'
import {studioAuditionChoice} from '@/lib/coaching/coach-studio-audition.mjs'
import StagedCoachAudition from '@/components/staged-coach-audition'
import styles from '../studio.module.css'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Закрытая проба · My Coach Studio',
  robots: {index: false, follow: false},
  referrer: 'no-referrer',
}

export default async function CoachStudioAuditionPage({searchParams}) {
  const {draft: id, revision, lang} = await searchParams
  if (typeof id !== 'string') notFound()
  const result = await openCoachStudio(id)
  if (result.status === 'forbidden') redirect('/admin/login')
  if (result.status === 'not_found') notFound()
  if (result.status !== 'ok') return <main className={styles.page}>
    <p role="status">Хранилище черновиков недоступно.</p>
  </main>
  const {draft} = result
  const choice = revision === String(draft.revision) ? studioAuditionChoice(draft, lang).choice : null
  if (!choice) return <main className={styles.page}>
    <p role="status">Эта ревизия недоступна для пробы. Откройте актуальный черновик.</p>
    <a href={'/admin/my-coach/coaches/' + draft.id}>К черновику</a>
  </main>

  return <StagedCoachAudition key={`${draft.id}:${draft.revision}:${lang}`} locale={lang} studioDraftId={draft.id} studioChoice={choice}/>
}
