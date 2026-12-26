'use client'

import {coachCourseTitle} from '../../lib/coaching/course-catalog.mjs'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, BookOpen, CheckCircle2, ChevronDown, CircleHelp, ClipboardList, LockKeyhole, Save, SlidersHorizontal, Sparkles, Target } from 'lucide-react'
import { PORTRAIT_SECTORS, PORTRAIT_AXIS_ORDER } from '@/lib/assessments/portrait-sectors'
import { GOAL_RATING_KEYS, GOAL_RATING_LABELS } from '@/lib/profile/goal-profile'
import { buildPsychPortrait } from '@/lib/assessments/psych-portrait'
import { buildExplorerEntries } from '@/lib/assessments/test-explorer'
import { PROFILE_TEST_DOMAINS, recommendProfileTopicTests, recommendUnmeasuredPortraitTests } from '@/lib/profile/portrait-test-suggestions'
import { TEST_EXPLORER_AXIS_LABELS } from '@/lib/assessments/test-explorer'
import { buildDevelopmentPlan, DEFAULT_DEVELOPMENT_TARGETS, DEVELOPMENT_GOALS_VERSION } from '@/lib/profile/development-program'
import { appFetch } from '@/lib/app/client-fetch'
import styles from './development-program.module.css'

const words = {
  ru: {
    eyebrow: 'МОЙ МАРШРУТ РАЗВИТИЯ',
    title: 'Программа развития',
    description: 'Выберите, к чему хотите прийти. Сопоставим цели с вашими тестами и покажем самые важные направления практики.',
    open: 'Настроить мою программу', close: 'Свернуть',
    goalLink: 'Установить ориентиры и цели', goalLinkHint: 'Четыре сферы и отдельные шкалы',
    planLink: 'Просмотреть рекомендованную программу развития', planLinkHint: 'Приоритеты роста и подходящие курсы',
    businessLink: 'Личная коуч-сессия', businessHint: 'Ваш вопрос → три модели на выбор → личная коуч-сессия с сохранением ответов',
    defaultGoalsPreview: 'Пока личные цели не сохранены, автоматический подбор отключён. Начальные ползунки — только образец для редактирования, а не психологическая норма.',
    unsavedGoalsPreview: 'Это предварительный подбор по несохранённым изменениям. Сохраните цели, чтобы закрепить ваш маршрут.',
    goals: 'Желаемые ориентиры', goalHint: 'Ползунки — добровольные личные ориентиры, а не нормы здоровья. Неподходящие для оценки развития шкалы исключены из рекомендаций.',
    measured: 'Результаты тестов', notMeasured: 'Нет измерений', target: 'Цель', axes: 'измеренных направлений',
    myTarget: 'Моя цель', exampleTarget: 'Пример цели · не сохранён', draftTarget: 'Новая цель · не сохранена',
    targetNote: 'Желаемый ориентир, а не результат теста.', loadingTarget: 'Загружаем сохранённые цели…',
    details: 'Уточнить цели по отдельным шкалам', detailsHint: 'По умолчанию каждая шкала наследует цель своей сферы.',
    fineTune: 'Своя цель', inherit: 'Общая цель', save: 'Сохранить цели и подобрать программу',
    saving: 'Сохраняем…', saved: 'Цели сохранены в личном кабинете.',
    loadError: 'Не удалось получить сохранённые цели. Попробуйте открыть раздел снова.',
    saveError: 'Не удалось сохранить цели. Изменения пока доступны только на этом экране.',
    conflict: 'Цели изменились в другой вкладке. Обновите страницу, чтобы не перезаписать их.',
    results: 'Ваши направления роста', resultsDesc: 'Сначала направления с самым большим разрывом между желаемой и текущей позицией.',
    source: 'По тесту', position: 'Позиция', difference: 'До цели', more: 'Остальные шкалы',
    allScales: 'Показать все измеренные шкалы', less: 'Свернуть шкалы',
    report: 'Отчёт теста', tests: 'Дополнить замеры',
    noTests: 'Для расчёта ещё недостаточно подходящих недавних результатов. Выберите тесты: нулевые значения мы не подставляем.',
    missing: 'Пока не измерены', missingHint: 'Эти направления не считаются слабыми и не участвуют в подборе.',
    profileKicker: 'БЕСПЛАТНО · МОЙ ПРОФИЛЬ',
    profileTitle: 'Узнайте себя лучше',
    profileIntro: 'Пройдите пару подходящих тестов, чтобы дополнить ваш психологический портрет. Результаты останутся в личном кабинете.',
    profileProgress: 'направлений исследовано',
    profileMissing: 'Можно ещё исследовать',
    profileMinutes: 'мин', profileQuestions: 'вопросов',
    profileStart: 'Пройти тест',
    profileFilterLabel: 'Выберите тему тестов',
    profileComplete: 'Все направления портрета исследованы. Можно выбрать другую интересную тему.',
    profileFilterEmpty: 'В этой категории сейчас нет других доступных бесплатных тестов. Попробуйте соседнюю вкладку или каталог.',
    profileTopicHint: 'Показаны доступные тесты, связанные с этой темой. Это фильтр интересов, а не диагноз.',
    profileBusinessHint: 'Здесь собраны тесты внимания, ресурсов и повседневной активности, которые могут быть полезны для бизнеса, а не тесты финансов компании.',
    profileShowAll: 'Смотреть все рекомендованные тесты',
    profileMore: 'ещё',
    profileBrowse: 'Выбрать другие тесты',
    profileNoTests: 'Подходящих новых бесплатных тестов сейчас нет. Можно выбрать другие в каталоге.',
    profileNote: 'Неисследованные стороны не являются недостатками. Вы сами выбираете, какие тесты проходить.',
    noGap: 'По доступным шкалам нет положительного разрыва с выбранными целями. При желании измените цели или уточните измерения.',
    courses: 'Подходящие курсы и программы', courseHint: 'Подбор учебных тем по выбранным целям и результатам, а не медицинское назначение.',
    now: 'Доступен', planned: 'Готовится', start: 'Открыть курс', catalog: 'Посмотреть все курсы',
    missingCourse: 'Сначала нужны измерения или изменённые цели, чтобы подобрать темы программы.',
    methodology: 'Как рассчитывается приоритет',
    methodText: 'Разрыв = желаемая позиция минус текущая, только когда разница положительная. Для разных тестов используется направление шкалы из проверенной методологии. Показатели из разных опросников не являются одной универсальной оценкой здоровья, не сравниваются с нормой и не используются для постановки диагнозов. Неизмеренные и устаревшие данные исключены.',
    private: 'Ваши цели хранятся отдельно от ответов тестов. Без вашего действия программа не назначается и специалисту ничего не отправляется.',
    scoreNote: 'Позиции отдельных опросников нельзя считать общей оценкой здоровья или сравнивать как клинические процентили.',
  },
  en: {
    eyebrow: 'MY DEVELOPMENT PATH',
    title: 'Development programme',
    description: 'Choose where you want to grow. We compare your goals with saved assessments and suggest learning priorities.',
    open: 'Set my development goals', close: 'Collapse',
    goalLink: 'Set goals & targets', goalLinkHint: 'Four areas and individual scales',
    planLink: 'View recommended development programme', planLinkHint: 'Growth priorities and suitable courses',
    businessLink: 'Personal Coaching Session', businessHint: 'Your question → three coaching models → private guided session and saved answers',
    defaultGoalsPreview: 'No personal targets are saved yet. The starting sliders are editable placeholders, not a psychological norm; recommendations start after you save.',
    unsavedGoalsPreview: 'This preview uses unsaved changes. Save your targets to keep your development path.',
    goals: 'Your desired levels', goalHint: 'Sliders are optional personal preferences, not health norms; unsuitable measures cannot drive recommendations.',
    measured: 'Test results', notMeasured: 'Not measured', target: 'Goal', axes: 'measured directions',
    myTarget: 'My goal', exampleTarget: 'Example goal · not saved', draftTarget: 'Draft goal · not saved',
    targetNote: 'An editable target, not a test result.', loadingTarget: 'Loading saved goals…',
    details: 'Customize individual scale targets', detailsHint: 'Each scale initially inherits the target of its life area.',
    fineTune: 'Custom goal', inherit: 'Area goal', save: 'Save goals & find programmes',
    saving: 'Saving…', saved: 'Your goals are saved in your private account.',
    loadError: 'Could not retrieve saved goals. Please reopen this section.',
    saveError: 'Could not save your goals. Changes are visible on this screen only.',
    conflict: 'Goals changed in another tab. Refresh to avoid overwriting them.',
    results: 'Your growth priorities', resultsDesc: 'Areas with the greatest positive difference between your chosen targets and available measures come first.',
    source: 'Assessment', position: 'Position', difference: 'To target', more: 'Other scales',
    allScales: 'Show all measured scales', less: 'Show fewer',
    report: 'Test report', tests: 'Complete more tests',
    noTests: 'There are not yet enough recent, suitable results to calculate gaps. Choose assessments; missing values are never treated as zero.',
    missing: 'Not measured yet', missingHint: 'These areas are not considered weaknesses and are excluded from the ranking.',
    profileKicker: 'FREE · MY PROFILE',
    profileTitle: 'Discover more about yourself',
    profileIntro: 'Try a couple of relevant questionnaires to build a fuller personal portrait. Your results stay in your private Cabinet.',
    profileProgress: 'areas explored',
    profileMissing: 'Still to explore',
    profileMinutes: 'min', profileQuestions: 'questions',
    profileStart: 'Take test',
    profileFilterLabel: 'Choose questionnaire topic',
    profileComplete: 'All portrait areas have recorded measurements. You can still explore a new topic.',
    profileFilterEmpty: 'There are no other available free questionnaires in this category. Try another tab or browse the catalog.',
    profileTopicHint: 'These are available questionnaires related to this topic. Categories are for browsing, not diagnosis.',
    profileBusinessHint: 'These questionnaires explore focus, resources and daily functioning that may help with business, not company finances.',
    profileShowAll: 'See all recommended tests',
    profileMore: 'more',
    profileBrowse: 'Explore other tests',
    profileNoTests: 'No new free questionnaires currently match these areas. You can browse the full test catalog.',
    profileNote: 'Unexplored areas are not weaknesses. You choose which questionnaires feel useful.',
    noGap: 'There is no positive gap among the available suitable results and your selected targets. You can adjust your goals or take a fresh assessment.',
    courses: 'Suggested courses and programmes', courseHint: 'Learning options based on your chosen interests and suitable results, not medical treatment plans.',
    now: 'Available', planned: 'In preparation', start: 'Open course', catalog: 'Explore all courses',
    missingCourse: 'Add suitable measures or change your goals to see specific programme themes.',
    methodology: 'How priorities are calculated',
    methodText: 'Gap = your target minus your measured position, counting only positive differences. The direction of each scale is determined by its verified methodology. Scores across different questionnaires are not one universal health score, clinical norm or diagnosis. Missing and outdated measurements are excluded.',
    private: 'Your goals are stored separately from assessment answers. No course is enrolled automatically and nothing is shared with a practitioner when you open this panel.',
    scoreNote: 'Positions from different questionnaires are not an overall health grade or comparable clinical percentiles.',
  },
}
const programmeText = {
  stress: {
    en: { title: coachCourseTitle('anti-stress-skills', 'en'), detail: 'Everyday grounding, regulation, recovery and self-support.' },
    ru: { title: coachCourseTitle('anti-stress-skills', 'ru'), detail: 'Практики устойчивости, саморегуляции, восстановления и поддержки себя.' },
  },
  confidence: {
    en: { title: 'Inner Confidence', detail: 'Self-support, relationships and healthy boundaries.' },
    ru: { title: 'Внутренняя уверенность', detail: 'Опора на себя, отношения и личные границы.' },
  },
  focus: {
    en: { title: 'Focus & Energy', detail: 'Sustainable energy, attention and a calmer mind.' },
    ru: { title: 'Фокус и энергия', detail: 'Ясность, концентрация и посильные шаги в ежедневных делах.' },
  },
}
const goalCheckinCopy = {
  en: { title:'Goal Profile · 3 self-ratings', intro:'Think of one concrete goal. Rate how it feels today (0–10), not how successful or healthy you are. These ratings are personal observations, not results of a validated questionnaire.', instruction:'Choose a value for all three scales to save them. Leave all blank if you only want to save development targets.', empty:'Not assessed', low:'Not at all', high:'Very much', clear:'Clear my ratings', missing:'Choose all 3 ratings, or clear all, before saving.', saved:'Saved privately' },
  ru: { title:'Профиль цели · 3 самооценки', intro:'Подумайте об одной конкретной цели. Оцените её сегодня по шкале 0–10. Это ваши наблюдения, а не психологический диагноз и не результаты стандартизированного теста.', instruction:'Чтобы сохранить профиль цели, заполните все три шкалы. Если хотите сохранить только цели развития, оставьте их пустыми.', empty:'Не оценено', low:'Совсем нет', high:'Полностью', clear:'Очистить мои оценки', missing:'Заполните все 3 оценки или очистите их перед сохранением.', saved:'Сохранено приватно' },
  es: { title:'Perfil de la meta · 3 autoevaluaciones', intro:'Piensa en una meta concreta. Evalúa cómo te sientes hoy (0–10), no tu salud ni tu éxito. Son observaciones personales, no pruebas clínicas validadas.', instruction:'Completa las tres escalas o déjalas todas vacías para guardar solo otros objetivos.', empty:'No evaluado', low:'Nada', high:'Mucho', clear:'Borrar mis puntuaciones', missing:'Completa las tres escalas o bórralas antes de guardar.', saved:'Guardado en privado' },
}
const emptyGoalRatings = () => Object.fromEntries(GOAL_RATING_KEYS.map(key => [key, '']))
const initialGoals = () => ({
  version: DEVELOPMENT_GOALS_VERSION,
  targets: { ...DEFAULT_DEVELOPMENT_TARGETS },
  details: {},
})
const percent = n => Number.isFinite(n) ? String(Math.round(n)) + '%' : '—'
const axisLabel = (axis, locale) => TEST_EXPLORER_AXIS_LABELS[axis]?.[locale] ||
  TEST_EXPLORER_AXIS_LABELS[axis]?.en || axis

