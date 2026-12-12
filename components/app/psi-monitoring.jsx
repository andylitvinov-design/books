'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Activity, ArrowRight, BarChart3, BookOpen, CalendarDays, Sparkles, Target } from 'lucide-react'
import { MoodCheckIn } from './mood-checkin'
import { labelFor } from './copy'
import { getAssessmentDefinition } from '@/lib/assessments/definitions'
import { compareResults } from '@/lib/profile/history'
import {
  axisOverview,
  compatibleSeries,
  dailyMoodSeries,
  deterministicPatterns,
  latestCompatibleChange,
  monitoringPlan,
  recommendMonitoring,
} from '@/lib/assessments/monitoring'

const UI = {
  en: {
    title: 'Psi-Monitoring',
    subtitle: 'Track how your state changes over time.',
    privacy:
      'Private by default. Nothing is shared with a practitioner unless you explicitly choose to share one item.',
    recommended: 'Recommended next',
    upToDate: 'You are up to date. You can check in with your mood or explore another area when it feels useful.',
    plan: 'My Monitoring',
    recent: 'Recent change',
    axes: 'Your monitoring areas',
    moodTrend: 'Recent mood',
    moodTrendNote: 'Latest check-in for each local day. Mood is a state marker, not a score.',
    patterns: 'Your patterns',
    patternsNote:
      'Compares the first and last of at least three compatible measurements. Intermediate scores may differ. Numeric change alone does not establish improvement, deterioration or clinical significance.',
    allTests: 'Explore all tests',
    openCatalog: 'Open full test catalog',
    start: 'Start',
    resume: 'Resume',
    repeat: 'Repeat',
    result: 'View result',
    trend: 'View trend',
    history: 'History',
    notMeasured: 'Not measured yet',
    noStartable: 'No startable measure is enabled in this area yet.',
    dueReason: 'This check is due based on its suggested repeat window.',
    incompleteReason: 'You have not completed this check yet.',
    resumeReason: 'You already started this check.',
    currentReason: 'Your latest measurement is still current.',
    completedReason: 'Baseline completed.',
    dueSoonReason: 'This check will be due soon.',
    status: {
      in_progress: 'In progress',
      not_completed: 'Not completed',
      completed: 'Completed',
      up_to_date: 'Up to date',
      due_soon: 'Due soon',
      due_now: 'Due now',
      planned: 'Planned',
    },
    axis: {
      state: 'State',
      symptoms: 'Symptoms',
      function: 'Function',
      resources: 'Resources',
      baseline: 'Baseline',
    },
    axisText: {
      state: 'What can change from day to day or week to week.',
      symptoms: 'Specific symptom measures only when they are appropriate and source-cleared.',
      function: 'How your current state affects daily life and activity.',
      resources: 'Support, recovery and protective factors.',
      baseline: 'More stable background measures that usually do not need frequent repetition.',
    },
    trendTitle: 'Measurement history',
    current: 'Current',
    previous: 'Previous',
    first: 'First measurement',
    compare: 'Compare measurements',
    from: 'From',
    to: 'To',
    dimension: 'Dimension',
    range: 'Range',
    days30: '30 days',
    months3: '3 months',
    all: 'All time',
    baselineRecorded:
      'Baseline recorded. Future compatible measurements can be compared with this one.',
    noTrend: 'A second compatible measurement will make comparison possible.',
    back: 'Back to Psi-Monitoring',
    points: 'points',
    improving: 'improving',
    declining: 'moving in a less favorable direction',
    stable: 'the same as the earlier measurement',
    unchanged: 'unchanged screening count',
    higher: 'higher than the earlier measurement',
    lower: 'lower than the earlier measurement',
    sampleCount: 'Measurements in this comparison:',
    measurements: 'measurements',
    lastMeasurement: 'Last measurement',
    plannedChecks: 'Planned checks',
    plannedNote:
      'These entries are visible as roadmap metadata only. They cannot be started until their source, language, rights and safety workflow are cleared.',
  },
  ru: {
    title: 'Пси-мониторинг',
    subtitle: 'Наблюдайте, как меняется ваше состояние со временем.',
    privacy:
      'По умолчанию всё приватно. Ничего не передаётся специалисту, пока вы сами явно не выберете конкретный результат.',
    recommended: 'Что пройти следующим',
    upToDate:
      'Сейчас всё актуально. Можно просто отметить настроение или исследовать другую область, когда это будет полезно.',
    plan: 'Мой мониторинг',
    recent: 'Последнее изменение',
    axes: 'Области наблюдения',
    moodTrend: 'Настроение в последние дни',
    moodTrendNote: 'Последняя отметка каждого локального дня. Настроение — маркер состояния, а не балл.',
    patterns: 'Ваши паттерны',
    patternsNote:
      'Сравниваются первый и последний из минимум трёх совместимых замеров. Промежуточные баллы могут отличаться. Одно числовое изменение не доказывает улучшение, ухудшение или клиническую значимость.',
    allTests: 'Все тесты',
    openCatalog: 'Открыть полный каталог тестов',
    start: 'Начать',
    resume: 'Продолжить',
    repeat: 'Повторить',
    result: 'Открыть результат',
    trend: 'Динамика',
    history: 'История',
    notMeasured: 'Ещё не измерялось',
    noStartable: 'В этой области пока нет включённого теста, готового к прохождению.',
    dueReason: 'Наступил рекомендуемый срок повторного замера.',
    incompleteReason: 'Этот замер ещё не был завершён.',
    resumeReason: 'Вы уже начали этот тест.',
    currentReason: 'Последний замер пока актуален.',
    completedReason: 'Baseline уже заполнен.',
    dueSoonReason: 'Скоро наступит рекомендуемый срок повторения.',
    status: {
      in_progress: 'В процессе',
      not_completed: 'Не пройден',
      completed: 'Пройден',
      up_to_date: 'Актуален',
      due_soon: 'Скоро повторить',
      due_now: 'Пора повторить',
      planned: 'Планируется',
    },
    axis: {
      state: 'Состояние',
      symptoms: 'Симптомы',
      function: 'Функционирование',
      resources: 'Ресурсы',
      baseline: 'Baseline',
    },
    axisText: {
      state: 'То, что может заметно меняться изо дня в день или от недели к неделе.',
      symptoms: 'Специальные симптомные шкалы — только когда они уместны и проверены по источнику.',
      function: 'Как текущее состояние отражается на повседневной жизни и активности.',
      resources: 'Поддержка, восстановление и защитные факторы.',
      baseline: 'Более стабильный фон, который обычно не нужно измерять часто.',
    },
    trendTitle: 'История измерений',
    current: 'Сейчас',
    previous: 'Предыдущий',
    first: 'Первый замер',
    compare: 'Сравнить замеры',
    from: 'От',
    to: 'До',
    dimension: 'Показатель',
    range: 'Период',
    days30: '30 дней',
    months3: '3 месяца',
    all: 'Всё время',
    baselineRecorded:
      'Baseline сохранён. Следующие совместимые замеры можно будет сравнивать с ним.',
    noTrend: 'После второго совместимого замера можно будет увидеть динамику.',
    back: 'Назад в Пси-мониторинг',
    points: 'баллов',
    improving: 'улучшается',
    declining: 'двигается в менее благоприятную сторону',
    stable: 'такой же, как в раннем замере',
    unchanged: 'скрининговый подсчёт не изменился',
    higher: 'выше раннего замера',
    lower: 'ниже раннего замера',
    sampleCount: 'Замеров в этом сравнении:',
    measurements: 'замера',
    lastMeasurement: 'Последний замер',
    plannedChecks: 'Планируемые тесты',
    plannedNote:
      'Эти позиции показаны только как план развития. Их нельзя запустить, пока не проверены источник, язык, права и безопасность.',
  },
}

