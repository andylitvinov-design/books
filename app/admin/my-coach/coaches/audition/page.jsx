import {notFound, redirect} from 'next/navigation'
import {loadStudioAudition,openCoachStudio} from '@/lib/app/my-coach-studio-drafts'
import {studioAuditionSelection,studioAuditionChoice} from '@/lib/coaching/coach-studio-audition.mjs'
import StagedCoachAudition from '@/components/staged-coach-audition'
import {requireAdminActor} from '@/lib/prescriptions/admin'
import styles from '../studio.module.css'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Закрытая проба · My Coach Studio',
  robots: {index: false, follow: false},
  referrer: 'no-referrer',
}

export default async function CoachStudioAuditionPage({searchParams}) {
  const {draft: id, revision, lang, scenario, scenarioRevision} = await searchParams
  if (scenario !== undefined || scenarioRevision !== undefined) {
    const actor = await requireAdminActor()
    if (!actor) redirect('/admin/login')
    let choice, issue
    try {
      const entry = studioAuditionSelection({
        draftId: id, revision: Number(revision), locale: lang,
        scenario: {id: scenario, revision: Number(scenarioRevision)},
      })
      choice = (await loadStudioAudition(actor, entry)).studioAudition.choice
    } catch (error) {
      issue = {
        NATIVE_TOKEN_STUDIO_SCENARIO_INTERACTIVE: 'Для интерактивных полей нужна проверка в полном сценарии.',
        NATIVE_TOKEN_STUDIO_SCENARIO_INVALID: 'Компилятор отклонил сохранённый сценарий.',
        NATIVE_TOKEN_STUDIO_SCENARIO_REVISION_CHANGED: 'Ревизия сценария изменилась.',
        NATIVE_TOKEN_STUDIO_REVISION_CHANGED: 'Ревизия коуча изменилась.',
        NATIVE_TOKEN_STUDIO_PHOTO_REQUIRED: 'Загрузите фото коуча и подтвердите права.',
        NATIVE_TOKEN_STUDIO_PASSPORT_REQUIRED: 'Заполните паспорт и оценки коуча.',
        NATIVE_TOKEN_STUDIO_VOICE_REQUIRED: 'Выберите голос коуча для этого языка и сохраните.',
      }[error.code]
    }
    if (choice) return <StagedCoachAudition
      key={[id, choice.revision, choice.scenario.id, choice.scenario.revision, lang].join(':')}
      locale={lang} studioDraftId={id} studioChoice={choice}/>
    return <main className={styles.page}>
      <p role="status">{issue ?? 'Закрытая проба сценария недоступна.'}</p>
      <a href="/admin/my-coach/scenarios">К сценариям</a>
    </main>
  }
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

  return <StagedCoachAudition key={[draft.id, draft.revision, lang].join(':')}
    locale={lang} studioDraftId={draft.id} studioChoice={choice}/>
}