function ProfileTestCard({ test, index, lang, copy }) {
  return <article className={styles.profileTestCard} data-recommended-profile-test={test.key}>
    <span className={styles.profileTestNumber} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
    <span className={styles.profileTestCopy}>
      <strong>{test.title}</strong>
      <small>{test.durationMinutes ? '~' + test.durationMinutes + ' ' + copy.profileMinutes : ''}
        {test.durationMinutes && test.questionCount ? ' · ' : ''}
        {test.questionCount ? test.questionCount + ' ' + copy.profileQuestions : ''}</small>
      {test.covers.length > 0 && <span>{test.covers.slice(0, 3).map(axis => axisLabel(axis, lang)).join(' · ')}</span>}
    </span>
    <Link href={'/' + lang + '/app/monitoring/' + encodeURIComponent(test.key)}
      prefetch={false} className={styles.profileTestAction} aria-label={copy.profileStart + ': ' + test.title}>
      {copy.profileStart}<ArrowRight size={17} aria-hidden="true" />
    </Link>
  </article>
}

function TargetSlider({ title, value, onChange, compact = false, ariaLabel = title }) {
  return <label className={compact ? styles.subSlider : styles.slider}>
    <span className={styles.sliderTitle}>{title}</span>
    <span className={styles.sliderValue}>{percent(value)}</span>
    <input type="range" min="0" max="100" step="5" value={value}
      aria-label={ariaLabel} onChange={event => onChange(Number(event.target.value))} />
    {!compact && <span className={styles.endpoints} aria-hidden="true"><span>0</span><span>100</span></span>}
  </label>
}

