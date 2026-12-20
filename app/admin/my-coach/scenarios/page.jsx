import Link from 'next/link'
import {redirect} from 'next/navigation'
import {requireAdminActor} from '@/lib/prescriptions/admin'
import {transaction} from '@/lib/app/database'
import {getAppConfig} from '@/lib/app/config'
import {STANDARD_SCENARIO_RUNTIME_ROWS as rows} from '@/lib/coaching/scenario-modules/runtime-index.mjs'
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
  const saved=await listSources()
  return <main className={styles.page} data-hh-design="holistic-light">
    <Link href="/admin/my-coach/coaches">Коучи</Link> · <Link href="/admin/learning/protocols">Проверка протоколов</Link>
    <h1>Сценарии</h1>
    <p>Стандартные сессии · 20 минут. Версия протокола показывает регистрацию в базе. Голосовой запуск проверяется отдельно.</p>
    {saved.error && <p role="alert">{saved.error}</p>}
    <Editor rows={rows} initial={saved.drafts ?? []} heads={heads}/>
    {heads ? <details className={styles.panel}><summary>Все версии протоколов в работе ({heads.length})</summary>
      {heads.map(h=><p key={JSON.stringify(h)} style={{overflowWrap:'anywhere'}}>{h.session_id} · {h.release_id || 'основная'} · {h.version}</p>)}
    </details> : <p role="alert">Не удалось проверить протоколы.</p>}
  </main>
}
