'use client'

import {useState} from 'react'
import Link from 'next/link'
import {ArrowLeft,ArrowRight,CalendarDays,ChevronDown} from 'lucide-react'
import {coachCourseLaunchHref} from '@/lib/coach-course-launch.mjs'
import {COACH_COMPARISON_LOCALES,getVisibleCoachPrograms} from '@/lib/coach-program-comparison.mjs'
import {publicCoachVariantSummary} from '@/lib/coaching/public-coach-offers.mjs'
import {coachCourseSessionSummary} from '@/lib/coaching/course-session-display.mjs'
import {CourseCartButton} from './commerce/course-cart-button'
import {coachCourseOffer} from '@/lib/commerce/course-cart.mjs'
import CoachPromotionalPrice from './coach-promotional-price'
import styles from './my-coach-program-comparison.module.css'
import {deepAntiStressCopy} from '@/lib/coaching/deep-anti-stress-product.mjs'

// Educational, guest-only preview. No intimate responses leave React state.
const SEX_COACHING_COPY={
 ru:{title:'Sex Coaching · Чувственность и близость · 18+',intro:'Исследуйте свои желания, границы и близость без давления. Это образование и саморефлексия, не секс-терапия и не диагностика.',start:'Начать 8 вопросов о близости бесплатно · 20 мин',available:'Самостоятельная практика, без AI-звонка.',consent:'Мне 18+, хочу открыть практики',close:'Закрыть и очистить ответы',wheel:'Колесо сексуального благополучия',rating:'0 — не устраивает, 10 — полностью устраивает. Можно пропустить. Оценки остаются только на этой странице; это не клинический тест.',before:'До',after:'После',skip:'Пропустить',days:'Sensual Awakening · 14 дней · самостоятельные практики',pro:'Pro Sex Coaching · план 8 будущих AI-сессий',couples:'Couples & Intimacy · план 4 будущих сессий',planned:'AI-сессии, медитации с голосом и сохранение прогресса ещё не подключены.',safety:'При боли, насилии, принуждении или выраженном дистрессе обратитесь к квалифицированному специалисту. Любую практику можно остановить.',axes:['Понимание желания','Контакт с телом','Уверенность','Удовлетворённость','Выражение желаний','Границы и безопасность','Эмоциональная близость','Коммуникация'],lessons:[['Моя сексуальность сегодня','Отметьте, что для вас важно; выберите одну тему.'],['Контакт с телом','Заметьте опору стоп и комфорт, не меняя ощущения.'],['Пять чувств','Назовите по одному приятному нейтральному впечатлению от каждого чувства.'],['Удовольствие','Запишите три приятных повседневных момента.'],['Привлекательность','Назовите три качества, которые цените в себе.'],['Язык желания','Сформулируйте одно желание без требования его исполнения.'],['Контекст желания','Отметьте, что помогает и что мешает интересу.'],['Внутренние запреты','Различите свою ценность и чужое ожидание.'],['Внутренний Любовник','Выберите символическое качество — нежность, свободу или игривость.'],['Игривость','Придумайте уважительное приглашение к разговору без ожидания согласия.'],['Мои да и нет','Назовите границу и фразу, которой её обозначите.'],['Эмоциональная близость','Подготовьте вопрос, который помогает услышать другого.'],['Желаемая жизнь','Опишите желаемое качество близости без деталей интимных действий.'],['Новая глава','Повторите самооценку и выберите небольшой обратимый шаг.']],proTopics:['Моя сексуальная личность','Тело и чувственность','Природа желания','Архетипы как метафоры','Стыд и свобода выбора','Удовольствие без давления','Интимная коммуникация и согласие','Видение и план на 30 дней'],coupleTopics:['Наши потребности','Различия в желаниях','Интимный диалог и границы','Совместный план без давления']},
 en:{title:'Sex Coaching · Sensuality & intimacy · 18+',intro:'Explore desire, boundaries and intimacy without pressure. Education and reflection, not sex therapy or diagnosis.',start:'Start 8 free intimacy reflections · 20 min',available:'Self-guided reflection, not an AI call.',consent:'I am 18+ and choose to open the practices',close:'Close and clear answers',wheel:'Sexual wellness wheel',rating:'0 = not satisfied, 10 = fully satisfied. Skip any item. Scores stay only on this page; this is not a clinical test.',before:'Before',after:'After',skip:'Skip',days:'Sensual Awakening · 14 days · self-guided practices',pro:'Pro Sex Coaching · plan for 8 future AI sessions',couples:'Couples & Intimacy · plan for 4 future sessions',planned:'AI sessions, voiced meditations and saved progress are not connected yet.',safety:'For pain, violence, coercion or significant distress, seek qualified professional support. Stop any practice at any time.',axes:['Understanding desire','Body awareness','Confidence','Satisfaction','Expressing desires','Boundaries and safety','Emotional closeness','Communication'],lessons:[['My sexuality today','Notice what matters to you and choose one topic.'],['Body awareness','Notice your feet on the ground and comfort without changing sensations.'],['Five senses','Name one pleasant neutral experience for each sense.'],['Pleasure','Write down three pleasant everyday moments.'],['Attractiveness','Name three qualities you appreciate in yourself.'],['Language of desire','Express one desire without demanding that it be fulfilled.'],['Context of desire','Notice what supports and what inhibits interest.'],['Inner restrictions','Distinguish your own values from others’ expectations.'],['Inner Lover','Choose a symbolic quality: tenderness, freedom or playfulness.'],['Playfulness','Imagine a respectful invitation to talk without expecting agreement.'],['My yes and no','Name a boundary and a phrase to express it.'],['Emotional closeness','Prepare a question that helps you listen to someone.'],['Desired life','Describe the desired quality of intimacy without details of sexual acts.'],['A new chapter','Repeat the self-rating and choose one small reversible step.']],proTopics:['My sexual identity','Body and sensuality','Nature of desire','Archetypes as metaphors','Shame and freedom of choice','Pleasure without pressure','Intimate communication and consent','Vision and 30-day plan'],coupleTopics:['Our needs','Differences in desire','Intimate dialogue and boundaries','Shared pressure-free plan']},
 es:{title:'Sex Coaching · Sensualidad e intimidad · 18+',intro:'Explora el deseo, los límites y la intimidad sin presión. Educación y reflexión, no terapia sexual ni diagnóstico.',start:'Iniciar 8 reflexiones gratis sobre intimidad · 20 min',available:'Reflexión autoguiada, no llamada con IA.',consent:'Tengo 18 años o más y elijo abrir las prácticas',close:'Cerrar y borrar respuestas',wheel:'Rueda de bienestar sexual',rating:'0 = nada satisfecho/a, 10 = totalmente satisfecho/a. Puedes omitir cualquier punto. Las puntuaciones solo quedan en esta página; no es una prueba clínica.',before:'Antes',after:'Después',skip:'Omitir',days:'Sensual Awakening · 14 días · prácticas autoguiadas',pro:'Pro Sex Coaching · plan de 8 futuras sesiones con IA',couples:'Couples & Intimacy · plan de 4 futuras sesiones',planned:'Las sesiones con IA, meditaciones con voz y el progreso guardado aún no están conectados.',safety:'Ante dolor, violencia, coerción o angustia importante, busca apoyo profesional cualificado. Puedes detener cualquier práctica.',axes:['Comprender el deseo','Conciencia corporal','Confianza','Satisfacción','Expresar deseos','Límites y seguridad','Cercanía emocional','Comunicación'],lessons:[['Mi sexualidad hoy','Observa qué te importa y elige un tema.'],['Conciencia corporal','Nota el apoyo de tus pies y tu comodidad sin cambiar sensaciones.'],['Cinco sentidos','Nombra una experiencia neutral agradable por cada sentido.'],['Placer','Anota tres momentos cotidianos agradables.'],['Atractivo personal','Nombra tres cualidades que aprecias en ti.'],['Lenguaje del deseo','Expresa un deseo sin exigir que se cumpla.'],['Contexto del deseo','Observa qué favorece o inhibe el interés.'],['Restricciones internas','Distingue tus valores de las expectativas ajenas.'],['Amante interior','Elige una cualidad simbólica: ternura, libertad o juego.'],['Actitud lúdica','Imagina una invitación respetuosa a hablar sin esperar acuerdo.'],['Mis sí y no','Nombra un límite y una frase para expresarlo.'],['Cercanía emocional','Prepara una pregunta que te ayude a escuchar a alguien.'],['Vida deseada','Describe la calidad de intimidad que deseas sin detalles de actos sexuales.'],['Un nuevo capítulo','Repite la autoevaluación y elige un paso pequeño y reversible.']],proTopics:['Mi identidad sexual','Cuerpo y sensualidad','Naturaleza del deseo','Arquetipos como metáforas','Vergüenza y libertad de elegir','Placer sin presión','Comunicación íntima y consentimiento','Visión y plan de 30 días'],coupleTopics:['Nuestras necesidades','Diferencias en el deseo','Diálogo íntimo y límites','Plan compartido sin presión']}
}
function SexCoachingCard({lang}){
 const t=SEX_COACHING_COPY[lang]||SEX_COACHING_COPY.en
 const [open,setOpen]=useState(false)
 const [scores,setScores]=useState({})
 const reset=()=>{setScores({});setOpen(false)}
 return <section className={styles.card} data-sex-coaching-program aria-labelledby="sex-coaching-title">
  <div className={styles.expanded}>
   <h2 id="sex-coaching-title" className={styles.name}>{t.title}</h2>
   <p>{t.intro}</p><p>{t.safety}</p>
   <Link className={styles.programPreviewLink} prefetch={false} href={'/'+lang+'/coaching/sessions?start=tantric_intimacy_reflective_v1'}>{t.start}</Link>
   <p>{t.available}</p>
   {!open?<button type="button" className={styles.programPreviewLink} onClick={()=>setOpen(true)}>{t.consent}</button>:<>
    <h3>{t.wheel}</h3><p>{t.rating}</p>
    <ul className={styles.sessions}>{t.axes.map((axis,i)=><li key={axis}><div className={styles.sessionText}>
     <strong>{axis}</strong>
     {['before','after'].map(phase=><label key={phase}>{t[phase]}{' '}<select value={scores[phase+i]??''} onChange={e=>{const value=e.target.value;setScores(old=>({...old,[phase+i]:value}))}} aria-label={axis+' · '+t[phase]}><option value="">{t.skip}</option>{Array.from({length:11},(_,n)=><option key={n} value={String(n)}>{n}</option>)}</select></label>)}
    </div></li>)}</ul>
    <details><summary>{t.days}</summary><ol>{t.lessons.map(([name,practice])=><li key={name}><strong>{name}</strong><p>{practice}</p></li>)}</ol></details>
    <details><summary>{t.pro}</summary><ol>{t.proTopics.map(name=><li key={name}>{name}</li>)}</ol></details>
    <details><summary>{t.couples}</summary><ol>{t.coupleTopics.map(name=><li key={name}>{name}</li>)}</ol></details>
    <p>{t.planned}</p><button type="button" className={styles.programPreviewLink} onClick={reset}>{t.close}</button>
   </>}
  </div>
 </section>
}