export default function DevelopmentProgram({accountId,...props}){
  if(!accountId)return null
  return <DevelopmentProgramForAccount key={accountId} accountId={accountId} {...props}/>
}
function DevelopmentProgramForAccount({ results = [], accountId, locale = 'en', hideBottomNotes = false }) {
  const lang = locale === 'ru' ? 'ru' : 'en'
  const t = words[lang]
  const goalCopy = goalCheckinCopy[locale] || goalCheckinCopy.en
  const lifetime=useRef(false),saveLock=useRef(false)
  // Invalidate pending owner-bound completions synchronously when the view unmounts.
  useLayoutEffect(()=>{lifetime.current=true;return ()=>{lifetime.current=false}},[])
  const [expanded, setExpanded] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [goals, setGoals] = useState(initialGoals)
  const [revision, setRevision] = useState(0)
  const [goalDraft, setGoalDraft] = useState(emptyGoalRatings)
  const [goalDraftDirty, setGoalDraftDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [savedMessage, setSavedMessage] = useState('')
  const [dirty, setDirty] = useState(false)
  const [detailed, setDetailed] = useState(false)
  const [activePanel, setActivePanel] = useState(null)
  const [activeDomain, setActiveDomain] = useState('all')
  const [allRows, setAllRows] = useState(false)

  useEffect(() => {
    const revealGoals = () => {
      setExpanded(true)
      setActivePanel('goals')
      // Open editor only. Never save goal ratings or personal data without the user's action.
      requestAnimationFrame(() => document.getElementById('hh-development-program')?.scrollIntoView({block:'start'}))
    }
    const openGoalsLink = () => {
      if (window.location.hash === '#hh-development-program') revealGoals()
    }
    openGoalsLink()
    window.addEventListener('hashchange', openGoalsLink)
    window.addEventListener('hh:open-development-goals', revealGoals)
    return () => {
      window.removeEventListener('hashchange', openGoalsLink)
      window.removeEventListener('hh:open-development-goals', revealGoals)
    }
  }, [])

  useEffect(() => {
    if (!expanded || !accountId || loaded) return
    let active = true
    setLoading(true)
    appFetch('development-goals', undefined, 'GET', { accountId })
      .then(value => {
        if (!active) return
        setGoals(value.goals)
        setGoalDraft(Object.fromEntries(GOAL_RATING_KEYS.map(key => [key, value.goals?.goalCheckin?.values?.[key] == null ? '' : String(value.goals.goalCheckin.values[key])])) )
        setGoalDraftDirty(false)
        setRevision(value.revision)
        setLoaded(true)
        if (value.revision > 0) setActivePanel(current => current ?? 'plan')
        setError('')
      })
      .catch(() => { if (active) setError(t.loadError) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [expanded, accountId, loaded, t.loadError])

  const plan = useMemo(() => buildDevelopmentPlan({ results, goals, locale: lang }), [results, goals, lang])
  // Unlike growth-goal eligibility, portrait coverage includes audited descriptive
  // measurements. Never label an answered, descriptive profile area as missing.
  const portrait = useMemo(() => activePanel === 'plan' ? buildPsychPortrait(results) : null,
    [activePanel, results])
  const missingPortraitAxes = useMemo(() => portrait
    ? PORTRAIT_AXIS_ORDER.filter(axis => !portrait.axes[axis]) : [], [portrait])
  const profileTestEntries = useMemo(() => activePanel === 'plan'
    ? buildExplorerEntries({ locale: lang, audience: 'account' }) : [], [activePanel, lang])
  const recommendedTests = useMemo(() => missingPortraitAxes.length
    ? recommendUnmeasuredPortraitTests({
        entries: profileTestEntries, results, missingAxes: missingPortraitAxes,
      }) : [], [profileTestEntries, missingPortraitAxes, results])
  // All includes the complete vetted browse set, with personally missing
  // dimensions ranked first. A questionnaire is shown only once.
  const allTopicTests = useMemo(() => recommendProfileTopicTests({
    entries: profileTestEntries, results, category: 'all', missingAxes: missingPortraitAxes,
  }), [profileTestEntries, results, missingPortraitAxes])
  const displayedTests = useMemo(() => activeDomain === 'all'
    ? [...recommendedTests, ...allTopicTests.filter(test => !recommendedTests.some(item => item.key === test.key))]
    : recommendProfileTopicTests({
      entries: profileTestEntries, results, category: activeDomain, missingAxes: missingPortraitAxes,
    }), [activeDomain, recommendedTests, allTopicTests, profileTestEntries, results, missingPortraitAxes])
  const changeSector = (key, value) => {
    setGoals(previous => ({ ...previous, targets: { ...previous.targets, [key]: value } }))
    setDirty(true)
    setSavedMessage('')
  }
  const changeDetail = (axis, value) => {
    setGoals(previous => ({ ...previous, details: { ...previous.details, [axis]: value } }))
    setDirty(true)
    setSavedMessage('')
  }
  const toggleDetail = axis => {
    setGoals(previous => {
      const details = { ...previous.details }
      if (Object.prototype.hasOwnProperty.call(details, axis)) delete details[axis]
      else {
        const sector = PORTRAIT_SECTORS.find(item => item.axes.includes(axis))
        details[axis] = previous.targets[sector.key]
      }
      return { ...previous, details }
    })
    setDirty(true)
    setSavedMessage('')
  }
  async function saveGoals() {
    if (busy || saveLock.current || !loaded || !lifetime.current) return
    const values = GOAL_RATING_KEYS.map(key => goalDraft[key])
    if (goalDraftDirty && values.some(value => value !== '') && values.some(value => value === '')) {
      setError(goalCopy.missing)
      return
    }
    saveLock.current=true
    setBusy(true)
    setError('')
    setSavedMessage('')
    try {
      const checkin = goalDraftDirty ? {
        goalCheckin: values.every(value => value === '') ? null : {
          values: Object.fromEntries(GOAL_RATING_KEYS.map(key => [key, Number(goalDraft[key])])),
          measuredAt: new Date().toISOString(),
        },
      } : {}
      const value = await appFetch('development-goals', { ...goals, ...checkin, revision }, 'POST', { accountId })
      if(!lifetime.current)return
      setGoals(value.goals)
      setGoalDraft(Object.fromEntries(GOAL_RATING_KEYS.map(key => [key, value.goals?.goalCheckin?.values?.[key] == null ? '' : String(value.goals.goalCheckin.values[key])])) )
      setGoalDraftDirty(false)
      window.dispatchEvent(new Event('hh:goal-checkin-saved'))
      setRevision(value.revision)
      setDirty(false)
      setActivePanel('plan')
      setSavedMessage(t.saved)
    } catch (cause) {
      if(lifetime.current)setError(cause?.code === 'DEVELOPMENT_GOALS_CONFLICT' ? t.conflict : t.saveError)
    } finally {
      saveLock.current=false
      if(lifetime.current)setBusy(false)
    }
  }

  return <section id="hh-development-program" className={styles.root} data-testid="reports-development-program">
    <button type="button" className={styles.trigger} aria-expanded={expanded} aria-controls="hh-development-program-body"
      onClick={() => setExpanded(value => !value)}>
      <span className={styles.iconCircle}><Target size={21} aria-hidden="true" /></span>
      <span className={styles.triggerCopy}>
        <span className={styles.kicker}>{t.eyebrow}</span>
        <strong>{t.title}</strong>
        <small>{t.description}</small>
      </span>
      <span className={styles.triggerAction}>{expanded ? t.close : t.open}
        <ChevronDown size={17} className={expanded ? styles.rotated : ''} aria-hidden="true" />
      </span>
    </button>
    {expanded && <div className={styles.body} id="hh-development-program-body">
      <div className={styles.sectionLinks} role="group" aria-label={t.title}>
        <button type="button" className={styles.sectionLink} aria-expanded={activePanel === 'goals'}
          aria-controls="hh-development-goals-panel" onClick={() => setActivePanel(value => value === 'goals' ? null : 'goals')}>
          <span className={styles.sectionLinkIcon}><SlidersHorizontal size={18} aria-hidden="true" /></span>
          <span className={styles.sectionLinkCopy}><strong>{t.goalLink}</strong><small>{t.goalLinkHint}</small></span>
          <ChevronDown size={18} className={activePanel === 'goals' ? styles.rotated : ''} aria-hidden="true" />
        </button>
        <button type="button" className={styles.sectionLink} aria-expanded={activePanel === 'plan'}
          aria-controls="hh-development-recommendations-panel" onClick={() => setActivePanel(value => value === 'plan' ? null : 'plan')}>
          <span className={styles.sectionLinkIcon}><BookOpen size={18} aria-hidden="true" /></span>
          <span className={styles.sectionLinkCopy}><strong>{t.planLink}</strong><small>{t.planLinkHint}</small></span>
          <ChevronDown size={18} className={activePanel === 'plan' ? styles.rotated : ''} aria-hidden="true" />
        </button>
        <Link href={'/' + lang + '/coaching'} prefetch={false} className={styles.sectionLink} data-development-personal-coaching-course>
          <span className={styles.sectionLinkIcon}><Target size={18} aria-hidden="true" /></span>
          <span className={styles.sectionLinkCopy}><strong>{t.businessLink}</strong><small>{t.businessHint}</small></span>
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
        {(savedMessage || (loaded && revision > 0 && !dirty)) && !dirty && <p className={styles.success} role="status"><CheckCircle2 size={16} aria-hidden="true" />{savedMessage || t.saved}</p>}
      </div>
      {loading && <p className={styles.status} role="status">{lang === 'ru' ? 'Загружаем цели…' : 'Loading goals…'}</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {activePanel === 'goals' && <div id="hh-development-goals-panel" className={styles.panel}>
      <div className={styles.sectionHeading}>
        <span className={styles.pill}><SlidersHorizontal size={15} aria-hidden="true" /> {t.goals}</span>
        <p>{t.goalHint}</p>
      </div>
      <fieldset className={styles.goalCheckin} data-goal-checkin-editor disabled={!loaded || busy}>
        <legend>{goalCopy.title}</legend>
        <p>{goalCopy.intro}</p>
        <div className={styles.goalRatingGrid}>
          {GOAL_RATING_KEYS.map(key => <label className={styles.goalRatingRow} key={key}>
            <span>{GOAL_RATING_LABELS[key]?.[locale] || GOAL_RATING_LABELS[key].en}</span>
            <select data-goal-checkin-control={key}
              value={goalDraft[key]} onChange={event => {
                setGoalDraft(previous => ({...previous, [key]: event.target.value}))
                setGoalDraftDirty(true); setDirty(true); setSavedMessage(''); setError('')
              }}>
              <option value="">{goalCopy.empty}</option>
              {Array.from({length:11}, (_, value) => <option key={value} value={String(value)}>{value} / 10</option>)}
            </select>
          </label>)}
        </div>
        <div className={styles.goalCheckinFooter}>
          <small>{goalCopy.instruction} · 0: {goalCopy.low} · 10: {goalCopy.high}</small>
          <button type="button" onClick={() => {
            setGoalDraft(emptyGoalRatings()); setGoalDraftDirty(true); setDirty(true); setError('')
          }}>{goalCopy.clear}</button>
        </div>
      </fieldset>
      <div className={styles.sectorGrid}>
        {PORTRAIT_SECTORS.map(sector => {
          const summary = plan.sectors.find(item => item.key === sector.key)
          const measuredAxes = summary?.measuredAxes || 0
          const hasMeasurements = measuredAxes > 0
          const goalLabel = revision === 0 && !dirty ? t.exampleTarget : dirty ? t.draftTarget : t.myTarget
          return <article className={styles.sectorCard} key={sector.key} data-development-sector={sector.key}>
            <div className={styles.sectorTop}>
              <strong>{sector.label[lang]}</strong>
            </div>
            <div className={styles.currentRow} data-development-current={hasMeasurements ? 'available' : 'unmeasured'}>
              <span className={styles.currentLabel}>{t.measured}</span>
              <strong className={hasMeasurements ? styles.currentCount : styles.currentMissing}>
                {hasMeasurements ? measuredAxes + ' / ' + sector.axes.length + ' ' + t.axes : t.notMeasured}
              </strong>
            </div>
            <div className={styles.targetArea} data-development-target-editor>
              {loaded ? <TargetSlider title={goalLabel} ariaLabel={sector.label[lang] + ' · ' + t.target}
                value={goals.targets[sector.key]} onChange={n => changeSector(sector.key, n)} /> :
                <p className={styles.targetLoading}>{t.loadingTarget}</p>}
              <small className={styles.targetNote}>{t.targetNote}</small>
            </div>
          </article>
        })}
      </div>
      <details className={styles.details} open={detailed} onToggle={event => setDetailed(event.currentTarget.open)}>
        <summary><span><SlidersHorizontal size={17} aria-hidden="true" />{t.details}</span><ChevronDown size={17} aria-hidden="true" /></summary>
        <p className={styles.helper}>{t.detailsHint}</p>
        {PORTRAIT_SECTORS.map(sector => <section className={styles.detailSector} key={sector.key}>
          <h4>{sector.label[lang]}</h4>
          {sector.axes.map(axis => {
            const customized = Object.prototype.hasOwnProperty.call(goals.details, axis)
            return <div className={styles.detailRow} key={axis}>
              <div className={styles.detailRowHead}>
                <span>{axisLabel(axis, lang)}</span>
                <button type="button" onClick={() => toggleDetail(axis)}
                  className={customized ? styles.customized : styles.inherit}
                  aria-pressed={customized}>{customized ? t.fineTune : t.inherit}
                </button>
              </div>
              {customized ? <TargetSlider compact title={axisLabel(axis, lang)} value={goals.details[axis]}
                onChange={n => changeDetail(axis, n)} /> :
                <span className={styles.inheritedValue}>{t.target}: {percent(goals.targets[sector.key])}</span>}
            </div>
          })}
        </section>)}
      </details>
      <div className={styles.saveArea}>
        <button type="button" className={styles.save} disabled={busy || !loaded}
          onClick={saveGoals}>
          {busy ? <Sparkles size={17} aria-hidden="true" /> : <Save size={17} aria-hidden="true" />}
          {busy ? t.saving : t.save}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
      </div>}
      {activePanel === 'plan' && <div id="hh-development-recommendations-panel" className={`${styles.panel} ${styles.planPanel}`}>
        {!loaded ? <p className={styles.status}>{loading ? (lang === 'ru' ? 'Загружаем цели…' : 'Loading goals…') : t.loadError}</p> : <>
        {revision === 0 && !dirty && <p className={styles.previewNote}>{t.defaultGoalsPreview}</p>}
        {dirty && <p className={styles.previewNote}>{t.unsavedGoalsPreview}</p>}
        <div className={styles.plan} data-testid="development-recommendations">
        <header className={styles.planHeading}><span className={styles.pill}><Target size={15} aria-hidden="true" /> {t.results}</span><p>{t.resultsDesc}</p></header>
        {revision === 0 && !dirty ? <p className={styles.empty}>{t.defaultGoalsPreview}</p> : plan.priorities.length > 0 ? <div className={styles.priorityList}>
          {(allRows ? plan.priorities : plan.priorities.slice(0, 3)).map((item, index) => <article key={item.id} className={styles.priorityCard}>
            <div className={styles.priorityIndex}>{index + 1}</div>
            <div className={styles.priorityMain}>
              <strong>{axisLabel(item.axis, lang)} <span>· {item.label}</span></strong>
              <small>{t.source}: {item.testTitle}</small>
              <div className={styles.gapTrack} role="img"
                aria-label={t.position + ': ' + percent(item.current) + '. ' + t.target + ': ' + percent(item.target)}>
                <span className={styles.currentFill} style={{ width: item.current + '%' }} />
                <span className={styles.goalMarker} style={{ left: item.target + '%' }} />
              </div>
              <div className={styles.priorityFoot}><span>{t.position}: {percent(item.current)} · {t.target}: {percent(item.target)}</span>
                <Link href={'/' + lang + '/app/results/' + encodeURIComponent(item.resultId)} prefetch={false}>{t.report} <ArrowRight size={13} aria-hidden="true" /></Link>
              </div>
            </div>
            <span className={styles.gapValue}>+{percent(item.gap)}</span>
          </article>)}
        </div> : <p className={styles.empty}>{plan.rows.length ? t.noGap : t.noTests}</p>}
        {plan.priorities.length > 3 && <button type="button" className={styles.textButton} onClick={() => setAllRows(value => !value)}>
          {allRows ? t.less : t.allScales}<ChevronDown size={15} aria-hidden="true" />
        </button>}
        </div>
        {portrait && <section className={styles.profileInvitation}
          aria-labelledby="hh-profile-invitation-title" data-testid="development-profile-tests">
          <div className={styles.profileInvitationHeader}>
            <span className={styles.profileInvitationIcon} aria-hidden="true"><ClipboardList size={24} /></span>
            <div className={styles.profileInvitationHeading}>
              <span className={styles.profileInvitationKicker}>{t.profileKicker}</span>
              <h3 id="hh-profile-invitation-title">{t.profileTitle}</h3>
              <p>{t.profileIntro}</p>
            </div>
            <span className={styles.profileInvitationProgress}>{portrait.answeredCount} / {portrait.totalCount}
              <small>{t.profileProgress}</small>
            </span>
          </div>
          <div className={styles.profileDomainTabs} role="group" aria-label={t.profileFilterLabel} data-profile-test-tabs>
            {PROFILE_TEST_DOMAINS.map(domain => <button type="button" key={domain.key}
              className={styles.profileDomainTab} data-profile-test-domain={domain.key}
              aria-pressed={activeDomain === domain.key} onClick={() => setActiveDomain(domain.key)}>
              {domain.label[lang]}
            </button>)}
          </div>
          {missingPortraitAxes.length > 0 ? <p className={styles.profileInvitationMissing}>
            {t.profileMissing}: {missingPortraitAxes.slice(0, 3).map(axis => axisLabel(axis, lang)).join(' · ')}
            {missingPortraitAxes.length > 3 ? ' · +' + (missingPortraitAxes.length - 3) : ''}
          </p> : <p className={styles.profileInvitationMissing}>{t.profileComplete}</p>}
          {activeDomain !== 'all' && <p className={styles.profileDomainHint}>
            {activeDomain === 'business' ? t.profileBusinessHint : t.profileTopicHint}
          </p>}
          {displayedTests.length > 0 ? <div className={styles.profileTestList}>
            {displayedTests.slice(0, 2).map((test, index) => <ProfileTestCard
              key={test.key} test={test} index={index} lang={lang} copy={t} />)}
          </div> : <p className={styles.profileNoTests}>
            {activeDomain === 'all' ? t.profileNoTests : t.profileFilterEmpty}
          </p>}
          {displayedTests.length > 2 && <details key={activeDomain} className={styles.profileTestMore}>
            <summary>
              <span>{t.profileShowAll}</span>
              <span>{displayedTests.length - 2} {t.profileMore}<ChevronDown size={17} aria-hidden="true" /></span>
            </summary>
            <div className={styles.profileTestMoreList}>
              {displayedTests.slice(2).map((test, index) => <ProfileTestCard
                key={test.key} test={test} index={index + 2} lang={lang} copy={t} />)}
            </div>
          </details>}
          <div className={styles.profileInvitationFooter}>
            <small>{t.profileNote}</small>
            <Link href={'/' + lang + '/app/tests?explore=1'} prefetch={false}>
              {t.profileBrowse}<ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </section>}
        <div className={styles.courseSection}>
          <div className={styles.sectionHeading}><span className={styles.pill}><BookOpen size={16} aria-hidden="true" />{t.courses}</span><p>{t.courseHint}</p></div>
          {(revision > 0 || dirty) && plan.courses.length ? <div className={styles.courses}>
            {plan.courses.map(course => {
              const copy = programmeText[course.id]?.[lang]
              return <article key={course.id} className={styles.courseCard}>
                <span className={`${styles.courseArtwork} ${styles[course.id + 'Artwork'] || ''}`} aria-hidden="true" />
                <div className={styles.courseContent}>
                  <div className={styles.courseTop}><span className={course.available ? styles.available : styles.planned}>
                    {course.available ? t.now : t.planned}</span><strong>{copy?.title || course.id}</strong></div>
                  <p>{copy?.detail}</p>
                  <small>{course.matchedAxes.map(axis => axisLabel(axis, lang)).join(' · ')}</small>
                </div>
                {course.available && <Link className={styles.courseAction} href={'/' + lang + '/app/course?program=' + course.id} prefetch={false}>
                  {t.start}<ArrowRight size={16} aria-hidden="true" /></Link>}
              </article>
            })}
          </div> : <p className={styles.empty}>{t.missingCourse}</p>}
          <Link className={styles.catalogLink} href={'/' + lang + '/academy'} prefetch={false}>{t.catalog}<ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      {!hideBottomNotes && <>
      <details className={styles.method}>
        <summary><CircleHelp size={16} aria-hidden="true" />{t.methodology}<ChevronDown size={15} aria-hidden="true" /></summary>
        <p>{t.methodText}</p>
      </details>
      <p className={styles.privacy}><LockKeyhole size={14} aria-hidden="true" />{t.private}</p>
      <p className={styles.privacy}>{t.scoreNote}</p>
      </>}
        </>}
      </div>}
    </div>}
  </section>
}
