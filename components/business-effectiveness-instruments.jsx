'use client'
import {useState} from 'react'
import {instrumentCatalog,employeeTestHref,hseSource,reviewedHseGroup,HSE_TOOL_URL,HSE_ATTRIBUTION,CBI_ATTRIBUTION} from '@/lib/app/business-effectiveness-instruments.mjs'
import styles from './professional-discovery.module.css'
const card='hh-design-card '+styles.card
const labels={
 ru:{title:'Методики программы',extra:'Дополнительные личные тесты',org:'Дополнительные организационные методики',available:'Открыть личный тест',held:'Ожидает проверки источника, перевода или разрешения. Прохождение недоступно.',sourceES:'Точный текст опубликованной испанской редакции сохранён. Допуск к цифровому прохождению ещё проверяется.',items:'вопросов',source:'Источник методики',core:'Встроено в текущую программу',private:'Личные результаты предназначены только для вас. Не передавайте их работодателю. Тесты добровольны, не являются диагнозом и не используются для кадровых решений.',sourceForm:'Официальный опросник HSE (PDF)',analysis:'Инструменты анализа HSE',summary:'Семь факторов рабочей среды',how:'Используйте оригинальный бланк и официальный Analysis Tool. Здесь можно сопоставить только предварительно проверенные обезличенные средние по всей группе, не загружая ответы сотрудников. Не вводите индивидуальные оценки, названия малых групп или идентифицирующие данные.',confirm:'Подтверждаю независимую проверку конфиденциальности и сопоставимости целых групп. Данные не позволяют выделить отдельных сотрудников.',n:'Число ответивших в группе',old:'Исходное среднее (1–5)',next:'Повторное среднее (1–5)',hidden:'Не отображается: недостаточная конфиденциальность, нет данных или неверное значение.',change:'Изменение',note:'Более высокое среднее означает более благоприятные условия. Это описательные значения, не официальная нормативная классификация HSE; сравнение не доказывает причинность. Данные только в памяти страницы.',client:'Только если работа с клиентами применима.'},
 en:{title:'Program instruments',extra:'Optional personal tests',org:'Additional organizational instruments',available:'Open personal test',held:'Source, translation or permission review pending. Not available to take.',sourceES:'Published Spanish wording is registered; digital admission is still under review.',items:'items',source:'Instrument source',core:'Built into this program',private:'Personal results are for you alone. Do not share them with your employer. Tests are voluntary, not diagnostic and not for employment decisions.',sourceForm:'Official HSE questionnaire (PDF)',analysis:'HSE analysis resources',summary:'Seven workplace factors',how:'Use the original form and official Analysis Tool. Compare only independently privacy-reviewed whole-group means here, without uploading employee responses. Do not enter individual scores, small-group names or identifying information.',confirm:'I confirm independent privacy review and comparability of whole groups. These values cannot identify individuals.',n:'Number of respondents in group',old:'Baseline mean (1–5)',next:'Repeat mean (1–5)',hidden:'Hidden: inadequate privacy, missing or invalid value.',change:'Change',note:'Higher means indicate more favorable working conditions. These are descriptive values, not official HSE normative classifications; comparison does not establish causation. Data remain in page memory only.',client:'Only if working with clients is applicable.'},
 es:{title:'Instrumentos del programa',extra:'Pruebas personales opcionales',org:'Instrumentos organizativos adicionales',available:'Abrir prueba personal',held:'Pendiente de revisión de fuente, traducción o permiso. No disponible para realizar.',sourceES:'Se ha registrado el texto publicado de la versión española; falta revisar la admisión digital.',items:'preguntas',source:'Fuente del instrumento',core:'Integrado en este programa',private:'Los resultados personales son solo para ti. No los compartas con la empresa. Las pruebas son voluntarias, no diagnósticas y no se usan en decisiones laborales.',sourceForm:'Cuestionario oficial HSE (PDF)',analysis:'Recursos de análisis HSE',summary:'Siete factores de las condiciones laborales',how:'Usa el formulario original y la herramienta de análisis oficial. Compara aquí solo medias de grupos completos revisadas para proteger la privacidad, sin subir respuestas individuales. No introduzcas datos identificables ni nombres de grupos pequeños.',confirm:'Confirmo la revisión independiente de privacidad y comparabilidad de grupos completos. Estos valores no identifican a ninguna persona.',n:'Número de respuestas del grupo',old:'Media inicial (1–5)',next:'Media repetida (1–5)',hidden:'Oculto: privacidad insuficiente, valor ausente o incorrecto.',change:'Cambio',note:'Las medias más altas indican condiciones más favorables. Son valores descriptivos, no categorías normativas oficiales de HSE; la comparación no demuestra causalidad. Los datos solo permanecen en la memoria de la página.',client:'Solo si es aplicable trabajar con clientes.'}
}
export function BusinessEffectivenessInstruments({locale,scope}){
 const t=labels[locale],entries=instrumentCatalog(locale,scope)
 if(!t||!entries.length)return null
 const core=entries.filter(e=>e.mode==='course')
 const additional=entries.filter(e=>e.mode!=='course'&&e.mode!=='official_group_source')
 return <section className={card} data-be-instrument-library={scope}>
  <h2>{t.title}</h2>
  <details><summary>{t.core} · {core.length}</summary><ul>{core.map(x=><li key={x.key}>{x.title} ({x.items} {t.items})</li>)}</ul></details>
  {scope==='employee'&&<p>{t.private}</p>}
  <details open><summary><strong>{scope==='employee'?t.extra:t.org}</strong></summary>
   {additional.map(x=>{const href=employeeTestHref(x.key,locale);return <article key={x.key} className={styles.result} data-be-method={x.key} data-be-method-mode={x.mode}>
    <h3>{x.title}</h3>{x.items&&<p>{x.items} {t.items}</p>}
    {x.key==='cbi-client'&&<p>{t.client}</p>}
    {href?x.mode==='account_personal_test'?<><p>Русская редакция Holistic House. Перевод не валидирован независимо. Только личный кабинет, без замены английской версией.</p><a className="hh-design-primary-action" href={href} data-be-cbi-account-route>Проверить доступ в кабинете</a></>:<a className="hh-design-primary-action" href={href} target="_blank" rel="noopener noreferrer">{t.available} ↗</a>:<p>{x.accountRestriction==='course_only'?'Эта русская редакция доступна только при допуске к соответствующему курсу. Отдельное прохождение не открыто.':x.sourceReviewedWording?t.sourceES:t.held}</p>}
    <a className={styles.secondary} href={x.source} target="_blank" rel="noopener noreferrer">{t.source}</a>
    {href&&<small>{CBI_ATTRIBUTION}</small>}
   </article>})}
  </details>
 </section>
}
export function BusinessEffectivenessHse({locale}){
 const t=labels[locale],source=hseSource(locale)
 const [rows,setRows]=useState({}),[confirmed,setConfirmed]=useState(false)
 if(!source||!t)return null
 function update(id,key,value){setConfirmed(false);setRows(old=>({...old,[id]:{...old[id],[key]:value}}))}
 return <section className={card} id="be-hse-methods" data-be-hse>
  <h2>HSE · {t.summary}</h2><p>{t.how}</p>
  <div className={styles.actions}><a className={styles.secondary} href={source.source} target="_blank" rel="noopener noreferrer">{t.sourceForm}</a><a className={styles.secondary} href={HSE_TOOL_URL} target="_blank" rel="noopener noreferrer">{t.analysis}</a></div>
  <small>{HSE_ATTRIBUTION}</small>
  <p className={styles.notice}>{t.note}</p>
  {source.dimensions.map(d=>{const row=rows[d.key]||{},a=reviewedHseGroup(row.old,row.oldN,confirmed),b=reviewedHseGroup(row.next,row.nextN,confirmed);return <details key={d.key} className={styles.result} data-be-hse-factor={d.key}>
   <summary><strong>{d.label}</strong> · {d.itemIds.length} {t.items}</summary><p>{d.action}</p>
   <div className={styles.grid}>
    <fieldset className={styles.fieldset}><legend>{t.old}</legend><label className={styles.field}>{t.n}<input type="number" min="10" max="999999" step="1" inputMode="numeric" value={row.oldN??''} onChange={e=>update(d.key,'oldN',e.target.value)}/></label><label className={styles.field}>{t.old}<input type="number" min="1" max="5" step="0.001" inputMode="decimal" value={row.old??''} onChange={e=>update(d.key,'old',e.target.value)}/></label><p>{a===null?t.hidden:a.toFixed(1)}</p></fieldset>
    <fieldset className={styles.fieldset}><legend>{t.next}</legend><label className={styles.field}>{t.n}<input type="number" min="10" max="999999" step="1" inputMode="numeric" value={row.nextN??''} onChange={e=>update(d.key,'nextN',e.target.value)}/></label><label className={styles.field}>{t.next}<input type="number" min="1" max="5" step="0.001" inputMode="decimal" value={row.next??''} onChange={e=>update(d.key,'next',e.target.value)}/></label><p>{b===null?t.hidden:b.toFixed(1)}</p></fieldset>
   </div>{a!==null&&b!==null&&<p>{t.change}: {b>a?'+':''}{(b-a).toFixed(1)}</p>}
  </details>})}
  <label className={styles.check}><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>{t.confirm}</label>
 </section>
}