function ComparisonCard({program:p,lang,coach}){
 const paidOffer=coachCourseOffer(p.id,lang)
 const deep=deepAntiStressCopy(lang),isDeep=p.id==='anti-stress'
 return <article className={styles.card} data-coach-comparison-program={p.id} data-program-type={p.id==='antistress'||p.id==='anti-stress'?'therapy':'coaching'}>
  <span className={styles.art} data-art={p.artId||p.id} aria-hidden="true"/>
  <div className={styles.intro}>
   <Link href={coachCourseLaunchHref(lang,p.id,coach)} prefetch={false} className={styles.select} data-coach-comparison-launch={p.id}>
    <span className={styles.name}>{isDeep?deep.title:p.title}</span>
    <span className={styles.description}>{isDeep?deep.tagline:p.description}</span>
    <ArrowRight className={styles.chevron} size={19} aria-hidden="true"/>
   </Link>
   <div className={styles.meta}>
    {(p.count||p.summary)&&<span className={styles.count}><CalendarDays size={15} aria-hidden="true"/>{coachCourseSessionSummary(lang,p)}</span>}
    {p.promotion?<CoachPromotionalPrice id={p.id} locale={lang} className={styles.price}/>:p.price&&<span className={styles.price}>{p.price}</span>}
    {p.variants?.map(v=><small key={v.id}>{publicCoachVariantSummary(lang,v)}</small>)}
    {p.planned&&<small role="status">{p.planned}</small>}
    {paidOffer&&!p.previewOnly&&<CourseCartButton sku={paidOffer.id} locale={lang} className={styles.start}/>}
   </div>
  </div>
 </article>
}

