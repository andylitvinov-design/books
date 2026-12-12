'use client'

import {useState} from 'react'
import Link from 'next/link'
import {SEX_COACHING_AXES,SEX_COACHING_TRACKS,SEX_COACHING_RESOURCE_OUTLINES,sexCoachingPairedRatings} from '@/lib/coaching/sex-coaching-curriculum.mjs'
import {sexGuidedHref} from '@/lib/coaching/sex-coaching-guided-catalog.mjs'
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
    "preview": "Individual self-guided lessons are available now; AI dialogue and joint partner sessions are not enabled.",
    "resources": "8 written resource practices · no recorded audio",
    "safety": "For pain, violence, coercion or significant distress, seek qualified professional support. Stop any exercise at any time.",
    "daily": "Daily self-guided education · about 10 min per lesson. Optional reviewed progress can be saved in your private journal.",
    "planned": "No AI dialogue or microphone. Review or download the local result, or explicitly save the completion and optional paired ratings in your encrypted personal journal.",
    "min": "min",
    "individual": "Individual reflection only; partner participation and answer sharing are not required.",
    "launch": "Open individual self-guided lesson",
    "newExpress": "Start the full Express self-reflection · 20 min · free"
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
    "preview": "Самостоятельные индивидуальные занятия доступны; AI-диалог и совместные сессии с партнёром пока не подключены.",
    "resources": "8 текстовых ресурсных практик · без аудиозаписи",
    "safety": "При боли, насилии, принуждении или выраженном дистрессе обратитесь к квалифицированному специалисту. Любое упражнение можно остановить.",
    "daily": "Ежедневные самостоятельные практики · около 10 мин. Самоотчёт о прохождении можно сохранить в личном дневнике.",
    "planned": "Без AI-диалога и микрофона. Можно просмотреть или скачать локальный итог либо отдельно сохранить факт прохождения и добровольные парные оценки в личном дневнике.",
    "min": "мин",
    "individual": "Только индивидуальная рефлексия; участие партнёра и передача ответов не требуются.",
    "launch": "Начать самостоятельное занятие",
    "newExpress": "Начать полный Express · 20 мин · бесплатно"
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
    "preview": "Hay prácticas individuales autoguiadas; el diálogo con IA y las sesiones conjuntas aún no están habilitados.",
    "resources": "8 prácticas de recursos escritas · sin audio grabado",
    "safety": "Ante dolor, violencia, coerción o angustia importante, busca apoyo profesional cualificado. Puedes detener cualquier ejercicio.",
    "daily": "Prácticas diarias autoguiadas · unos 10 min. Puedes guardar un autoinforme en tu diario privado.",
    "planned": "Sin diálogo con IA ni micrófono. Puedes revisar o descargar el resultado local, o guardar expresamente la finalización y las valoraciones pareadas en tu diario privado.",
    "min": "min",
    "individual": "Solo reflexión individual; no se requiere participación de pareja ni compartir respuestas.",
    "launch": "Abrir práctica individual autoguiada",
    "newExpress": "Iniciar Express completo · 20 min · gratis"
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
   <Link className={styles.programPreviewLink} prefetch={false} href={sexGuidedHref(lang,scenario.id)} data-sex-guided-launch={scenario.id}>{t.launch}</Link>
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
   <Link className={styles.programPreviewLink} prefetch={false} href={sexGuidedHref(locale,'sex_express_01')} data-sex-guided-launch='sex_express_01'>{t.newExpress}</Link>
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
     <summary><strong>{track.title[locale]} · {track.id==='erotic_fantasies'&&<>{track.sessions.length} × </>}{track.minutes} {t.min}{track.id==='erotic_fantasies'&&<> · {locale==='ru'?'планируемая цена':locale==='es'?'precio previsto':'planned price'} US${track.plannedPriceUsd}</>}</strong></summary>
     {track.id==='erotic_fantasies'&&<p>{locale==='ru'?'Восемь образных игр от мягкого знакомства с удовольствием до личных ценностей и границ. Самостоятельные образовательные упражнения доступны без оплаты; платный курс и AI-диалог пока не открыты.':locale==='es'?'Ocho juegos imaginativos, desde el disfrute cotidiano hasta los valores y límites personales. Las prácticas educativas autoguiadas están disponibles sin pago; el curso de pago y el diálogo con IA aún no están abiertos.':'Eight imaginative games, from everyday enjoyment to personal values and boundaries. Self-guided educational practices are available without payment; paid enrollment and AI dialogue are not open.'}</p>}
     <p>{track.mode==='self_guided_education'?t.daily:t.preview}</p>
     {track.id==='sex_couples'&&<p>{t.individual}</p>}
     <ul className={styles.sessions}>{track.sessions.map((s,i)=><ScenarioDetails key={s.id} scenario={s} lang={locale} t={t} number={i+1}/>)}</ul>
    </details>)}
    <details><summary>{t.resources}</summary><ol>{SEX_COACHING_RESOURCE_OUTLINES.map(r=><li key={r.id}><strong>{r.title[locale]} · {r.minutes} {t.min}</strong><p>{r.practice[locale]}</p><Link className={styles.programPreviewLink} prefetch={false} href={sexGuidedHref(locale,r.id)} data-sex-guided-launch={r.id}>{t.launch}</Link></li>)}</ol></details>
    <p>{t.planned}</p><button type="button" className={styles.programPreviewLink} onClick={reset}>{t.close}</button>
   </>}
  </div>
 </section>
}
