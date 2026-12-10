'use client'

import {useState} from 'react'
import Link from 'next/link'
import {SEX_COACHING_AXES,SEX_COACHING_TRACKS,SEX_COACHING_RESOURCE_OUTLINES,sexCoachingPairedRatings} from '@/lib/coaching/sex-coaching-curriculum.mjs'
import styles from './my-coach-program-comparison.module.css'

const COPY={
  "en": {
    "title": "Sex Coaching · Sensuality & intimacy · 18+",
    "intro": "Explore desire, boundaries and intimacy without pressure. Education and reflection, not sex therapy or diagnosis.",
    "start": "Start 8 free intimacy reflections · 20 min",
    "available": "Existing self-guided reflection, not an AI call.",
    "consent": "I am 18+ and choose to open the practices",
    "close": "Close and clear ratings",
    "wheel": "Sexual wellness wheel",
    "rating": "0 = not satisfied, 10 = fully satisfied. Every item is optional; scores stay only on this page. This is not a clinical test. You do not need to improve a score.",
    "before": "Before",
    "after": "After",
    "skip": "Skip",
    "comparison": "Paired change",
    "questions": "Reflection questions — any may be skipped",
    "practice": "Optional practice",
    "outcome": "Intended learning outcome",
    "preview": "Authored plans for future AI or joint sessions; not an active call or enrollment.",
    "resources": "8 resource meditation outlines · no recordings yet",
    "safety": "For pain, violence, coercion or significant distress, seek qualified professional support. Stop any exercise at any time.",
    "daily": "Daily self-guided education · about 10 min per lesson. Progress is not saved.",
    "planned": "Voice, text AI, saved progress and reviewed reports are not connected to this program yet.",
    "min": "min",
    "individual": "Read individually; no partner participation or sharing is required."
  },
  "ru": {
    "title": "Sex Coaching · Чувственность и близость · 18+",
    "intro": "Исследуйте свои желания, границы и близость без давления. Образование и саморефлексия, не секс-терапия и не диагностика.",
    "start": "Начать 8 вопросов о близости бесплатно · 20 мин",
    "available": "Существующая самостоятельная практика, без AI-звонка.",
    "consent": "Мне 18+, хочу открыть практики",
    "close": "Закрыть и очистить оценки",
    "wheel": "Колесо сексуального благополучия",
    "rating": "0 — не устраивает, 10 — полностью устраивает. Любой пункт можно пропустить; оценки остаются только на этой странице. Это не клинический тест. Повышать баллы не обязательно.",
    "before": "До",
    "after": "После",
    "skip": "Пропустить",
    "comparison": "Сопоставимое изменение",
    "questions": "Вопросы для размышления — любой можно пропустить",
    "practice": "Добровольная практика",
    "outcome": "Ожидаемый учебный результат",
    "preview": "Авторские планы будущих AI-сессий или занятий для пар; не действующий звонок и не запись на курс.",
    "resources": "8 планов ресурсных медитаций · без записей",
    "safety": "При боли, насилии, принуждении или выраженном дистрессе обратитесь к квалифицированному специалисту. Любое упражнение можно остановить.",
    "daily": "Ежедневные самостоятельные практики · около 10 мин. Прогресс не сохраняется.",
    "planned": "Голосовой и текстовый AI, сохранение прогресса и проверенные отчёты ещё не подключены к этой программе.",
    "min": "мин",
    "individual": "Изучайте индивидуально; участие партнёра и передача ответов не обязательны."
  },
  "es": {
    "title": "Sex Coaching · Sensualidad e intimidad · 18+",
    "intro": "Explora el deseo, los límites y la intimidad sin presión. Educación y reflexión, no terapia sexual ni diagnóstico.",
    "start": "Iniciar 8 reflexiones gratis sobre intimidad · 20 min",
    "available": "Reflexión autoguiada existente, no llamada con IA.",
    "consent": "Tengo 18 años o más y elijo abrir las prácticas",
    "close": "Cerrar y borrar valoraciones",
    "wheel": "Rueda de bienestar sexual",
    "rating": "0 = nada satisfecho/a, 10 = totalmente satisfecho/a. Todo es opcional; los valores solo quedan en esta página. No es una prueba clínica ni tienes que mejorar los resultados.",
    "before": "Antes",
    "after": "Después",
    "skip": "Omitir",
    "comparison": "Cambio comparable",
    "questions": "Preguntas de reflexión: puedes omitir cualquiera",
    "practice": "Práctica opcional",
    "outcome": "Resultado educativo previsto",
    "preview": "Planes escritos para futuras sesiones con IA o en pareja; no son llamadas activas ni inscripción.",
    "resources": "8 planes de meditaciones de recursos · sin grabaciones",
    "safety": "Ante dolor, violencia, coerción o angustia importante, busca apoyo profesional cualificado. Puedes detener cualquier ejercicio.",
    "daily": "Prácticas diarias autoguiadas · unos 10 min. No se guarda el progreso.",
    "planned": "La IA de voz y texto, el progreso guardado y los informes revisados aún no están conectados al programa.",
    "min": "min",
    "individual": "Lee individualmente; no se requiere participación de pareja ni compartir respuestas."
  }
}
function ScenarioDetails({scenario,lang,t,number}){
 return <li data-sex-coaching-scenario={scenario.id}>
  <div className={styles.sessionText}>
   <details>
    <summary><strong>{number}. {scenario.title[lang]}</strong></summary>
    <p>{scenario.focus[lang]}</p>
    <p><strong>{t.questions}</strong></p>
    <ol>{scenario.questions.map(q=><li key={q.id}>{q.text[lang]}</li>)}</ol>
    <p><strong>{t.practice}</strong> · {scenario.practice[lang]}</p>
    <p><strong>{t.outcome}</strong> · {scenario.outcome[lang]}</p>
   </details>
  </div>
 </li>
}
export default function SexCoachingCard({lang='en'}){
 const locale=Object.hasOwn(COPY,lang)?lang:'en',t=COPY[locale]
 const [open,setOpen]=useState(false)
 const [scores,setScores]=useState({before:{},after:{}})
 const pairs=sexCoachingPairedRatings(scores.before,scores.after)
 const reset=()=>{setScores({before:{},after:{}});setOpen(false)}
 return <section className={styles.card} data-sex-coaching-program aria-labelledby="sex-coaching-title">
  <div className={styles.expanded}>
   <h2 id="sex-coaching-title" className={styles.name}>{t.title}</h2>
   <p>{t.intro}</p><p>{t.safety}</p>
   <Link className={styles.programPreviewLink} prefetch={false} href={'/'+locale+'/coaching/sessions?start=tantric_intimacy_reflective_v1'}>{t.start}</Link>
   <p>{t.available}</p>
   {!open?<button type="button" className={styles.programPreviewLink} onClick={()=>setOpen(true)}>{t.consent}</button>:<>
    <h3>{t.wheel}</h3><p>{t.rating}</p>
    <ul className={styles.sessions}>{SEX_COACHING_AXES.map(axis=><li key={axis.id}><div className={styles.sessionText}>
     <strong>{axis.label[locale]}</strong>
     {['before','after'].map(phase=><label key={phase}>{t[phase]}{' '}<select value={scores[phase][axis.id]??''} onChange={e=>{const v=e.target.value;setScores(old=>({...old,[phase]:{...old[phase],[axis.id]:v===''?null:Number(v)}}))}} aria-label={axis.label[locale]+' · '+t[phase]}><option value="">{t.skip}</option>{Array.from({length:11},(_,n)=><option key={n} value={n}>{n}</option>)}</select></label>)}
     {pairs.some(p=>p.id===axis.id)&&<span>{t.comparison}: {pairs.find(p=>p.id===axis.id).delta}</span>}
    </div></li>)}</ul>
    {SEX_COACHING_TRACKS.map(track=><details key={track.id} data-sex-coaching-track={track.id}>
     <summary><strong>{track.title[locale]} · {track.minutes} {t.min}</strong></summary>
     <p>{track.mode==='self_guided_education'?t.daily:t.preview}</p>
     {track.id==='sex_couples'&&<p>{t.individual}</p>}
     <ul className={styles.sessions}>{track.sessions.map((s,i)=><ScenarioDetails key={s.id} scenario={s} lang={locale} t={t} number={i+1}/>)}</ul>
    </details>)}
    <details><summary>{t.resources}</summary><ol>{SEX_COACHING_RESOURCE_OUTLINES.map(r=><li key={r.id}><strong>{r.title[locale]} · {r.minutes} {t.min}</strong><p>{r.practice[locale]}</p></li>)}</ol></details>
    <p>{t.planned}</p><button type="button" className={styles.programPreviewLink} onClick={reset}>{t.close}</button>
   </>}
  </div>
 </section>
}
