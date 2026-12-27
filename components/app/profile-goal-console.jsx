'use client'

import {coachCourseTitle,coachCourseDetailsHref} from '@/lib/coaching/course-catalog.mjs'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, PlayCircle, CalendarDays, ChevronDown, ChevronRight, ClipboardList, Compass, Flame, Gem, Info, Leaf, Plus, Rocket, ShieldCheck, Target } from 'lucide-react'
import { appFetch } from '@/lib/app/client-fetch'
import css from './profile-goal-console.module.css'
import ProfileProgramRequest from './profile-program-request'
import AuthorApproachIntro from './author-approach-intro'
import { ALCHEMY_OVERVIEW } from '@/lib/app/author-approaches.mjs'
import GoalLandingSections, { GoalLandingSessionDetail } from '@/components/goal-landing-sections'
import {getPersonalGoalLanding} from '@/lib/goal-landing.mjs'
import { GOAL_V2_GROUP } from '@/lib/coaching/my-goal-v2.mjs'
import { guideGoalV2Progress } from '@/lib/app/daybook-guide.mjs'
import { collectJournalExport } from '@/lib/app/daybook-journal-export.mjs'
import { profileDaybookHref, goalV2DaybookHref } from '@/lib/profile/profile-daybook-route.mjs'

const VALID_GOALS = new Set(['active', 'accepted', 'in_progress'])
const stageIcons = [Target, Leaf, ShieldCheck, ClipboardList, Flame, Compass, Gem, Rocket]
const STEPS = GOAL_V2_GROUP.sessions.map((s,i)=>({...s,icon:stageIcons[i]}))
const COPY = {
  en: {
    goals: 'My Goals', add: 'Create a new goal', empty: 'No goal selected yet. You can explore all 8 steps now.',
    error: 'Saved goals are temporarily unavailable.', retry: 'Open my goals',
    hint: 'Choose a goal to see its eight-stage path.', plan: '8 Stages of Transformation',
    zero: 'Create a new goal', zeroDetail: 'Name your goal and describe what you want',
    progress: 'Goal progress', unmeasured: 'Not measured', ready: 'Ready', active: 'Active', done: 'Done', locked: 'Locked',
    noStages: 'Step progress appears after it has been saved; these are entry points, not completed stages.',
    stageProgress: 'Step progress', open: 'Explore', start: 'Start',
    lesson: 'Take lesson', week: 'Session', of: 'of', courseProgress: 'Practice progress', completedWeeks: 'sessions of practice completed', courseDone: 'All practices completed', courseLoading: 'Loading course progress…', courseError: 'Course progress unavailable', courseRetry: 'Retry',
  },
  ru: {
    goals: 'Мои цели', add: 'Создать новую цель', empty: 'Цель пока не выбрана. Все 8 этапов доступны для знакомства.',
    error: 'Пока не удалось загрузить сохранённые цели.', retry: 'Открыть мои цели',
    hint: 'Выберите цель, чтобы пройти её восемь этапов.', plan: '8 этапов трансформации',
    zero: 'Создать новую цель', zeroDetail: 'Назовите цель и опишите желаемый результат',
    progress: 'Прогресс цели', unmeasured: 'Не измерен', ready: 'Доступен', active: 'Активен', done: 'Пройден', locked: 'Закрыт',
    noStages: 'Процент появится после сохранения прогресса этапа. Доступ к практикам не означает завершение.',
    stageProgress: 'Прогресс этапа', open: 'Открыть', start: 'Начать',
    lesson: 'Пройти урок', week: 'Сессия', of: 'из', courseProgress: 'Прогресс практик', completedWeeks: 'сессий с выполненными практиками', courseDone: 'Все практики выполнены', courseLoading: 'Загрузка прогресса курса…', courseError: 'Прогресс курса недоступен', courseRetry: 'Повторить',
  },
  es: {
    goals: 'Mis metas', add: 'Crear una nueva meta', empty: 'Aún no has elegido una meta. Puedes explorar las 8 etapas.',
    error: 'No se pudieron cargar las metas guardadas.', retry: 'Abrir mis metas',
    hint: 'Elige una meta para explorar sus ocho etapas.', plan: '8 etapas de transformación',
    zero: 'Crear una nueva meta', zeroDetail: 'Nombra tu meta y describe el resultado deseado',
    progress: 'Progreso de la meta', unmeasured: 'Sin medir', ready: 'Disponible', active: 'Activo', done: 'Hecho', locked: 'Bloqueado',
    noStages: 'El porcentaje aparece cuando se guarda el avance. Abrir una práctica no significa completarla.',
    stageProgress: 'Progreso del paso', open: 'Explorar', start: 'Empezar',
    lesson: 'Hacer lección', week: 'Sesión', of: 'de', courseProgress: 'Progreso de prácticas', completedWeeks: 'sesiones con prácticas completadas', courseDone: 'Prácticas completadas', courseLoading: 'Cargando progreso…', courseError: 'Progreso no disponible', courseRetry: 'Reintentar',
  },
}
const LANDING = {
  en: { label: 'GOAL PROGRAM', intro: 'Eight sessions to achieve your goal and reveal your personal potential.', start: 'Start Program', details: 'Program Details', benefits: 'What you’ll gain', items: [['Clarity & Direction','Understand your goal'],['Energy & Motivation','Find your inner drive'],['Action Plan','Build your next steps'],['Real Results','Track meaningful progress']], subtitle: 'From vision to self-realization.', current: 'My current goal', create: 'Choose what you want to work on', overview: 'Program overview' },
  ru: { label: 'ПРОГРАММА ЦЕЛИ', intro: 'Восемь сессий для достижения цели и раскрытия личного потенциала.', start: 'Начать программу', details: 'О программе', benefits: 'Что даст программа', items: [['Ясность и направление','Понять свою цель'],['Энергия и мотивация','Найти внутреннюю силу'],['План действий','Определить шаги'],['Результаты','Отследить изменения']], subtitle: 'От видения к самореализации.', current: 'Моя текущая цель', create: 'Выберите, над чем хотите поработать', overview: 'Обзор программы' },
  es: { label: 'PROGRAMA DE METAS', intro: 'Ocho sesiones para avanzar hacia tu meta y descubrir tu potencial.', start: 'Iniciar programa', details: 'Ver programa', benefits: 'Qué conseguirás', items: [['Claridad y dirección','Comprender tu meta'],['Energía y motivación','Encontrar tu impulso'],['Plan de acción','Definir tus pasos'],['Resultados','Medir tu progreso']], subtitle: 'De la visión a la autorrealización.', current: 'Mi meta actual', create: 'Elige en qué quieres trabajar', overview: 'Resumen del programa' },
}
const COMPACT_LANDING = {
  en:{title:'My Goal',tagline:'From vision to self-realization',start:'Begin your journey',details:'Program tools',progress:'My progress',progressNote:'Create a goal to track your completed sessions and saved progress.',tools:'Coaching, systemic mapping, assessments and guided reflection.',benefits:['Clarity','Energy','Action plan','Progress']},
  ru:{title:'Моя цель',tagline:'От видения к самореализации',start:'Начать свой путь',details:'Инструменты программы',progress:'Мой прогресс',progressNote:'Создайте цель, чтобы отслеживать пройденные сессии и сохранённые результаты.',tools:'Коучинг, системные расстановки, диагностика и практики саморефлексии.',benefits:['Ясность','Энергия','План действий','Результат']},
  es:{title:'Mi meta',tagline:'De la visión a la autorrealización',start:'Comenzar mi camino',details:'Herramientas del programa',progress:'Mi progreso',progressNote:'Crea una meta para consultar las sesiones completadas y el progreso guardado.',tools:'Coaching, mapas sistémicos, evaluaciones y reflexión guiada.',benefits:['Claridad','Energía','Plan de acción','Progreso']},
}
const benefitIcons=[Compass,Flame,ClipboardList,CheckCircle2]
const percent = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100 ? Math.round(value) : null
const validGoal = goal => goal && typeof goal.title === 'string' && goal.title.trim() && VALID_GOALS.has(goal.status)
export function goalList(data) {
  const roots = Array.isArray(data?.goals) ? data.goals : []
  const nested = Array.isArray(data?.domains) ? data.domains.flatMap(domain => Array.isArray(domain?.goals) ? domain.goals : []) : []
  const seen = new Set()
  return [...roots, ...nested].filter(validGoal).filter(goal => {
    const id = String(goal.id || '')
    if (!id || seen.has(id)) return false
    seen.add(id)
    return true
  }).slice(0, 24)
}
function getStatus(step, value, t) {
  if (step?.status === 'completed' || step?.status === 'done') return t.done
  if (step?.status === 'active' || step?.status === 'in_progress') return t.active
  if (step?.status === 'locked') return t.locked
  if (value === 100) return t.done
  return t.ready
}
export default function ProfileGoalConsole({ locale = 'en', root = '/en/app', accountId = null, children, selectedGoalId = null, cabinetSnapshot = null, supportFormat = null, formatCards = null, supportSlides = null, supportIntro = null, supportLabel = null, supportTitle = null, supportRequest = undefined, supportContext = "support", goalTradition = "about", approachHero = null, presentation = null }) {
  const lang = Object.hasOwn(COPY, locale) ? locale : 'en'
  const t = COPY[lang]
  const landing = LANDING[lang]
  const [state, setState] = useState({ owner: null, loading: Boolean(accountId), error: false, plan: null })
  const [expandedStage, setExpandedStage] = useState(null)
  const [course, setCourse] = useState({ owner: null, entries: null, error: false })
  const [courseRetry, setCourseRetry] = useState(0)
  useEffect(() => {
    if (!accountId || cabinetSnapshot) return undefined
    const controller = new AbortController()
    setExpandedStage(null)
    setState({ owner: accountId, loading: true, error: false, plan: null })
    appFetch('coaching-life-plan?locale=' + lang, undefined, 'GET', { accountId, signal: controller.signal })
      .then(plan => { if (!controller.signal.aborted) setState({ owner: accountId, loading: false, error: false, plan }) })
      .catch(() => { if (!controller.signal.aborted) setState({ owner: accountId, loading: false, error: true, plan: null }) })
    return () => controller.abort()
  }, [accountId, lang, cabinetSnapshot])
  const view = cabinetSnapshot?.owner === accountId ? cabinetSnapshot : state.owner === accountId ? state : { owner: null, loading: Boolean(accountId), error: false, plan: null }
  const goals = useMemo(() => goalList(view.plan), [view.plan])
  const selected = selectedGoalId ? goals.find(goal => String(goal.id) === selectedGoalId) || null : goals[0] || null
  const hasSelected = Boolean(selected)
  useEffect(() => {
    if (!accountId || !hasSelected || cabinetSnapshot) return undefined
    const controller = new AbortController()
    setCourse({ owner: accountId, entries: null, error: false })
    const scopedFetch = (path, body, method, options) => appFetch(path, body, method, {...options, signal: controller.signal})
    collectJournalExport(scopedFetch, accountId, () => !controller.signal.aborted)
      .then(result => { if (!controller.signal.aborted) setCourse({ owner: accountId, entries: result.entries, error: false }) })
      .catch(() => { if (!controller.signal.aborted) setCourse({ owner: accountId, entries: null, error: true }) })
    return () => controller.abort()
  }, [accountId, hasSelected, courseRetry, cabinetSnapshot])
  const courseView = cabinetSnapshot?.owner === accountId ? {entries:cabinetSnapshot.entries,error:cabinetSnapshot.entriesError} : course.owner === accountId ? course : {entries: null, error: false}
  const goalId = selected ? String(selected.id) : null
  const progress = useMemo(() => courseView.entries && goalId ? guideGoalV2Progress(courseView.entries, goalId) : null, [courseView.entries, goalId])
  const records = STEPS.map((_,i)=>{const n=progress?.stageCounts[i];return n?{status:n.completed===n.total?'completed':n.completed?'active':'ready',progressPercent:n.completed*100/n.total}:null})
  const scores = records.map(row => percent(row?.progressPercent))
  const overall = progress?.percent ?? null
  const next = progress?.next
  const lessonHref = next && goalId ? goalV2DaybookHref(root, goalId, next.week, next.step) : null
  const goalHref = lessonHref || goalV2DaybookHref(root, goalId)
  const ready = !view.loading && !view.error
  const showLanding = ready && !selected
  const showGoalCourse = !showLanding || !supportFormat || supportFormat==='basic'
  const startHref = root + '/daybook?start=vector&goalVersion=2'
  const compactLanding = showLanding && showGoalCourse && supportContext==='consulting'
  const guided=compactLanding?getPersonalGoalLanding(lang,goalTradition):null
  const compact=guided?{...COMPACT_LANDING[lang],...guided.compact}:COMPACT_LANDING[lang]
  const fullTraditionLanding=Boolean(guided&&guided.tradition!=='about')
  const personalAbout=compactLanding&&guided?.tradition==='about'
  const approachTitle={en:'Temple Archetypal Coaching',ru:'Храмовый архетипический коучинг',es:'Coaching arquetípico de templo'}[lang]
  const approachTagline={en:'Achieve your goal',ru:'Достигните своей цели',es:'Alcanza tu meta'}[lang]
  return <section className={css.console} data-profile-goal-console data-account-scoped={Boolean(accountId)} data-goal-selected={Boolean(selected)} data-goal-compact={compactLanding || undefined} data-goal-tradition={compactLanding?guided.tradition:undefined}>
    {showLanding && <header className={css.programHero} id={supportFormat==='pro'?'temple-mysteries-request':undefined} data-goal-program-landing data-profile-space-scenic data-approach-hero={compactLanding&&guided?.tradition!=='talisman'?'goal':approachHero||undefined}>
      <p className={css.programEyebrow}><Target size={20} aria-hidden="true"/>{supportLabel?((supportContext==='consulting'?{en:'CONSULTING',ru:'КОНСАЛТИНГ',es:'CONSULTORÍA'}:{en:'SUPPORT',ru:'ПОДДЕРЖКА',es:'APOYO'})[lang]+' · '+supportLabel):landing.label}</p>
      <h1>{personalAbout?approachTitle:compactLanding?compact.title:supportTitle||coachCourseTitle('goal',lang)}</h1>{compactLanding && <p className={css.heroTagline}>{personalAbout?approachTagline:compact.tagline}</p>}<p className={css.programIntro}>{guided?.compact.intro||supportIntro||landing.intro}</p>
      {presentation==='alchemy' ? <><p className={css.alchemyOverviewPrices}>{ALCHEMY_OVERVIEW[lang].prices}</p><Link className={css.alchemyOverviewAction} href={'/'+lang+'/services/alchemy-of-soul#alchemy-options-title'} prefetch={false} data-alchemy-overview-format>{ALCHEMY_OVERVIEW[lang].choose}<ChevronRight size={20} aria-hidden="true"/></Link></> : <ProfileProgramRequest locale={lang} program="goal" detailsOnly={compactLanding} downloadPersonalGoal={Boolean(personalAbout||(compactLanding&&guided?.tradition==='egyptian'))} request={guided?.request||supportRequest} option={guided?guided.compact.tagline:supportLabel ? (supportTitle||coachCourseTitle('goal',lang))+' · '+supportLabel : undefined}/>}
    </header>}
    {showLanding && (personalAbout||presentation) && <AuthorApproachIntro approach={personalAbout?'goal':presentation} locale={lang}/>}
    {showLanding && supportFormat && !compactLanding && formatCards}
    {!selectedGoalId && goals.length > 1 && <div className={css.goalStrip} aria-label={t.goals}>
      <h2 className={css.stripTitle}><Target size={18} aria-hidden="true" />{t.goals} ({goals.length})</h2>
      {goals.map(goal => {
        const active = selected?.id === goal.id
        return <Link key={goal.id} href={active ? goalHref : goalV2DaybookHref(root, String(goal.id))} prefetch={false} className={active ? css.goalActive : css.goalChip}
          data-profile-goal-link={goal.id}>
          <Target size={23} aria-hidden="true" />
          <strong>{goal.title}</strong>{active && <CheckCircle2 size={19} aria-hidden="true" />}
        </Link>
      })}
    </div>}
    {view.loading && <p className={css.notice} role="status">…</p>}
    {view.error && <p className={css.notice} role="alert">{t.error} <Link href={root + '/daybook?tab=goals'}>{t.retry}</Link></p>}
    {!view.loading && !view.error && !selected && <span className={css.emptyHint} data-goal-empty-state hidden>{t.empty}</span>}
    {selected && !view.loading && !view.error && <>
        <div className={css.selectedGoal} data-goal-program-active>
          <div className={css.activeHero} data-profile-space-scenic><p className={css.programEyebrow}><Target size={20} aria-hidden="true"/>{landing.label}</p><h1>{selected.title}</h1>{typeof selected.desiredOutcome === 'string' && selected.desiredOutcome.trim() && <p className={css.programIntro}>{selected.desiredOutcome}</p>}</div>
          <Link className={css.goalSummary} href={goalHref} prefetch={false} data-profile-goal-summary><div className={css.goalText}><span>{landing.current}</span><h2>{t.courseProgress}</h2>
          </div>
          <div className={css.circle} style={{ '--hh-circle-value': (overall ?? 0) + '%' }}
            aria-label={t.courseProgress + ': ' + (overall === null ? t.unmeasured : overall + '%')} role="img" data-goal-course-progress={overall ?? 'unknown'}>
            <div><strong>{overall === null ? '—' : overall + '%'}</strong><small>{t.courseProgress}</small></div>
          </div></Link>
          {progress && <div className={css.lessonMeta}><CalendarDays size={16} aria-hidden="true" /><span>{next ? t.week + ' ' + next.week + ' ' + t.of + ' 8' : t.courseDone}</span><span>{progress.completedWeeks}/8 {t.completedWeeks}</span></div>}
          {lessonHref ? <Link href={lessonHref} prefetch={false} className={css.lessonButton} data-goal-current-lesson={next.week}>
            <PlayCircle size={23} aria-hidden="true" /><strong>{t.lesson} — {t.week} {next.week}</strong><ChevronRight size={20} aria-hidden="true" />
          </Link> : progress && !next ? <div className={css.lessonComplete} role="status"><CheckCircle2 size={20} aria-hidden="true" />{t.courseDone}</div> :
            <div className={css.lessonStatus} role="status">{courseView.error || progress ? <>{t.courseError} <button type="button" onClick={() => cabinetSnapshot ? cabinetSnapshot.onRetry?.() : setCourseRetry(value => value + 1)}>{t.courseRetry}</button></> : t.courseLoading}</div>}
        </div>
        <div className={css.activeUtilities}>
          <Link href={startHref} prefetch={false} data-goal-vector-entry><Plus size={20} aria-hidden="true"/>{t.add}</Link>
          <Link href={coachCourseDetailsHref(lang,'goal')} prefetch={false} data-goal-public-details><Info size={20} aria-hidden="true"/>{landing.details}</Link>
        </div>
      </>}
    {showLanding && showGoalCourse && <section className={css.benefits} id={supportFormat==='basic'?'support-service-details-basic':undefined} aria-label={landing.benefits}>
      <h2>{landing.benefits}</h2>
      <div className={css.benefitGrid}>{landing.items.map(([title,detail],index)=>{
        const BenefitIcon=benefitIcons[index]
        return <div key={title} className={css.benefit}>
          {compactLanding?<BenefitIcon className={css.benefitIcon} size={24} aria-hidden="true"/>:<span className={css.benefitPhoto} data-benefit-photo={index} aria-hidden="true"/>}
          <span><strong>{compactLanding?compact.benefits[index]:title}</strong><small>{detail}</small></span>
        </div>
      })}</div>
    </section>}
    {showLanding && showGoalCourse && !compactLanding && <div className={css.activeUtilities}><Link href={startHref} prefetch={false} data-goal-vector-entry><Plus size={20} aria-hidden="true"/>{t.add}</Link></div>}
    {guided && <section className={css.compactTools} data-goal-methodology data-egyptian-goal-methodology={guided.tradition==='egyptian'||undefined}>
      <h2>{compact.details}</h2><p>{guided.methodIntro}</p>
      <ol className={css.guidedMethodList}>{guided.methodology.map(([title,detail])=><li key={title}><strong>{title}</strong><p>{detail}</p></li>)}</ol>
    </section>}
    {fullTraditionLanding && <GoalLandingSections locale={lang} tradition={guided.tradition}/>}
    {showGoalCourse && !fullTraditionLanding && <div id="goal-program-stages" className={css.programStages}>
    <h2 className={css.stepsTitle}>{guided?.heading||t.plan}</h2>
    <p className={css.programSubtitle}>{guided?.subtitle||landing.subtitle}</p>
    <div className={css.steps}>
          {STEPS.map(({ id, icon: Icon, title, description }, index) => {
            const value = selected && !view.loading && !view.error ? scores[index] : null
            const status = selected && !view.loading && !view.error ? getStatus(records[index], value, t) : t.open
            const expanded = expandedStage === id
            const guidedLesson=guided?.lessons[index]
            const stageTitle=guidedLesson?.title||title[lang]
            const stageDescription=guidedLesson?.channel||guidedLesson?.description||description[lang]
            return <div key={id} className={css.stageGroup} data-goal-stage-group={id}>
              <button type="button" id={'goal-stage-button-' + id} className={css.step}
                aria-expanded={expanded} aria-controls={'goal-stage-options-' + id}
                onClick={() => setExpandedStage(current => current === id ? null : id)}
                aria-label={(index + 1) + '. ' + stageTitle + '. ' + stageDescription + '. ' + status}
                data-profile-mode-switch data-goal-step={index + 1} data-goal-step-status={selected && records[index]?.status || 'explore'} data-current-week={Boolean(selected && next?.week === index + 1)}>
              <span className={css.number}>{index + 1}</span>
              <Icon className={css.stepIcon} size={27} aria-hidden="true" />
              <span className={css.stepBody}><strong>{stageTitle}</strong><small>{stageDescription}</small>
                {selected && value !== null && <span className={css.progressTrack}><span style={{ width: value + '%' }}/></span>}</span>
              {selected && <span className={css.stepState}>{value !== null && <b>{value + '%'}</b>}<small>{status}</small></span>}
              <ChevronDown size={18} aria-hidden="true" className={css.stageChevron} />
              </button>
              <div id={'goal-stage-options-' + id} role="region" aria-labelledby={'goal-stage-button-' + id}
                className={css.stageOptions} hidden={!expanded} data-goal-stage-options={id}>
                {compactLanding ? (expanded && <GoalLandingSessionDetail locale={lang} sessionId={id} guided={Boolean(guided)} tradition={guided?.tradition}/>) : showLanding ? <a href={'#goal-stage-description-' + id}
                  className={css.stageStart} data-goal-stage-start={index + 1} data-goal-stage-description-link>
                  <PlayCircle size={21} aria-hidden="true"/><strong>{t.start}</strong><ChevronRight size={18} aria-hidden="true"/>
                </a> : <Link href={goalV2DaybookHref(root, goalId, index + 1)} prefetch={false}
                  className={css.stageStart} data-goal-stage-start={index + 1}>
                  <PlayCircle size={21} aria-hidden="true"/><strong>{t.start}</strong><ChevronRight size={18} aria-hidden="true"/>
                </Link>}
              </div>
            </div>
          })}
    </div>
    {selected && <p className={css.disclaimer}>{t.noStages} <Link href={profileDaybookHref(root,goalId)} prefetch={false}>{({en:'Open earlier workbook',ru:'Открыть прежний дневник',es:'Abrir diario anterior'})[lang]}</Link></p>}
    {selected && children && <div className={css.focusDetails}>{children}</div>}
    </div>}
    {!compactLanding && <>{showLanding && showGoalCourse && <GoalLandingSections locale={lang} showHeading={false} stageStartHref={number => goalV2DaybookHref(root, goalId, number)} startLabel={t.start}/> }</>}
    {guided && <section className={css.compactTools} data-goal-offer data-egyptian-goal-package={guided.tradition==='egyptian'||undefined}>
      {guided.package.length>0 && <><h2>{guided.packageTitle}</h2>
      <div className={css.guidedPackageGrid}>{guided.package.map(([count,label])=><div key={label}><strong>{count}</strong><span>{label}</span></div>)}</div></>}
      <p className={css.guidedNotice}>{guided.notice}</p>
      {['greek','egyptian'].includes(guided.tradition)&&<Link className={css.guidedSecondary} href={'/'+lang+'/services?resource=talismans'} prefetch={false} data-personal-goal-talisman-resource><Gem size={18} aria-hidden="true"/>{{en:'Personal talismans',ru:'Персональные талисманы',es:'Talismanes personales'}[lang]}</Link>}
    </section>}
    {showLanding && supportFormat && supportSlides && !compactLanding && <div id={supportFormat!=='basic'?'support-service-details-'+supportFormat:undefined} data-goal-format-slides={supportFormat}>{supportSlides}</div>}
  </section>
}
