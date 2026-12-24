import Link from 'next/link'
import {redirect} from 'next/navigation'
import {requireAdminActor} from '@/lib/prescriptions/admin'
import {transaction} from '@/lib/app/database'
import {getAppConfig} from '@/lib/app/config'
import {STANDARD_SCENARIO_RUNTIME_ROWS as rows} from '@/lib/coaching/scenario-modules/runtime-index.mjs'
import {thematicScenarioVersion} from '@/lib/coaching/session-blueprint.mjs'
import {compareStandardProtocolVersions,summarizeStandardProtocolRegistration} from '@/lib/coaching/studio-protocol-registration.mjs'
import {openCoachStudio} from '@/lib/app/my-coach-studio-drafts'
import {listSources} from './actions'
import Editor from './editor'
import styles from '../coaches/studio.module.css'

export const dynamic='force-dynamic'
export const metadata={title:'Сценарии · My Coach Studio',robots:{index:false,follow:false}}

export default async function Page() {
  const actor=await requireAdminActor()
  if (!actor) redirect('/admin/login')
  const heads=await transaction(getAppConfig(),actor,async db => (await db.query(
    "select session_id,release_id,version from app_private.protocol_template_heads order by session_id, release_id"
  )).rows).catch(()=>null)
  const [saved,coaches]=await Promise.all([listSources(),openCoachStudio()])
  const registry=summarizeStandardProtocolRegistration(rows,heads)
  const parity=compareStandardProtocolVersions(rows,registry.registered,thematicScenarioVersion)
  return <main className={styles.page} data-hh-design="holistic-light">
    <Link href="/admin/my-coach/coaches">Коучи</Link> · <Link href="/admin/my-coach/scenarios/courses">Собрать курс</Link> · <Link href="/admin/learning/protocols">Проверка протоколов</Link>
    <h1>Сценарии</h1>
    <p>Стандартные сессии · 20 минут. Версия протокола показывает регистрацию в базе. Голосовой запуск проверяется отдельно.</p>
    {saved.error && <p role="alert">{saved.error}</p>}
    {registry.available && <section className={styles.panel} aria-label="Регистрация протоколов">
      <p><strong>Протоколы: {registry.registered.length} из {rows.length} зарегистрированы</strong></p>
      <p>Версия совпадает с исходником: {parity.matching.length} из {registry.registered.length}. Это не проверка содержимого или голосового запуска.</p>
      {parity.different.length>0 && <details><summary>Версия отличается от исходника ({parity.different.length})</summary>
        <ul>{parity.different.map(({row,version,expected})=><li key={row.id}>{row.title.ru} · в базе {version}, в коде {expected}</li>)}</ul>
      </details>}
      {parity.unknown.length>0 && <details><summary>Нет версии в исходнике ({parity.unknown.length})</summary>
        <ul>{parity.unknown.map(row=><li key={row.id}>{row.title.ru} · {row.id}</li>)}</ul>
      </details>}
      {registry.missing.length>0 && <details><summary>Нет основного протокола ({registry.missing.length})</summary>
        <ul>{registry.missing.map(row=><li key={row.id}>{row.title.ru} · {row.id}</li>)}</ul>
      </details>}
      {registry.ambiguous.length>0 && <details><summary>Запись требует проверки ({registry.ambiguous.length})</summary>
        <ul>{registry.ambiguous.map(row=><li key={row.id}>{row.title.ru} · {row.id}</li>)}</ul>
      </details>}
    </section>}
    <Editor rows={rows} initial={saved.drafts ?? []} heads={heads} coaches={coaches.drafts ?? []}/>
    {heads ? <details className={styles.panel}><summary>Все версии протоколов в работе ({heads.length})</summary>
      {heads.map(h=><p key={JSON.stringify(h)} style={{overflowWrap:'anywhere'}}>{h.session_id} · {h.release_id || 'основная'} · {h.version}</p>)}
    </details> : <p role="alert">Не удалось проверить протоколы.</p>}
  </main>
}