export default function CoachProgramComparison({locale='en',coach=null}){
 const {lang,copy,programs}=getVisibleCoachPrograms(locale)
 return <main className={styles.page} data-my-coach-program-comparison lang={lang}>
  <div className={styles.frame}>
   <header className={styles.header}>
    <Link href={'/'+lang} className={styles.brand} aria-label="Holistic House" prefetch={false}>
     <span className={styles.brandMark} aria-hidden="true"/>Holistic House<sup>®</sup>
    </Link>
    <div className={styles.headerActions}>
     <details className={styles.languages}>
      <summary aria-label={copy.language}>{lang.toUpperCase()}<ChevronDown size={14} aria-hidden="true"/></summary>
      <div>{COACH_COMPARISON_LOCALES.map(l=><Link key={l} href={'/'+l+'/my-coach/programs'+(coach?'?coach='+coach:'')} prefetch={false} hrefLang={l} aria-current={l===lang?'page':undefined}>{l.toUpperCase()}</Link>)}</div>
     </details>
     <button type="button" className={styles.help} onClick={()=>{
      const nativeHelp=document.querySelector('[data-hh-ihelp-trigger]')
      if(nativeHelp instanceof HTMLElement)nativeHelp.click()
      else window.location.assign('/'+lang+'/contact')
     }}><span aria-hidden="true">ⓘ</span> iHelp</button>
    </div>
   </header>
   <div className={styles.heading}>
    <Link href={'/'+lang+'/my-coach'} prefetch={false} className={styles.back} aria-label={copy.back}><ArrowLeft size={21} aria-hidden="true"/></Link>
    <div><h1>{copy.title}</h1><p>{copy.subtitle}</p></div>
   </div>
   <section className={styles.cards} aria-label={copy.title}>
    {programs.map(p=><ComparisonCard key={p.id} program={p} lang={lang} coach={coach}/>)}
    <SexCoachingCard key={lang} lang={lang}/>
   </section>
  </div>
 </main>
}
