'use client'
import {coachCourseTitle} from '@/lib/coaching/course-catalog.mjs'
import {useCallback,useEffect,useMemo,useRef,useState} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {INNER_VECTOR_ITEMS,OUTER_VECTOR_ITEMS,normalizeDevelopmentVectors,emptyDevelopmentVectors} from '@/lib/profile/development-vectors.mjs'
import {assessmentHistoryTitle} from '@/lib/assessments/personal-guidance'
import {buildExplorerEntries} from '@/lib/assessments/test-explorer'
import {TEST_KINDS,testKindCardLabel,testKindShortLabel} from '@/lib/assessments/test-kinds'
import {verifiedHistoryView} from '@/lib/assessments/verified-history'
import {DISCOVERY_THEMES,freeDiscoveryEntries,themeMatches,themeProgress,themeResults,discoveryTheme,discoveryView,discoverySourceQuery} from '@/lib/app/self-discovery-themes.mjs'
import {Activity,ArrowLeft,ArrowRight,BarChart3,BookOpen,CheckCircle2,ChevronRight,Coins,Compass,Heart,Layers,ListChecks,MessageCircle,Play,Sparkles,Users,Zap} from 'lucide-react'
import dynamic from 'next/dynamic'
import SelfDiscoveryPractice from './self-discovery-practice'
import SelfDiscoveryGoldenPractice from './self-discovery-golden-practice'
import SelfDiscoveryLesson from './self-discovery-lesson'
import {SELF_DISCOVERY_LESSONS,discoveryLesson} from '@/lib/app/self-discovery-lessons.mjs'
import {discoveryV4Session} from '@/lib/app/self-discovery-v4-catalog.mjs'
import {TestDynamics} from './test-dynamics'
import DevelopmentVectorWheel from './development-vector-wheel'
import SelfDiscoveryVectorHistory from './self-discovery-vector-history'
import {TestExplorerVisual} from './test-explorer-visual'
import {PortraitAnalyses} from './portrait-analyses'
import {PortraitRecommendations} from './portrait-recommendations'
import {buildPsychPortrait} from '@/lib/assessments/psych-portrait'
import {coverageForFocus} from '@/lib/assessments/test-explorer'
import styles from './self-discovery.module.css'

const ProgramStartLink=dynamic(()=>import('./clarity-program').then(module=>module.ProgramStartLink))
const SelfDiscoveryV4Practice=dynamic(()=>import('./self-discovery-v4-practice'))
const SelfDiscoveryV4Overview=dynamic(()=>import('./self-discovery-v4-overview'))
const PersonalityAssessmentV8Overview=dynamic(()=>import('./personality-assessment-v8-overview'))
const PersonalityAssessmentV13Hub=dynamic(()=>import('./personality-assessment-v13-hub'))

