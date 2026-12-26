import Link from 'next/link'
import {redirect} from 'next/navigation'
import {openCoachStudio} from '@/lib/app/my-coach-studio-drafts'
import styles from './studio.module.css'
import CoachStudioList from './studio-list'
import {coachStudioRuntimeReadiness} from '@/lib/coaching/coach-studio-runtime-readiness.mjs'

export const dynamic = 'force-dynamic'
export const metadata = {title: 'My Coach Studio · Holistic House', robots: {index: false, follow: false}, referrer: 'no-referrer'}

const motionLabels={'opening-and-listening':'Два одобренных видео: начало и слушание','single-silent-portrait':'Одно немое портретное видео','none':'Видео сессии не настроено'}
const gateLabels={mediaStaged:'Подготовка двух роликов',visualDeviceAccepted:'Приёмка на устройстве',acousticReviewed:'Акустическая проверка',runtimeWired:'Подключение двух роликов',publicAdmission:'Допуск комплекта'}
const voiceLabel=voice=>voice.approved?voice.approved+' · утверждён':voice.candidate?voice.candidate+' · кандидат':'Не выбран'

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
        <section aria-label="Готовность новых коучей">
          <h2>Новые коучи: голос и видео</h2>
          <p>Настройки из реестра текущей сборки. Это не подтверждение реального звонка.</p>
          <ul className={styles.list}>{coachStudioRuntimeReadiness().map(row=><li className={styles.panel} key={row.id}>
            <strong>{row.name}</strong> · {row.version}
            <p>{row.publicCard?'Карточка допущена':'Карточка не допущена'}</p>
            <p>RU: {voiceLabel(row.voice.ru)} · EN: {voiceLabel(row.voice.en)}</p>
            <p>Видео: {motionLabels[row.motion]}</p>
            {row.motionBlockedBy.length>0&&<p>Осталось: {row.motionBlockedBy.map(key=>gateLabels[key]).join(', ')}.</p>}
            <p>Двусторонний голос на устройстве: не проверен на этой странице.</p>
          </li>)}</ul>
        </section>
        <CoachStudioList drafts={result.drafts}/>
      </>}
  </main>
}
