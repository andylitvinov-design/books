import Link from 'next/link'
import {redirect} from 'next/navigation'
import {requireAdminActor} from '@/lib/prescriptions/admin'
import {transaction} from '@/lib/app/database'
import {getAppConfig} from '@/lib/app/config'
import {STANDARD_SCENARIO_RUNTIME_ROWS as rows} from '@/lib/coaching/scenario-modules/runtime-index.mjs'
import {thematicScenarioVersion} from '@/lib/coaching/session-blueprint.mjs'
import {compareStandardProtocolContents,compareStandardProtocolVersions,summarizeStandardProtocolRegistration} from '@/lib/coaching/studio-protocol-registration.mjs'
import {standardScenarioCandidateTemplate} from '@/lib/coaching/protocol-template-seed.mjs'
import {openCoachStudio} from '@/lib/app/my-coach-studio-drafts'
import {listSources} from './actions'
import {listRegisteredStudioScenarios} from './release-actions'
import Editor from './editor'
import DynamicRuntimePreview from './dynamic-runtime-preview'
import DirectorRehearsal from './director-rehearsal'
import styles from '../coaches/studio.module.css'

export const dynamic='force-dynamic'
export const metadata={title:'Сценарии · My Coach Studio',robots:{index:false,follow:false}}

export default async function Page() {
  const actor=await requireAdminActor()
  if (!actor) redirect('/admin/login')
  const technicalHeads=await transaction(getAppConfig(),actor,async db => (await db.query(
    `select head.session_id,head.release_id,head.version,template.payload
      from app_private.protocol_template_heads head
      left join app_private.protocol_templates template on template.session_id=head.session_id
        and template.release_id=head.release_id and template.version=head.version
      where head.session_id=any($1::text[]) and head.release_id=''
      order by head.session_id,head.release_id`,[rows.map(row=>row.id)]
  )).rows).catch(()=>null)
  // Payloads are read only for public source-owned scenario templates and
  // never serialized into the client editor.
  const heads=technicalHeads?.map(({payload,...head})=>head)??null
  const dynamicReleaseEnabled=process.env.HH_STUDIO_DYNAMIC_SCENARIO_ENABLED==='true'
  const [saved,coaches,dynamicCatalog]=await Promise.all([listSources(),openCoachStudio(),dynamicReleaseEnabled?listRegisteredStudioScenarios():null])
  const registry=summarizeStandardProtocolRegistration(rows,heads)
  const parity=compareStandardProtocolVersions(rows,registry.registered,thematicScenarioVersion)
  const contentParity=compareStandardProtocolContents(rows,technicalHeads,standardScenarioCandidateTemplate)
  return <main className={styles.page} data-hh-design="holistic-light">
    <Link href="/admin/my-coach/coaches">Коучи</Link> · <Link href="/admin/my-coach/scenarios/courses">Собрать курс</Link> · <Link href="/admin/learning/protocols">Проверка протоколов</Link>
    <h1>Сценарии</h1>
    <p>Стандартные сессии · 20 минут. Версия протокола показывает регистрацию в базе. Голосовой запуск проверяется отдельно.</p>
    {saved.error && <p role="alert">{saved.error}</p>}
    {registry.available && <section className={styles.panel} aria-label="Регистрация протоколов">
      <p><strong>Протоколы: {registry.registered.length} из {rows.length} зарегистрированы</strong></p>
      <p>Версия совпадает с исходником: {parity.matching.length} из {registry.registered.length}.</p>
      <p><strong>Содержимое совпадает: {contentParity.matching.length} из {rows.length}.</strong> Голосовой запуск проверяется отдельно.</p>
      {contentParity.different.length>0&&<details><summary>Содержимое или версия отличается ({contentParity.different.length})</summary><ul>{contentParity.different.map(row=><li key={row.id}>{row.title.ru}</li>)}</ul></details>}
      {contentParity.unknown.length>0&&<details><summary>Нет однозначного подтверждения содержимого ({contentParity.unknown.length})</summary><ul>{contentParity.unknown.map(row=><li key={row.id}>{row.title.ru}</li>)}</ul></details>}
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
    {dynamicReleaseEnabled&&<section className={styles.panel} aria-label="Динамически зарегистрированные сценарии">
      <h2>Динамически зарегистрированные сценарии</h2>
      <p>Активные версии из реестра, независимо от текущего черновика. Публичный запуск и голос ещё не подтверждены.</p>
      {dynamicCatalog?.error?<p role="alert">{dynamicCatalog.error}</p>:<>
        <p>Зарегистрировано: {dynamicCatalog?.entries?.length??0}</p>
        {(dynamicCatalog?.entries??[]).map(entry=><details key={entry.releaseId}><summary>{entry.title.ru} · {entry.sessionId}</summary>
          <p>{entry.description.ru}</p><p>EN: {entry.title.en}</p><p>ES: {entry.title.es}</p>
          <p>Ревизия {entry.revision} · версия {entry.templateVersion}</p>
          <DynamicRuntimePreview key={entry.activeRevision} entry={entry}/>
          <DirectorRehearsal key={`director-${entry.activeRevision}`} entry={entry}/>
        </details>)}
      </>}
    </section>}
    <Editor dynamicReleaseEnabled={process.env.HH_STUDIO_DYNAMIC_SCENARIO_ENABLED==='true'} rows={rows} initial={saved.drafts ?? []} heads={heads} coaches={coaches.drafts ?? []}/>
    {heads ? <details className={styles.panel}><summary>Все версии протоколов в работе ({heads.length})</summary>
      {heads.map(h=><p key={JSON.stringify(h)} style={{overflowWrap:'anywhere'}}>{h.session_id} · {h.release_id || 'основная'} · {h.version}</p>)}
    </details> : <p role="alert">Не удалось проверить протоколы.</p>}
  </main>
}
