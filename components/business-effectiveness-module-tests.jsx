'use client'
import Link from 'next/link'
import {practiceTests,organizationHseFactors} from '@/lib/app/business-effectiveness-module-tests.mjs'
import {METRICS} from '@/lib/app/professional-discovery.mjs'
import styles from './professional-discovery.module.css'
const purpose={
  "hh-energy-drains": [
    "Замечать, что расходует силы и когда полезен перерыв.",
    "Identify energy drains and useful breaks."
  ],
  "hh-morning-battery": [
    "Понять, с каким запасом сил начинается день.",
    "Understand energy at the start of the day."
  ],
  "hh-stress-weather": [
    "Заметить напряжение и влияние стресса на повседневные задачи.",
    "Notice tension and its effects on daily activities."
  ],
  "hh-emotion-clarity": [
    "Различать эмоции и выбрать паузу перед реакцией.",
    "Distinguish feelings and choose a pause before reacting."
  ],
  "hh-recharge-decoder": [
    "Найти подходящие способы восстановления.",
    "Identify useful ways to recover."
  ],
  "hh-sleep-reset": [
    "Заметить привычки сна и восстановления; только для себя.",
    "Reflect privately on sleep and recovery habits."
  ],
  "hh-daily-rhythm": [
    "Определить, какие элементы ритма дня поддерживают энергию.",
    "Identify daily routines that support energy."
  ],
  "hh-workload-weather": [
    "Проверить посильность объёма задач и приоритетов.",
    "Reflect on manageable workload and priorities."
  ],
  "hh-sustainable-pace": [
    "Подобрать устойчивый темп и доступные паузы.",
    "Choose a sustainable pace and feasible breaks."
  ],
  "hh-work-boundaries": [
    "Репетировать уточнение сроков, ответственности и границ.",
    "Practise clarifying deadlines, responsibilities and boundaries."
  ],
  "hh-focus-mode": [
    "Определить условия для концентрации и завершения небольшой задачи.",
    "Identify conditions for focus and completing a small task."
  ],
  "hh-goal-obstacles": [
    "Разобрать конкретное препятствие, ресурс и следующий шаг.",
    "Identify a concrete obstacle, resource and next step."
  ],
  "hh-decision-fog": [
    "Заметить перегрузку от выбора и повторных решений.",
    "Notice overload from choices and revisiting decisions."
  ],
  "hh-support-seeking": [
    "Сформулировать конкретный и безопасный запрос помощи.",
    "Formulate a specific, safe request for help."
  ],
  "hh-start-button": [
    "Определить минимальное действие для начала задачи.",
    "Identify a minimal first step to start work."
  ],
  "hh-perfectionism-pressure": [
    "Проверить достаточный уровень качества и момент завершения.",
    "Reflect on sufficient quality and when to finish."
  ],
  "hh-speaking-up": [
    "Репетировать выражение потребности или несогласия; это не оценка безопасности команды.",
    "Practise expressing a need or disagreement; not a measure of team safety."
  ],
  "hh-conflict-repair": [
    "Подобрать безопасный способ разговора и решения разногласия.",
    "Choose a safe way to communicate and resolve a disagreement."
  ],
  "hh-motivation-spark": [
    "Найти интерес и конкретное действие для развития.",
    "Identify interest and a concrete growth action."
  ],
  "hh-meaning-compass": [
    "Определить личный смысл и полезное направление.",
    "Identify personal meaning and a worthwhile direction."
  ],
  "hh-values-direction": [
    "Связать доступное действие с личной ценностью.",
    "Connect a feasible action with a personal value."
  ],
  "hh-confidence-pulse": [
    "Заметить навыки и доступную инициативу, не оценивать пригодность.",
    "Notice existing skills and feasible initiative, not job suitability."
  ],
  "hh-uncertainty-flexibility": [
    "Выбрать обратимый эксперимент при изменении условий.",
    "Choose a reversible experiment under changing conditions."
  ],
  "hh-change-readiness": [
    "Выбрать реалистичный шаг к личному изменению.",
    "Choose a realistic first step toward personal change."
  ]
}
const copy={
 ru:{title:'Дополнительные тесты по теме',intro:'Выберите один тест, если хотите глубже исследовать этот показатель. Они не обязательны, не измеряют вашу пригодность к работе и не передают результаты работодателю.',open:'Пройти тест',items:'вопросов',original:'Авторская рефлексия HH',standard:'Стандартизированная методика',held:'Точная языковая редакция или разрешение ещё проверяется.',none:'Основные измерения и практики модуля доступны; дополнительные опросники на испанском пока не допущены.',tab:'Тест открывается отдельно. Перед переходом при необходимости сохраните личную историю зашифрованным файлом. Результат отдельного теста не заменяет замер рабочих дней.',hse:'Связанные факторы HSE (контекст, не эквивалент шкалы)',hseLink:'Организационные методики',focus:'Исследуемый показатель'},
 en:{title:'Optional tests for this topic',intro:'Choose one if you want to explore this indicator further. These are optional, do not measure fitness for work, and do not send results to employers.',open:'Take test',items:'items',original:'Original HH reflection',standard:'Standardized instrument',held:'Exact language edition or permission is still under review.',none:'The module’s core measures and practices are available; additional Spanish questionnaires have not yet been admitted.',tab:'The test opens separately. Save an encrypted copy of your personal history first if needed. A separate test result does not replace your workday observation.',hse:'Related HSE factors (context, not equivalent scales)',hseLink:'Organizational instruments',focus:'Related indicator'},
 es:{title:'Pruebas opcionales de este tema',intro:'Elige una si quieres explorar este indicador. Son voluntarias, no evalúan tu aptitud laboral ni envían resultados a la empresa.',open:'Realizar prueba',items:'preguntas',original:'Reflexión original HH',standard:'Instrumento estandarizado',held:'La edición lingüística exacta o el permiso están pendientes de revisión.',none:'Las medidas y prácticas principales del módulo están disponibles; los cuestionarios adicionales en español aún no están autorizados.',tab:'La prueba se abre por separado. Guarda primero una copia cifrada de tu historial si es necesario. El resultado no sustituye la observación de días de trabajo.',hse:'Factores HSE relacionados (contexto, no escalas equivalentes)',hseLink:'Instrumentos organizativos',focus:'Indicador relacionado'}
}
export function ModulePracticeTests({locale,metricIds,includeHeld=false}){
 const t=copy[locale],tests=practiceTests(metricIds,locale,{includeHeld})
 if(!t||!metricIds?.length)return null
 if(!tests.length)return locale==='es'?<p className={styles.notice}>{t.none}</p>:null
 return <details className={styles.result} data-be-practice-tests>
  <summary><strong>{t.title}</strong> · {tests.filter(x=>x.href).length}</summary>
  <p>{t.intro}</p><p>{t.tab}</p>
  {tests.map(x=><article className={styles.result} key={x.key} data-be-related-test={x.key} data-be-test-edition={x.edition}>
   <h3>{x.title}</h3><p>{x.kind==='original'?t.original:t.standard}{x.items?' · '+x.items+' '+t.items:''}</p>
   {purpose[x.key]&&locale!=='es'&&<p>{purpose[x.key][locale==='ru'?0:1]}</p>}
   <small>{t.focus}: {x.relatedMetrics.map(id=>METRICS.find(m=>m.id===id)?.title[locale]).filter(Boolean).join(' · ')}</small>
   {x.mode==='account_personal_test'&&<p>Русская редакция HH, перевод не валидирован независимо. Необходим личный кабинет.</p>}
   {x.href?<Link className={styles.secondary} href={x.href} target="_blank" rel="noopener noreferrer" prefetch={false}>{x.mode==='account_personal_test'?'Проверить доступ в кабинете':t.open} ↗</Link>:<small>{x.accountRestriction==='course_only'?'Только при допуске к соответствующему курсу.':t.held}</small>}
  </article>)}
 </details>
}
export function OrganizationMethodContext({locale,orgId}){
 const t=copy[locale],factors=organizationHseFactors(orgId,locale)
 if(!t||!factors.length)return null
 return <p data-be-org-method-context><small>{t.hse}: {factors.map(x=>x.label).join(' · ')}. <a href="#be-hse-methods">{t.hseLink}</a></small></p>
}