async function monitoringFetch(path, body) {
  const response = await fetch('/api/app/' + path, {
    method: body ? 'POST' : 'GET',
    cache: 'no-store',
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const value = await response.json().catch(() => ({ error: 'SERVICE_UNAVAILABLE' }))
  if (!response.ok) {
    const error = new Error(value.error || 'SERVICE_UNAVAILABLE')
    error.code = value.error
    throw error
  }
  return value
}

function statusReason(c, state) {
  return (
    {
      in_progress: c.resumeReason,
      not_completed: c.incompleteReason,
      completed: c.completedReason,
      up_to_date: c.currentReason,
      due_soon: c.dueSoonReason,
      due_now: c.dueReason,
    }[state] || ''
  )
}

function dateLabel(value, locale) {
  if (!value) return ''
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(value))
}

function localZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}

function itemDefinition(item, locale) {
  if (!item.startable) return null
  return getAssessmentDefinition(
    item.key,
    item.version,
    item.instrumentLocale === 'dynamic' ? locale : item.instrumentLocale,
  )
}

function ItemActions({ entry, locale, c, onStarted }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const result = entry.latest

  async function start() {
    setBusy(true)
    setError('')
    try {
      if (entry.activeRun) {
        onStarted(entry.activeRun)
        return
      }
      const def = itemDefinition(entry.item, locale)
      const run = await monitoringFetch('runs', {
        definitionKey: def.key,
        definitionVersion: def.version,
        instrumentLocale: def.instrumentLocale,
        operationId: crypto.randomUUID(),
      })
      onStarted(run)
    } catch {
      setError(locale === 'ru' ? 'Не удалось начать тест.' : 'This check could not be started.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="hh-psi-actions">
        {entry.item.startable && (
          <button className="hh-primary" type="button" disabled={busy} onClick={start}>
            {entry.activeRun ? c.resume : result ? c.repeat : c.start}
          </button>
        )}
        {result && (
          <Link href={'/' + locale + '/app/results/' + result.id} prefetch={false}>
            {c.result}
          </Link>
        )}
        {result && (
          <Link href={'/' + locale + '/app/monitoring/' + entry.item.key} prefetch={false}>
            {c.trend}
          </Link>
        )}
      </div>
      {error && (
        <p className="hh-psi-error" role="alert">
          {error}
        </p>
      )}
    </>
  )
}

function MonitoringItem({ entry, locale, c, onStarted, compact = false }) {
  const title = entry.item.title[locale] || entry.item.title.en
  return (
    <article className={'hh-psi-item' + (compact ? ' hh-psi-item--compact' : '')}>
      <div className="hh-psi-item-main">
        <span className="hh-psi-dot" aria-hidden="true" />
        <div>
          <div className="hh-psi-item-title-row">
            <h3>{title}</h3>
            <span className={'hh-psi-status hh-psi-status--' + entry.state}>
              {c.status[entry.state]}
            </span>
          </div>
          <p className="hh-psi-meta">
            {entry.item.questionCount
              ? entry.item.questionCount + (locale === 'ru' ? ' вопросов' : ' questions')
              : ''}
            {entry.item.durationMinutes
              ? ' · ~' + entry.item.durationMinutes + (locale === 'ru' ? ' мин' : ' min')
              : ''}
          </p>
          {!compact && <p>{entry.item.description[locale] || entry.item.description.en}</p>}
          {entry.latest && (
            <p className="hh-psi-last">
              {c.lastMeasurement}: {dateLabel(entry.latest.measurementAt, locale)}
            </p>
          )}
          {entry.item.startable && (
            <p className="hh-psi-reason">{statusReason(c, entry.state)}</p>
          )}
        </div>
      </div>
      <ItemActions entry={entry} locale={locale} c={c} onStarted={onStarted} />
    </article>
  )
}

export default function PsiMonitoring({ data, locale, instrumentKey, onStarted }) {
  const c = UI[locale] || UI.en
  if (instrumentKey) {
    const entry = monitoringPlan({ results: data.results, runs: data.runs, locale, localizedAssessmentIds: data.localizedAssessmentIds })
      .find((candidate) => candidate.item.key === instrumentKey)
    if (entry?.item.startable)
      return (
        <InstrumentTrend
          entry={entry}
          data={data}
          locale={locale}
          c={c}
          onStarted={onStarted}
        />
      )
  }
  return <MonitoringDashboard data={data} locale={locale} c={c} onStarted={onStarted} />
}


const MOBILE_COPY = {
  en: {
    eyebrow: 'MY WELLBEING', hero: 'My balance',
    intro: 'Your real check-ins, test results and changes — in one calm space.',
    start: 'Take an assessment', portrait: 'My state portrait',
    portraitHelp: 'Areas based on available monitoring tests — not a health score.',
    measured: 'Completed measurements', noResults: 'No measurements yet',
    resultNote: 'Colored markers indicate completed check-ins. These counts are not health percentages or diagnoses.',
    next: 'What to check next', nextEmpty: 'Your next step is a new check-in',
    results: 'Results and history', resultsHint: 'View only your saved measurements',
    path: 'My personal plan', pathHint: 'Goals, learning and practical steps',
    analysis: 'Explore my results and analysis',
    tests: 'State tests', testsHint: 'Measurements and changes',
    practices: 'Practices & balance', practicesHint: 'Courses and support',
    progress: 'My progress', progressHint: 'Saved steps and achievements',
    schedule: 'Plan my next check', plan: 'My plan',
    checkin: 'How am I today?', checkinHint: 'Private check-in and quick state analysis',
    overview: 'My monitoring details'
  },
  ru: {
    eyebrow: 'МОЁ СОСТОЯНИЕ', hero: 'Мой баланс',
    intro: 'Самочувствие, реальные замеры и динамика — в одном месте.',
    start: 'Пройти диагностику', portrait: 'Мой профиль состояния',
    portraitHelp: 'Оси по доступным тестам — не общая оценка здоровья.',
    measured: 'Сохранено измерений', noResults: 'Пока нет измерений',
    resultNote: 'Цветные точки отмечают завершённые тесты. Это не проценты здоровья и не диагноз.',
    next: 'Что проверить дальше', nextEmpty: 'Следующий шаг — новый замер',
    results: 'Результаты и динамика', resultsHint: 'Ваши сохранённые измерения',
    path: 'Мой личный план', pathHint: 'Цели, развитие и следующие шаги',
    analysis: 'Мои результаты и разбор',
    tests: 'Тесты состояния', testsHint: 'Измерения и динамика',
    practices: 'Практики и баланс', practicesHint: 'Курсы и поддержка',
    progress: 'Мой прогресс', progressHint: 'Изменения и достижения',
    schedule: 'Проверить состояние', plan: 'Мой план',
    checkin: 'Как я сегодня?', checkinHint: 'Приватная отметка и короткий анализ',
    overview: 'Подробности моего мониторинга'
  }
}

function MonitoringDashboard({ data, locale, c, onStarted }) {
  const [moodSignal, setMoodSignal] = useState(data.moodCheckins?.[0] || null)
  const [moodError, setMoodError] = useState('')
  const m = MOBILE_COPY[locale] || MOBILE_COPY.en
  const { localizedAssessmentIds } = data
  const plan = useMemo(
    () => monitoringPlan({ results: data.results, runs: data.runs, locale, localizedAssessmentIds }),
    [data.results, data.runs, locale, localizedAssessmentIds],
  )
  const recommendation = useMemo(
    () =>
      recommendMonitoring({
        results: data.results,
        runs: data.runs,
        locale,
        localizedAssessmentIds,
        mood: moodSignal?.mood || null,
        category: moodSignal?.category || null,
      }),
    [data.results, data.runs, locale, localizedAssessmentIds, moodSignal],
  )
  const axes = useMemo(
    () => axisOverview({ results: data.results, runs: data.runs, locale, localizedAssessmentIds }),
    [data.results, data.runs, locale, localizedAssessmentIds],
  )
  const patterns = useMemo(
    () => deterministicPatterns({ results: data.results, locale, localizedAssessmentIds }),
    [data.results, locale, localizedAssessmentIds],
  )
  const moodDays = useMemo(
    () => dailyMoodSeries(data.moodCheckins || [], 14),
    [data.moodCheckins],
  )
  const latestState = monitoringCatalogItem('hh-current-state')
  const changes = latestCompatibleChange(latestState, data.results, locale)
  const activePlan = plan.filter(({ item }) => item.startable)
  const completedCount = activePlan.filter((entry) =>
    ['completed', 'up_to_date', 'due_soon', 'due_now'].includes(entry.state),
  ).length
  const axisMarkers = axes.map(({ axis, items }) => {
    const eligible = items.filter(({ item }) => item.startable)
    const measured = eligible.filter(({ state }) =>
      ['completed', 'up_to_date', 'due_soon', 'due_now'].includes(state),
    ).length
    return { axis, name: c.axis[axis] || axis, measured, total: eligible.length }
  })

  async function persistMood(payload) {
    setMoodError('')
    try {
      const saved = await monitoringFetch('mood', {
        ...payload,
        timezone: localZone(),
        sourceSurface: 'monitoring',
      })
      setMoodSignal(saved)
      return saved
    } catch {
      setMoodError(
        locale === 'ru'
          ? 'Не удалось сохранить настроение. Повторите попытку.'
          : 'Your mood could not be saved. Please retry.',
      )
      throw new Error('MOOD_SAVE_FAILED')
    }
  }

  async function startStateAnalysis(payload) {
    setMoodSignal((current) => ({ ...(current || {}), ...payload }))
    setMoodError('')
    try {
      const def = getAssessmentDefinition('hh-current-state', 'v2', locale)
      const run = await monitoringFetch('runs', {
        definitionKey: def.key,
        definitionVersion: def.version,
        instrumentLocale: def.instrumentLocale,
        operationId: crypto.randomUUID(),
      })
      onStarted(run)
    } catch {
      setMoodError(
        locale === 'ru'
          ? 'Не удалось начать анализ состояния. Повторите попытку.'
          : 'The state analysis could not be started. Please retry.',
      )
    }
  }

  return (
    <section className="hh-psi" data-mobile-state-dashboard>
      <header className="hh-psi-hero" data-state-hero>
        <p className="hh-psi-heroEyebrow"><Sparkles size={20} aria-hidden="true" />{m.eyebrow}</p>
        <h1>{m.hero}</h1>
        <p className="hh-psi-heroText">{m.intro}</p>
        <Link className="hh-psi-heroAction" href={'/' + locale + '/app/tests'} prefetch={false}>
          <BarChart3 size={26} aria-hidden="true" /><strong>{m.start}</strong><ArrowRight size={25} aria-hidden="true" />
        </Link>
      </header>
      <section className="hh-psi-portraitCard" aria-labelledby="hh-state-portrait-title" data-state-portrait>
        <h2 id="hh-state-portrait-title">{m.portrait}</h2>
        <p className="hh-psi-portraitIntro">{m.portraitHelp}</p>
        <div className="hh-psi-wheel" aria-label={m.portrait}>
          <div className="hh-psi-wheelPhoto" aria-hidden="true" />
          <svg className="hh-psi-wheelLines" viewBox="0 0 360 360" aria-hidden="true">
            <circle cx="180" cy="185" r="116" fill="none" stroke="#b1d6ba" strokeWidth="1.5"/>
            <circle cx="180" cy="185" r="84" fill="none" stroke="#d9ecce" strokeWidth="1.5"/>
            <path d="M180 185V37 M180 185L35 122 M180 185L325 122 M180 185L48 308 M180 185L312 308"
              fill="none" stroke="#9bcc9a" strokeWidth="2.5" strokeDasharray="5 5" />
            <circle cx="180" cy="185" r="7" fill="#0a826e" stroke="#fff" strokeWidth="3"/>
          </svg>
          {axisMarkers.map(({ axis, name, measured, total }) => (
            <a key={axis} href={'#psi-axis-' + axis} className="hh-psi-wheelChip"
              data-axis={axis} data-measured={measured > 0}
              aria-label={name + ': ' + measured + ' / ' + total}>
              <span>{name}</span>
              <strong>{total ? measured + ' / ' + total : '—'}</strong>
            </a>
          ))}
        </div>
        <div className="hh-psi-coverage" data-saved-measurements={completedCount}>
          <div><span>{m.measured}</span><strong>{completedCount} / {activePlan.length}</strong></div>
          <progress max={Math.max(1, activePlan.length)} value={completedCount} aria-label={m.measured} />
        </div>
        <p className="hh-psi-portraitNote">{m.resultNote}</p>
        <div className="hh-psi-insightRows">
          <a href="#psi-recommended-title">
            <Activity size={24} aria-hidden="true" />
            <span><strong>{m.next}</strong><small>{recommendation ? (recommendation.item.title[locale] || recommendation.item.title.en) : m.nextEmpty}</small></span>
            <ArrowRight size={22} aria-hidden="true" />
          </a>
          <Link href={'/' + locale + '/app/portrait?space=reports'} prefetch={false}>
            <BarChart3 size={24} aria-hidden="true" />
            <span><strong>{m.results}</strong><small>{m.resultsHint}</small></span>
            <ArrowRight size={22} aria-hidden="true" />
          </Link>
          <Link href={'/' + locale + '/app/my-coaching-plan'} prefetch={false}>
            <Target size={24} aria-hidden="true" />
            <span><strong>{m.path}</strong><small>{m.pathHint}</small></span>
            <ArrowRight size={22} aria-hidden="true" />
          </Link>
        </div>
        <Link className="hh-psi-analysisAction" href={'/' + locale + '/app/portrait?space=reports'} prefetch={false}>
          <Sparkles size={23} aria-hidden="true" />{m.analysis}<ArrowRight size={23} aria-hidden="true" />
        </Link>
      </section>
      <nav className="hh-psi-photoCards" aria-label={m.overview}>
        {[
          { id: 'tests', icon: Activity, label: m.tests, hint: m.testsHint, href: '/' + locale + '/app/tests' },
          { id: 'practices', icon: BookOpen, label: m.practices, hint: m.practicesHint, href: '/' + locale + '/app/course?view=courses' },
          { id: 'progress', icon: BarChart3, label: m.progress, hint: m.progressHint, href: '/' + locale + '/app/progress' },
        ].map(({ id, icon: Icon, label, hint, href }) => (
          <Link key={id} className="hh-psi-photoCard" href={href} prefetch={false} data-state-card={id}>
            <span className="hh-psi-photoCardImage" data-photo={id} aria-hidden="true" />
            <span className="hh-psi-photoCardText"><Icon size={24} aria-hidden="true" /><strong>{label}</strong><small>{hint}</small></span>
            <ArrowRight size={22} className="hh-psi-photoCardArrow" aria-hidden="true" />
          </Link>
        ))}
      </nav>
      <nav className="hh-psi-nextActions" aria-label={m.overview}>
        <a href="#psi-plan-title"><CalendarDays size={24} aria-hidden="true" />{m.schedule}</a>
        <Link href={'/' + locale + '/app/my-coaching-plan'} prefetch={false}><Target size={24} aria-hidden="true" />{m.plan}</Link>
      </nav>
      <section className="hh-psi-checkin" id="psi-checkin">
        <h2>{m.checkin}</h2><p>{m.checkinHint}</p>
        <MoodCheckIn
          locale={locale}
          compact
          latestMood={moodSignal}
          onMoodChange={persistMood}
          onQuickCheckin={startStateAnalysis}
        />
        {moodError && <p className="hh-psi-error" role="alert">{moodError}</p>}
        <p className="hh-psi-privacy">{c.privacy}</p>
      </section>

      <section className="hh-psi-recommended" aria-labelledby="psi-recommended-title">
        <p className="hh-kicker">{c.recommended}</p>
        {recommendation ? (
          <>
            <h2 id="psi-recommended-title">
              {recommendation.item.title[locale] || recommendation.item.title.en}
            </h2>
            <p>{statusReason(c, recommendation.state)}</p>
            <MonitoringItem
              entry={recommendation}
              locale={locale}
              c={c}
              onStarted={onStarted}
              compact
            />
          </>
        ) : (
          <>
            <h2 id="psi-recommended-title">{c.status.up_to_date}</h2>
            <p>{c.upToDate}</p>
          </>
        )}
      </section>

      <section className="hh-psi-section" aria-labelledby="psi-plan-title">
        <div className="hh-psi-section-head">
          <div>
            <p className="hh-kicker">{m.measured}</p>
            <h2 id="psi-plan-title">{c.plan}</h2>
          </div>
          <span className="hh-psi-progress-copy">
            {completedCount} / {activePlan.length}
          </span>
        </div>
        <div className="hh-psi-list">
          {activePlan.map((entry) => (
            <MonitoringItem
              key={entry.item.key}
              entry={entry}
              locale={locale}
              c={c}
              onStarted={onStarted}
            />
          ))}
        </div>
      </section>

      {moodDays.length > 1 && (
        <section className="hh-panel hh-psi-section">
          <p className="hh-kicker">{c.moodTrend}</p>
          <p className="hh-fine">{c.moodTrendNote}</p>
          <div className="hh-psi-mood-trend" aria-label={c.moodTrend}>
            {moodDays.map((mood) => (
              <div key={mood.id}>
                <span aria-hidden="true">
                  {mood.mood === 'sad' ? '😔' : mood.mood === 'neutral' ? '😐' : '🙂'}
                </span>
                <small>{dateLabel(mood.occurredAt, locale)}</small>
              </div>
            ))}
          </div>
        </section>
      )}

      {changes.length > 0 && (
        <section className="hh-panel hh-psi-section">
          <p className="hh-kicker">{c.recent}</p>
          <div className="hh-psi-change-grid">
            {changes.slice(0, 5).map((change) => (
              <div key={change.key}>
                <span>{labelFor(change.key, locale)}</span>
                <strong>
                  {change.prior} → {change.current}
                  <small>
                    {change.delta > 0 ? '+' : ''}
                    {change.delta}
                  </small>
                </strong>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="hh-psi-section" aria-labelledby="psi-axes-title">
        <h2 id="psi-axes-title">{c.axes}</h2>
        <div className="hh-psi-axis-grid">
          {axes.map(({ axis, items }) => {
            const visible = items.filter(({ item }) => item.startable)
            return (
              <article className="hh-psi-axis" id={"psi-axis-" + axis} key={axis}>
                <div>
                  <p className="hh-kicker">{c.axis[axis]}</p>
                  <p>{c.axisText[axis]}</p>
                </div>
                {visible.length ? (
                  <ul>
                    {visible.map((entry) => (
                      <li key={entry.item.key}>
                        <Link
                          href={'/' + locale + '/app/monitoring/' + entry.item.key}
                          prefetch={false}
                        >
                          {entry.item.title[locale] || entry.item.title.en}
                        </Link>
                        <span>{c.status[entry.state]}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="hh-fine">{c.noStartable}</p>
                )}
              </article>
            )
          })}
        </div>
      </section>

      {patterns.length > 0 && (
        <section className="hh-panel hh-psi-section">
          <p className="hh-kicker">{c.patterns}</p>
          <p className="hh-fine">{c.patternsNote}</p>
          <ul className="hh-psi-patterns">
            {patterns.map((pattern) => (
              <li key={pattern.instrumentKey + ':' + pattern.dimensionKey}>
                <strong>{labelFor(pattern.dimensionKey, locale)}</strong>{' '}
                {c[pattern.state]}. {c.sampleCount} {pattern.count}.
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="hh-psi-section">
        <div className="hh-psi-section-head">
          <div>
            <p className="hh-kicker">Holistic House</p>
            <h2>{c.allTests}</h2>
          </div>
          <Link className="hh-primary" href={'/' + locale + '/app/tests'} prefetch={false}>
            {c.openCatalog}
          </Link>
        </div>
        <details className="hh-psi-roadmap">
          <summary>{c.plannedChecks}</summary>
          <p className="hh-fine">{c.plannedNote}</p>
          <div className="hh-psi-planned">
            {plan
              .filter(({ item }) => !item.startable)
              .map((entry) => (
                <article key={entry.item.key}>
                  <span>{c.axis[entry.item.axis]}</span>
                  <strong>{entry.item.title[locale] || entry.item.title.en}</strong>
                  <small>{c.status.planned}</small>
                </article>
              ))}
          </div>
        </details>
      </section>
    </section>
  )
}

function InstrumentTrend({ entry, data, locale, c, onStarted }) {
  const { item } = entry
  const series = compatibleSeries(item, data.results, locale)
  const latest = series.at(-1) || null
  const [range, setRange] = useState('90')
  const [dimensionKey, setDimensionKey] = useState(latest?.dimensions[0]?.key || '')
  const [fromId, setFromId] = useState(series.length > 1 ? series.at(-2).id : '')
  const [toId, setToId] = useState(latest?.id || '')
  const to = series.find((result) => result.id === toId) || latest
  const from = series.find((result) => result.id === fromId) || series.at(-2) || null
  const comparison = to && from && to.id !== from.id ? compareResults(to, from) : []
  const selected =
    to?.dimensions.find((dimension) => dimension.key === dimensionKey) || to?.dimensions[0]
  const comparePart = comparison.find((part) => part.key === selected?.key)
  const cutoff =
    range === 'all' || !latest
      ? -Infinity
      : Date.parse(latest.measurementAt) - Number(range) * 24 * 60 * 60 * 1000
  const points = selected
    ? series
        .filter((result) => Date.parse(result.measurementAt) >= cutoff)
        .map((result) => ({
          id: result.id,
          date: result.measurementAt,
          value: result.dimensions.find((dimension) => dimension.key === selected.key)?.value,
        }))
        .filter((point) => Number.isFinite(point.value))
    : []
  const minDate = points[0] ? Date.parse(points[0].date) : 0
  const maxDate = points.at(-1) ? Date.parse(points.at(-1).date) : minDate
  const x = (point) =>
    34 + (560 * (Date.parse(point.date) - minDate)) / Math.max(1, maxDate - minDate)
  const y = (point) =>
    selected
      ? 170 -
        (138 * (point.value - selected.min)) / Math.max(1, selected.max - selected.min)
      : 170

  return (
    <section className="hh-psi hh-psi-trend">
      <Link className="hh-text-link" href={'/' + locale + '/app/monitoring'} prefetch={false}>
        ← {c.back}
      </Link>
      <div className="hh-heading">
        <p className="hh-kicker">{c.title}</p>
        <h1>{item.title[locale] || item.title.en}</h1>
        <p>{item.description[locale] || item.description.en}</p>
      </div>

      {!latest ? (
        <div className="hh-panel hh-empty">
          <h2>{c.notMeasured}</h2>
          <MonitoringItem
            entry={entry}
            locale={locale}
            c={c}
            onStarted={onStarted}
            compact
          />
        </div>
      ) : (
        <>
          <section className="hh-psi-summary-grid">
            <article className="hh-panel">
              <p className="hh-kicker">{c.current}</p>
              <h2>{dateLabel(latest.measurementAt, locale)}</h2>
              <p>{c.status[entry.state]}</p>
            </article>
            <article className="hh-panel">
              <p className="hh-kicker">{series.length > 1 ? c.previous : c.first}</p>
              <h2>{dateLabel((series.at(-2) || latest).measurementAt, locale)}</h2>
              <p>{series.length > 1 ? c.compare : c.baselineRecorded}</p>
            </article>
          </section>

          <section className="hh-panel hh-psi-section">
            <h2>{c.trendTitle}</h2>
            <div className="hh-psi-controls">
              <label>
                {c.dimension}
                <select
                  value={selected?.key || ''}
                  onChange={(event) => setDimensionKey(event.target.value)}
                >
                  {latest.dimensions.map((dimension) => (
                    <option value={dimension.key} key={dimension.key}>
                      {labelFor(dimension.key, locale)}
                    </option>
                  ))}
                </select>
              </label>
              <div>
                <span className="hh-psi-control-label">{c.range}</span>
                <div className="hh-psi-range" role="group" aria-label={c.range}>
                  {[
                    ['30', c.days30],
                    ['90', c.months3],
                    ['all', c.all],
                  ].map(([value, label]) => (
                    <button
                      type="button"
                      key={value}
                      aria-pressed={range === value}
                      onClick={() => setRange(value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {points.length >= 2 ? (
              <svg
                className="hh-psi-chart"
                viewBox="0 0 630 200"
                role="img"
                aria-label={c.trendTitle}
              >
                <line x1="34" y1="170" x2="594" y2="170" />
                <polyline
                  points={points.map((point) => x(point) + ',' + y(point)).join(' ')}
                />
                {points.map((point) => (
                  <circle key={point.id} cx={x(point)} cy={y(point)} r="5">
                    <title>
                      {dateLabel(point.date, locale)}: {point.value}
                    </title>
                  </circle>
                ))}
              </svg>
            ) : (
              <p className="hh-fine">{c.noTrend}</p>
            )}

            <table className="hh-table">
              <thead>
                <tr>
                  <th>{locale === 'ru' ? 'Дата' : 'Date'}</th>
                  <th>{locale === 'ru' ? 'Значение' : 'Value'}</th>
                </tr>
              </thead>
              <tbody>
                {points
                  .slice()
                  .reverse()
                  .map((point) => (
                    <tr key={point.id}>
                      <th scope="row">
                        <Link
                          href={'/' + locale + '/app/results/' + point.id}
                          prefetch={false}
                        >
                          {dateLabel(point.date, locale)}
                        </Link>
                      </th>
                      <td>
                        {point.value} / {selected?.max}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </section>

          <section className="hh-panel hh-psi-section">
            <h2>{c.compare}</h2>
            <div className="hh-filter-grid">
              <label>
                {c.from}
                <select
                  value={from?.id || ''}
                  disabled={series.length < 2}
                  onChange={(event) => setFromId(event.target.value)}
                >
                  {series
                    .filter((result) => result.id !== to?.id)
                    .map((result) => (
                      <option value={result.id} key={result.id}>
                        {dateLabel(result.measurementAt, locale)}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                {c.to}
                <select
                  value={to?.id || ''}
                  onChange={(event) => setToId(event.target.value)}
                >
                  {series
                    .filter((result) => result.id !== from?.id)
                    .map((result) => (
                      <option value={result.id} key={result.id}>
                        {dateLabel(result.measurementAt, locale)}
                      </option>
                    ))}
                </select>
              </label>
            </div>
            {comparePart ? (
              <p className="hh-psi-comparison">
                <strong>{labelFor(comparePart.key, locale)}</strong>{' '}
                {comparePart.prior} → {comparePart.current}{' '}
                <span>
                  ({comparePart.delta > 0 ? '+' : ''}
                  {comparePart.delta} {c.points})
                </span>
              </p>
            ) : (
              <p className="hh-fine">{c.noTrend}</p>
            )}
          </section>

          <div className="hh-actions">
            <ItemActions entry={entry} locale={locale} c={c} onStarted={onStarted} />
            <Link href={'/' + locale + '/app/history'} prefetch={false}>
              {c.history}
            </Link>
          </div>
        </>
      )}
    </section>
  )
}
