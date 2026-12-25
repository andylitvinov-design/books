import {COACH_STUDIO_ID, coachStudioSettingsTemplate} from '@/lib/coaching/coach-studio-draft.mjs'
import {studioVoices} from '@/lib/coaching/coach-studio-voices.mjs'
import {randomUUID} from 'node:crypto'
import {notFound, redirect} from 'next/navigation'
import {openCoachStudio, studioEditorView} from '@/lib/app/my-coach-studio-drafts'
import {requireAdminActor} from '@/lib/prescriptions/admin'
import {coachStudioCardsApproved} from '@/lib/app/my-coach-studio-public'
import Editor from './editor'
import styles from '../studio.module.css'

export const dynamic = 'force-dynamic'
export const metadata = {title: 'Черновик коуча · My Coach Studio', robots: {index: false, follow: false}, referrer: 'no-referrer'}

export default async function CoachStudioEditorPage({params, searchParams}) {
  const {id} = await params
  if (id === 'new') {
    if (!await requireAdminActor()) redirect('/admin/login')
    const {copy} = (await searchParams) ?? {}
    let content = {}, copiedSettings = false
    if (copy !== undefined) {
      if (typeof copy !== 'string' || !COACH_STUDIO_ID.test(copy)) notFound()
      const source = await openCoachStudio(copy)
      if (source.status === 'forbidden') redirect('/admin/login')
      if (source.status === 'not_found') notFound()
      if (source.status !== 'ok') return <main className={styles.page}><p role="status">Не удалось загрузить настройки коуча. Исходный черновик не изменён.</p></main>
      content = coachStudioSettingsTemplate(source.draft.content)
      copiedSettings = true
    }
    return <Editor voices={studioVoices} initial={{id: randomUUID(), revision: 0, slug: '', content}}
      copiedSettings={copiedSettings} cardsApproved={coachStudioCardsApproved()} operationId={randomUUID()}/>
  }

  const result = await openCoachStudio(id)
  if (result.status === 'forbidden') redirect('/admin/login')
  if (result.status === 'not_found') notFound()
  if (result.status !== 'ok') return <main className={styles.page}><p role="status">Хранилище черновиков недоступно.</p></main>
  return <Editor voices={studioVoices} initial={studioEditorView(result.draft)} releases={result.releases}
    cardsApproved={coachStudioCardsApproved()} operationId={randomUUID()}/>
}
