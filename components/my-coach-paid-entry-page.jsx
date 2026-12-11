'use client'
import {useState} from 'react'
import {useRouter} from 'next/navigation'
import Link from 'next/link'
import MyCoachCoursePurchaseModal from './my-coach-course-purchase-modal'
import {paidCourseEntryHref} from '@/lib/coaching/scenario-modules/paid-course-entry-route.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '@/lib/coaching/public-persona-ids.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry-public.mjs'
import styles from './my-coach-course-purchase-modal.module.css'
const copy={ru:{select:'Выберите коуча для знакомства',start:'Начать знакомство',back:'Вернуться к курсу'},en:{select:'Choose a coach for your introduction',start:'Start introduction',back:'Back to course'},es:{select:'Elige un coach para la presentación',start:'Iniciar presentación',back:'Volver al curso'}}
export default function MyCoachPaidEntryPage({selection}){
 const {locale,programId,variant,coachId,course,details}=selection,t=copy[locale],router=useRouter()
 const [selected,setSelected]=useState('')
 const back=details||'/'+locale+'/my-coach'
 if(coachId!=='unassigned')return <main className={styles.entryPage}><Link className={styles.details} href={back} prefetch={false}>{t.back}</Link><MyCoachCoursePurchaseModal key={programId+':'+variant+':'+coachId} course={course} lang={locale} personaId={coachId} variant={variant} onClose={()=>router.replace(back)}/></main>
 return <main className={styles.entryPage}><Link className={styles.details} href={back} prefetch={false}>{t.back}</Link><h1>{course.title}</h1><p>{course.description}</p><label className={styles.entrySelector}>{t.select}<select value={selected} onChange={event=>setSelected(event.target.value)}><option value="">—</option>{PUBLIC_COACH_PERSONA_IDS.map(id=><option value={id} key={id}>{localCoachText(getCoachPersona(id)?.name,locale)||id}</option>)}</select></label><button className={styles.pay} type="button" disabled={!selected} onClick={()=>{const href=paidCourseEntryHref(locale,programId,variant,selected);if(href)router.replace(href)}}>{t.start}</button></main>
}