const COPY={
 en:{intro:'Your independent, lifelong self-discovery programme. Explore your measurements, revisit tests and observe change.',back:'My courses',balance:'My Life Balance',axes:'My 8 Development Axes',profile:'Psychological profile & analyses',tests:'All tests',history:'Saved test attempts',dynamics:'Test dynamics',edit:'Update my ratings',date:'Measured',missing:'Not yet measured',empty:'No saved test attempts yet.',login:'Sign in to your private account',loading:'Opening your private measurements…',error:'Could not load private data. Try again.',retry:'Refresh',more:'Show more attempts',privacy:'Your data stays in your private account. This programme does not require a coach.',snapshot:'Current saved ratings only. Earlier wheel measurements are not available here yet.',analysis:'Open existing profile, interpretations and recommendations',catalog:'Explore the full existing test catalogue',all:'Open saved test history',retakeError:'Could not start this test. Try again.',unknown:'Date unavailable'},
 ru:{intro:'Самостоятельная программа самопознания без ограничения срока. Изучайте свои показатели, повторяйте тесты и наблюдайте изменения.',back:'Мои курсы',balance:'Колесо жизненного баланса',axes:'Мои восемь осей развития',profile:'Психологический портрет и аналитика',tests:'Все тесты',history:'Сохранённые прохождения',dynamics:'Динамика тестов',edit:'Обновить мои оценки',date:'Дата измерения',missing:'Ещё не измерено',empty:'Пока нет сохранённых прохождений.',login:'Войти в личный кабинет',loading:'Открываем ваши личные измерения…',error:'Не удалось загрузить личные данные. Повторите попытку.',retry:'Обновить',more:'Показать ещё прохождения',privacy:'Данные остаются в вашем личном кабинете. Коуч для этой программы не нужен.',snapshot:'Здесь показаны текущие сохранённые оценки. Предыдущие измерения колёс пока недоступны.',analysis:'Открыть существующий портрет, интерпретации и рекомендации',catalog:'Открыть весь существующий каталог тестов',all:'Открыть историю тестов',retakeError:'Не удалось начать тест. Повторите попытку.',unknown:'Дата неизвестна'},
 es:{intro:'Tu programa autónomo de autoconocimiento sin fecha de finalización. Explora tus mediciones y observa los cambios.',back:'Mis cursos',balance:'Mi equilibrio de vida',axes:'Mis ocho ejes de desarrollo',profile:'Perfil psicológico y análisis',tests:'Todas las pruebas',history:'Intentos guardados',dynamics:'Evolución de las pruebas',edit:'Actualizar mis valoraciones',date:'Fecha de medición',missing:'Sin medir',empty:'Aún no hay intentos guardados.',login:'Iniciar sesión en mi cuenta privada',loading:'Abriendo tus mediciones privadas…',error:'No se pudieron cargar los datos privados. Reintenta.',retry:'Actualizar',more:'Mostrar más intentos',privacy:'Tus datos permanecen en tu cuenta privada. No necesitas un coach.',snapshot:'Solo se muestran las valoraciones actuales guardadas. Las mediciones anteriores de las ruedas todavía no están disponibles aquí.',analysis:'Abrir el perfil, las interpretaciones y recomendaciones existentes (EN)',catalog:'Explorar el catálogo existente (EN)',all:'Abrir el historial de pruebas (EN)',retakeError:'No se pudo iniciar la prueba. Reintenta.',unknown:'Fecha no disponible'},
}
const DASH={
  "en": {
    "course": "Free programme · Themes, tests and practice",
    "motto": "Discover yourself, step by step",
    "choose": "Choose a theme",
    "hint": "Love, money, energy and more",
    "theme": "Theme",
    "tasks": "What to do",
    "strip": "Your theme activities",
    "test": "Take tests",
    "practice": "Do a practice",
    "results": "View results",
    "testHint": "Free tests in this theme",
    "practiceHint": "One short optional exercise",
    "resultHint": "Analysis, recommendations, trends",
    "resources": "Theme resources",
    "guide": "Theme guide",
    "recommend": "Recommendations",
    "report": "Theme report",
    "next": "Go to",
    "overview": "My two wheels",
    "available": "Available",
    "complete": "Verified tests",
    "noTests": "No matching free tests in this theme.",
    "search": "Search tests",
    "start": "Open test",
    "retest": "Retake",
    "showMore": "Show more tests",
    "loaded": "Progress uses verified attempts currently loaded. Older records may be in the full history.",
    "noData": "No saved results in this theme yet.",
    "open": "Full test catalogue",
    "themeGuide": "Choose tests that interest you. Repeat measurements when useful; themes are not prerequisites or a clinical score.",
    "wheelHint": "Two independent personal self-rating wheels",
    "help": "Open iHelp",
    "freeOnly": "Only free, rights-cleared online tests are listed here.",
    "min": "min"
  },
  "ru": {
    "course": "Бесплатная программа · Темы, тесты и практика",
    "motto": "Познай себя шаг за шагом",
    "choose": "Выбрать тему",
    "hint": "Любовь, деньги, энергия и другое",
    "theme": "Тема",
    "tasks": "Что нужно сделать",
    "strip": "Задачи по теме",
    "test": "Пройти тесты",
    "practice": "Выполнить практику",
    "results": "Посмотреть результаты",
    "testHint": "Бесплатные тесты по теме",
    "practiceHint": "Короткая добровольная практика",
    "resultHint": "Анализ, рекомендации, динамика",
    "resources": "Материалы темы",
    "guide": "Гид по теме",
    "recommend": "Рекомендации",
    "report": "Отчёт по теме",
    "next": "Перейти к теме",
    "overview": "Мои два колеса",
    "available": "Доступно",
    "complete": "Подтверждённые тесты",
    "noTests": "В этой теме нет подходящих бесплатных тестов.",
    "search": "Поиск тестов",
    "start": "Открыть тест",
    "retest": "Повторить",
    "showMore": "Показать ещё тесты",
    "loaded": "Прогресс по загруженным подтверждённым прохождениям. Более ранние записи могут быть в полной истории.",
    "noData": "Пока нет сохранённых результатов по теме.",
    "open": "Весь каталог тестов",
    "themeGuide": "Выбирайте интересующие тесты. Повторяйте измерения при необходимости; темы не являются обязательными этапами или клинической оценкой.",
    "wheelHint": "Два независимых колеса личных самооценок",
    "help": "Открыть iHelp",
    "freeOnly": "Здесь только бесплатные онлайн-тесты с разрешённым использованием.",
    "min": "мин"
  },
  "es": {
    "course": "Programa gratuito · Temas, pruebas y práctica",
    "motto": "Conócete paso a paso",
    "choose": "Elegir un tema",
    "hint": "Amor, dinero, energía y más",
    "theme": "Tema",
    "tasks": "Qué hacer",
    "strip": "Actividades del tema",
    "test": "Hacer pruebas",
    "practice": "Hacer una práctica",
    "results": "Ver resultados",
    "testHint": "Pruebas gratuitas del tema",
    "practiceHint": "Un ejercicio breve y opcional",
    "resultHint": "Análisis, recomendaciones y evolución",
    "resources": "Recursos del tema",
    "guide": "Guía del tema",
    "recommend": "Recomendaciones",
    "report": "Informe del tema",
    "next": "Ir al tema",
    "overview": "Mis dos ruedas",
    "available": "Disponible",
    "complete": "Pruebas verificadas",
    "noTests": "No hay pruebas gratuitas para este tema.",
    "search": "Buscar pruebas",
    "start": "Abrir prueba",
    "retest": "Repetir",
    "showMore": "Mostrar más pruebas",
    "loaded": "El progreso usa los intentos verificados cargados. Puede haber otros en el historial completo.",
    "noData": "Todavía no hay resultados guardados de este tema.",
    "open": "Catálogo completo",
    "themeGuide": "Elige pruebas que te interesen. Repite mediciones cuando sea útil; los temas no son requisitos ni una puntuación clínica.",
    "wheelHint": "Dos ruedas independientes de autoevaluación",
    "help": "Abrir iHelp",
    "freeOnly": "Solo pruebas gratuitas autorizadas disponibles en línea.",
    "min": "min"
  }
}
const ICONS={integration:Compass,love:Heart,money:Coins,energy:Zap,relationships:Users,meaning:Compass,wellbeing:Activity,personality:Sparkles,other:Layers,all:ListChecks}
const dated=(value,locale,fallback)=>Number.isFinite(Date.parse(value))?new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'}).format(new Date(value)):fallback
const isAuthError=e=>e?.status===401||e?.status===403||e?.code==='ACCOUNT_CHANGED'
export default function SelfDiscovery({locale='en',initialTheme='wellbeing',initialView=null,initialSession=null,initialV4=false,initialVersion=8,initialV13Results=false,initialV13Tab=null,initialV13Lesson=null,initialV13Practice=false,initialV13Audio=false}){
 const t=COPY[locale]||COPY.en,accountLocale=locale==='es'?'en':locale,root='/'+accountLocale+'/app'
 const d=DASH[locale]||DASH.en
 const ui=({en:{all:'All types',kind:'Test type',saved:'Saved',notStarted:'Not started',unknown:'Open to check',attempts:'attempts'},ru:{all:'Все типы',kind:'Тип теста',saved:'Сохранено',notStarted:'Не начато',unknown:'Открыть',attempts:'прохождений'},es:{all:'Todos los tipos',kind:'Tipo de prueba',saved:'Guardado',notStarted:'Sin iniciar',unknown:'Abrir',attempts:'intentos'}})[locale]
 const [state,setState]=useState({phase:'loading'}),[shown,setShown]=useState(20)
 const [themeId,setThemeId]=useState(()=>discoveryTheme(initialTheme)),[expanded,setExpanded]=useState(false),[view,setView]=useState(()=>discoveryView(initialView)),[query,setQuery]=useState(''),[testLimit,setTestLimit]=useState(12)
 const [kind,setKind]=useState('all'),[practiceCounts,setPracticeCounts]=useState({})
 const theme=DISCOVERY_THEMES.find(x=>x.id===themeId)||DISCOVERY_THEMES[0]
 const lesson=discoveryLesson(theme.id)
 const lessonTheme=lesson?{...theme,prompt:lesson.prompt,choices:lesson.choices,practiceGuide:lesson.practiceGuide}:theme
 const entries=useMemo(()=>state.phase==='ready'?buildExplorerEntries({locale,audience:'account'}):[],[locale,state.phase])
 const free=useMemo(()=>freeDiscoveryEntries(entries),[entries])
 const verified=useMemo(()=>state.phase==='ready'?verifiedHistoryView(state.results).eligible:[],[state])
 const counts=themeProgress(free,verified,theme.id)
 const results=state.phase==='ready'?themeResults(state.results,entries,theme.id):[]
 const completed=new Set(verified.map(row=>row.definitionKey))
 const tests=free.filter(e=>themeMatches(e,theme.id)&&(kind==='all'||e.testKind===kind)&&(!query.trim()||String(e.title+' '+e.key+' '+e.description).toLocaleLowerCase(locale).includes(query.trim().toLocaleLowerCase(locale))))
 const next=DISCOVERY_THEMES[(DISCOVERY_THEMES.indexOf(theme)+1)%DISCOVERY_THEMES.length]
 const epoch=useRef(0),controller=useRef(null)
 const clear=useCallback((phase='loading')=>{
  epoch.current++;controller.current?.abort()
  setState({phase});setShown(20);setQuery('');setPracticeCounts({})
 },[])
 const load=useCallback(async()=>{
  clear();const token=epoch.current,abort=new AbortController();controller.current=abort
  try{
   const boot=await appFetch('bootstrap',undefined,'GET',{signal:abort.signal})
   const id=boot.account?.id
   if(!id||boot.account.onboardingState!=='active'){if(token===epoch.current)clear('guest');return}
   const saved=await appFetch('development-goals?history=1',undefined,'GET',{accountId:id,signal:abort.signal})
   if(token!==epoch.current)return
   if(!saved?.goals||!Number.isInteger(saved.revision))throw Error('INVALID_RESPONSE')
   const vectors=saved.goals.vectors?normalizeDevelopmentVectors(saved.goals.vectors):emptyDevelopmentVectors()
   if(!vectors)throw Error('INVALID_VECTORS')
   // Never project records explicitly attributed to another account.
   if(boot.results.some(row=>row?.accountId&&row.accountId!==id))throw Error('ACCOUNT_MISMATCH')
   const results=boot.results.filter(row=>row&&typeof row.id==='string'&&row.id)
    .slice().sort((a,b)=>(Date.parse(b.measurementAt)||0)-(Date.parse(a.measurementAt)||0)||String(b.id).localeCompare(String(a.id)))
   if(!Array.isArray(saved.vectorHistory))throw Error('INVALID_HISTORY')
   setState({phase:'ready',id,vectors,vectorHistory:saved.vectorHistory,results,runs:boot.runs||[],localizedAssessmentIds:boot.localizedAssessmentIds||[]})
  }catch(e){if(token===epoch.current&&!abort.signal.aborted)clear(isAuthError(e)?'guest':'error')}
 },[clear])
 useEffect(()=>{
  if(document.visibilityState!=='hidden')void load()
  let channel
  try{channel=new BroadcastChannel('hh-app-session');channel.onmessage=e=>{if(e.data==='signed-out')clear('guest')}}catch{}
  const hide=()=>clear()
  const show=()=>{if(document.visibilityState==='visible')void load()}
  const visibility=()=>document.visibilityState==='hidden'?hide():show()
  document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',hide);window.addEventListener('pageshow',show)
  return()=>{epoch.current++;controller.current?.abort();channel?.close();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',hide);window.removeEventListener('pageshow',show)}
 },[clear,load])
 const sessionLost=useCallback(()=>clear('guest'),[clear])
 const recordPractice=useCallback((id,count)=>setPracticeCounts(old=>({...old,[id]:count})),[])
 function choose(id){setThemeId(id);setQuery('');setKind('all');setTestLimit(12);setShown(20);if(id==='all'&&view==='practice')setView(null)}
 function chooseLesson(id){choose(id);setView(null);setExpanded(false)}
 const openLessonTask=name=>{setView(name);setShown(20)}
 useEffect(()=>{if(view==='practice'||view==='tests')document.getElementById('discovery-'+view)?.scrollIntoView({block:'start'})},[view,themeId])
 function openView(name){setView(old=>old===name?null:name);setShown(20)}
 const sourceQuery=discoverySourceQuery(theme.id,locale)
 function testPath(key){return root+'/tests?explore=1&'+sourceQuery+'&test='+encodeURIComponent(key)}
 function retakeKey(id){return free.find(e=>e.definition?.id===id)?.key}
 const task=(name,Icon,label,hint,status)=> <button type="button" className={styles.task+(name==='tests'?' '+styles.nextAction:'')} aria-expanded={view===name} onClick={()=>openView(name)}><span className={styles.taskIcon}><Icon size={26} aria-hidden="true"/></span><span className={styles.taskText}><strong>{label}</strong><small>{hint}</small></span>{status&&<span className={styles.status}>{status}</span>}<ChevronRight size={21} aria-hidden="true"/></button>
 if(initialV4&&initialVersion===13)return <PersonalityAssessmentV13Hub key={'sd13:'+(state.id||state.phase)+':'+initialV13Results+':'+initialV13Lesson+':'+initialV13Tab} initialResults={initialV13Results} initialTab={initialV13Tab} locale={locale} state={state} onRetry={load} onSessionLost={sessionLost} initialLesson={initialV13Lesson} initialPractice={initialV13Practice} initialAudio={initialV13Audio} signIn={<ProgramStartLink className={styles.action} locale={locale} program="self-discovery-v13">{t.login}</ProgramStartLink>}/>
 if(initialV4&&state.phase==='ready'&&discoveryV4Session(initialSession))return <SelfDiscoveryV4Practice key={state.id+':'+initialSession} accountId={state.id} locale={locale} sessionId={initialSession} results={state.results} runs={state.runs} onSessionLost={sessionLost}/>
 if(initialV4&&initialVersion===8)return <PersonalityAssessmentV8Overview key={'sd8:'+(state.id||state.phase)} locale={locale} accountId={state.phase==='ready'?state.id:null} phase={state.phase} selectedSession={initialSession} results={state.phase==='ready'?state.results:[]} onSessionLost={sessionLost} signIn={<ProgramStartLink className={styles.action} locale={locale} program="self-discovery">{t.login}</ProgramStartLink>}/>
 if(initialV4)return <SelfDiscoveryV4Overview key={state.id||state.phase} locale={locale} accountId={state.phase==='ready'?state.id:null} phase={state.phase} selectedSession={initialSession} onSessionLost={sessionLost} signIn={<ProgramStartLink className={styles.action} locale={locale} program="self-discovery">{t.login}</ProgramStartLink>}/>
 if(state.phase==='ready'&&lesson&&view==='practice')return <SelfDiscoveryGoldenPractice key={state.id+':'+lesson.id} accountId={state.id} locale={locale} lesson={lesson} free={free} verified={verified} runs={state.runs} root={root} onExit={()=>setView(null)} onSessionLost={sessionLost} onCount={recordPractice}/>
 return <main className={styles.page} data-cabinet-theme="daybook" data-self-discovery>
  <div className={styles.mast}><Link href={'/'+locale+'/my-page#my-courses'} prefetch={false}><ArrowLeft size={23} aria-hidden="true"/>{t.back}</Link><button className={styles.help} type="button" aria-label={d.help} aria-haspopup="dialog" onClick={()=>window.dispatchEvent(new Event('hh:open-ihelp'))}><MessageCircle size={19} aria-hidden="true"/>iHelp</button></div>
  <header className={styles.hero}><h1>{coachCourseTitle('self-discovery',locale)}</h1><p>{d.course}</p><span className={styles.motto}><Sparkles size={16} aria-hidden="true"/>{d.motto}</span></header>
  {state.phase==='ready'&&<SelfDiscoveryLesson key={state.id} locale={locale} lesson={lesson} free={free} verified={verified} onChoose={chooseLesson} onPractice={()=>openLessonTask('practice')} onTests={()=>openLessonTask('tests')} testPath={testPath} root={root} sourceQuery={sourceQuery}/>}
  <button type="button" className={styles.choose} aria-expanded={expanded} onClick={()=>setExpanded(x=>!x)}><span className={styles.choosePhoto} aria-hidden="true"/><span className={styles.chooseText}><strong>{d.choose}</strong><small>{d.hint}</small></span><ChevronRight size={26} aria-hidden="true"/></button>
  <nav className={styles.nav} aria-label={d.choose}>{DISCOVERY_THEMES.slice(0,5).map(item=>{const Icon=ICONS[item.id];const n=themeProgress(free,verified,item.id);return <button type="button" key={item.id} aria-pressed={theme.id===item.id} onClick={()=>choose(item.id)}><Icon size={21} aria-hidden="true"/>{item.label[locale]}{state.phase==='ready'&&<small>{n.done}/{n.total}</small>}</button>})}</nav>
  {expanded&&<div className={styles.allThemes}>{DISCOVERY_THEMES.map(item=><button type="button" key={item.id} aria-pressed={theme.id===item.id} onClick={()=>{choose(item.id);setExpanded(false)}}>{item.title[locale]}</button>)}</div>}

  {state.phase!=='ready'?<section className={styles.panel} aria-live="polite">
   <p>{state.phase==='guest'?t.login:state.phase==='error'?t.error:t.loading}</p>
   {state.phase==='guest'?<ProgramStartLink className={styles.action} locale={locale} program="self-discovery">{t.login}</ProgramStartLink>:state.phase==='error'?<button className={styles.action} onClick={()=>void load()}>{t.retry}</button>:null}
  </section>:<>
   <section className={styles.panel+' '+styles.overviewCard} data-course-standard="golden-v4"><section className={styles.banner}><small>{d.theme} · {theme.label[locale]}</small><h2>{theme.title[locale]}</h2>{state.phase==='ready'&&<div className={styles.progressRow}><progress aria-label={d.complete} max={Math.max(1,counts.total)} value={counts.done}/><strong>{counts.done}/{counts.total}</strong></div>}</section>
    <div className={styles.tasks}>{task('tests',ListChecks,d.test,d.testHint,counts.done+'/'+counts.total)}
    {theme.id!=='all'&&task('practice',Play,d.practice,d.practiceHint,practiceCounts[theme.id]===undefined?ui.unknown:practiceCounts[theme.id]>0?'✓ '+ui.saved:ui.notStarted)}
    {task('results',BarChart3,d.results,d.resultHint,results.length?String(results.length)+' '+ui.attempts:null)}</div>
    <details className={styles.resourceDisclosure}><summary><BookOpen size={20} aria-hidden="true"/>{d.resources}<ChevronRight size={18} aria-hidden="true"/></summary><div className={styles.resources}>
     <button type="button" onClick={()=>openView('guide')}><BookOpen size={23} aria-hidden="true"/><span>{d.guide}</span></button>
     <Link href={root+'/portfolio'} prefetch={false}><Sparkles size={23} aria-hidden="true"/><span>{d.recommend}</span></Link>
     <button type="button" onClick={()=>setView('results')}><BarChart3 size={23} aria-hidden="true"/><span>{d.report}</span></button>
    </div></details>
   </section>
   {view==='tests'&&<section id="discovery-tests" className={styles.panel} data-self-discovery-tests><h2>{d.test}</h2><p className={styles.note}>{d.freeOnly}</p><input aria-label={d.search} className={styles.search} type="search" placeholder={d.search} value={query} onChange={e=>{setQuery(e.target.value);setTestLimit(12)}}/>
    <div className={styles.kinds} role="group" aria-label={ui.kind}>{[{key:'all'},...TEST_KINDS].map(item=><button type="button" key={item.key} aria-pressed={kind===item.key} onClick={()=>{setKind(item.key);setTestLimit(12)}}>{item.key==='all'?ui.all:testKindShortLabel({testKind:item.key},locale)}</button>)}</div>
    {!tests.length?<p>{d.noTests}</p>:<ul className={styles.catalog}>{tests.slice(0,testLimit).map(e=><li key={e.key}><div><strong>{e.title}</strong><small>{testKindCardLabel(e,locale)} · {e.definition?.instrumentLocale?.toUpperCase()}{e.durationMinutes?' · '+e.durationMinutes+' '+d.min:''}{completed.has(e.key)?' · ✓':''}</small></div><Link href={testPath(e.key)} prefetch={false}>{completed.has(e.key)?d.retest:d.start}<ChevronRight size={16} aria-hidden="true"/></Link></li>)}</ul>}
    {tests.length>testLimit&&<button className={styles.refresh} onClick={()=>setTestLimit(n=>n+12)}>{d.showMore} ({tests.length-testLimit})</button>}<Link className={styles.action} href={root+'/tests?explore=1&filters=topics&'+sourceQuery} prefetch={false}>{d.open}</Link></section>}
   {view==='practice'&&theme.id!=='all'&&<section id="discovery-practice" className={styles.panel} data-self-discovery-practices><h2>{d.practice}</h2><SelfDiscoveryPractice key={state.id+':'+theme.id} accountId={state.id} locale={locale} theme={lessonTheme} onSessionLost={sessionLost} onCount={recordPractice}/></section>}
   {view==='guide'&&<section className={styles.panel}><h2>{d.guide}</h2><p>{d.themeGuide}</p>{theme.prompt&&<p>{theme.prompt[locale]}</p>}<Link className={styles.action} href={root+'/portfolio'} prefetch={false}>{t.analysis}</Link></section>}
   {view==='results'&&<><section id="test-dynamics" className={styles.panel}><TestDynamics key={theme.id} results={results} locale={accountLocale} resultSourceQuery={sourceQuery} canRetake={id=>Boolean(retakeKey(id))} onRetake={id=>{const key=retakeKey(id);if(key)window.location.assign(testPath(key))}}/></section>
    <section id="test-history" className={styles.panel}><h2>{t.history}</h2>{results.length===0?<p>{d.noData}</p>:<ul className={styles.history}>{results.slice(0,shown).map(row=><li key={row.id}><Link href={root+'/results/'+encodeURIComponent(row.id)+'?'+sourceQuery} prefetch={false}><strong>{assessmentHistoryTitle(row,accountLocale)||row.definitionKey||t.tests}</strong><small>{t.date}: {dated(row.measurementAt,locale,t.unknown)}</small></Link></li>)}</ul>}
    {shown<results.length&&<button onClick={()=>setShown(n=>n+20)}>{t.more}</button>}<Link href={root+'/history'} prefetch={false}>{t.all}</Link></section></>}
   {!lesson&&<button type="button" className={styles.primary} onClick={()=>{choose(next.id);setView(null)}}><Sparkles size={26} aria-hidden="true"/>{d.next} «{next.label[locale]}»<ArrowRight size={23} aria-hidden="true"/></button>}
   <section id="my-discovery-reports" className={styles.panel}><details open={theme.id==='integration'?true:undefined}><summary>{d.overview}</summary><p>{d.wheelHint}</p>
    {['outer','inner'].map(track=>{const items=track==='outer'?OUTER_VECTOR_ITEMS:INNER_VECTOR_ITEMS,model=state.vectors[track];return <details key={track} open={theme.id==='integration'?true:undefined} id={track==='outer'?'life-balance':'meaning-axes'}><summary>{track==='outer'?t.balance:t.axes} ({Object.keys(model.ratings).length}/{items.length})</summary>
     <DevelopmentVectorWheel items={items} ratings={model.ratings} focusId={model.focusId} locale={locale} track={track}/>
     <ul className={styles.dates}>{items.map(item=><li key={item.id}><span>{item.name[locale]||item.name.en}</span><small>{model.ratings[item.id]?dated(model.ratings[item.id].recordedAt,locale,t.unknown):t.missing}</small></li>)}</ul><Link className={styles.action} href={'/'+locale+'/development-vectors?mode=self-discovery&track='+track} prefetch={false}>{t.edit}</Link><SelfDiscoveryVectorHistory key={state.id+':'+track} snapshots={state.vectorHistory} items={items} track={track} locale={locale}/></details>})}
    <details data-self-discovery-portrait><summary>{t.profile}</summary><TestExplorerVisual locale={accountLocale} coverage={coverageForFocus([])} portrait={buildPsychPortrait(state.results)} compact/><PortraitAnalyses results={state.results} locale={accountLocale}/><PortraitRecommendations results={state.results} locale={accountLocale}/></details>
   <Link className={styles.action} href={root+'/portfolio'} prefetch={false}>{t.profile}</Link><Link className={styles.action} href={root+'/history'} prefetch={false}>{t.all}</Link>
   </details></section>
   <p className={styles.note+' '+styles.foot}>{d.loaded} {t.privacy}</p><button className={styles.refresh} onClick={()=>void load()}>{t.retry}</button>
  </>}
 </main>
}
