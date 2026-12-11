'use client'

import {useEffect,useId,useRef,useState} from 'react'
import Link from 'next/link'
import {ArrowRight,BookOpen,CalendarDays,Flower2,GraduationCap,ShoppingCart,X} from 'lucide-react'
import {coachCourseLaunchHref} from '@/lib/coach-course-launch.mjs'
import {getCoachProgramComparison} from '@/lib/coach-program-comparison.mjs'
import {coachCourseSessionSummary} from '@/lib/coaching/course-session-display.mjs'
import {coachCourseOffer,courseCartPath} from '@/lib/commerce/course-cart.mjs'
import styles from './my-coach-course-purchase-modal.module.css'
import {createPaidCoursePreview,confirmPaidCoursePreview} from '@/lib/coaching/scenario-modules/paid-course-entry.mjs'

const copy={
 en:{paid:'Paid course',planned:'Planned course price',price:'Course price',pay:'Pay for course',details:'Course details',closed:'Payment is not open yet.',close:'Close',course:'Course'},
 ru:{paid:'Платный курс',planned:'Плановая стоимость',price:'Стоимость курса',pay:'Оплатить курс',details:'Подробнее о курсе',closed:'Оплата пока недоступна.',close:'Закрыть',course:'Курс'},
 es:{paid:'Curso de pago',planned:'Precio previsto',price:'Precio del curso',pay:'Pagar el curso',details:'Detalles del curso',closed:'El pago aún no está disponible.',close:'Cerrar',course:'Curso'}
}

// A preview price is never a purchasable SKU. Free and unpriced courses
// retain their existing entry routes.
export function isPaidCoursePreview(course,lang){
 return Boolean(course&&(coachCourseOffer(course.id,lang)||(!course.available&&course.price&&course.price!==getCoachProgramComparison(lang).copy.free)))
}

const entryCopy={
 en:{intro:'Free course introduction',ask:'Would you like to continue?',yes:'Yes, continue',no:'Not now',start:'Discover the course for free',history:'Saved progress for this paid programme cannot yet be verified.',unavailable:'Course credit and access verification is not available yet. No payment has been made.'},
 ru:{intro:'Бесплатное знакомство с курсом',ask:'Хотите продолжить?',yes:'Да, продолжить',no:'Не сейчас',start:'Познакомиться с курсом бесплатно',history:'Историю прохождения этой платной программы пока нельзя проверить.',unavailable:'Проверка доступа и кредитов к курсу пока недоступна. Списаний не было.'},
 es:{intro:'Presentación gratuita del curso',ask:'¿Quieres continuar?',yes:'Sí, continuar',no:'Ahora no',start:'Conocer el curso gratis',history:'Aún no se puede verificar el progreso guardado de este programa de pago.',unavailable:'La comprobación de créditos y acceso aún no está disponible. No se ha cobrado nada.'}
}
export function MyCoachPaidCourseIntroButton({course,lang='en',personaId,variant='standard',className}){
 const [open,setOpen]=useState(false),t=entryCopy[lang]||entryCopy.en
 return <><button type="button" className={className||styles.details} aria-haspopup="dialog" data-paid-course-intro={course.id} onClick={()=>setOpen(true)}>{t.start}</button>{open&&<MyCoachCoursePurchaseModal key={course.id+':'+variant+':'+lang+':'+(personaId||'')} course={course} lang={lang} personaId={personaId} variant={variant} onClose={()=>setOpen(false)}/>}</>
}
export default function MyCoachCoursePurchaseModal({course,lang='en',personaId,variant='standard',onClose}){
 const ref=useRef(null),titleId=useId(),noticeId=useId(),t=copy[lang]||copy.en
 const [entry,setEntry]=useState(()=>createPaidCoursePreview(course.id,variant,lang,personaId||'unassigned'))
 const e=entryCopy[lang]||entryCopy.en
 const presenting=entry.stage==='presentation'
 // A public preview has no credit authorization. The original checkout link
 // remains gated behind a verified payment state; never infer it from price.
 const offer=entry.stage==='payment'?coachCourseOffer(course.id,lang):null
 const price=offer?new Intl.NumberFormat(lang,{style:'currency',currency:offer.currency}).format(offer.amountMinor/100):course.price
 const baseDetails=coachCourseLaunchHref(lang,course.id,personaId)
 const details=baseDetails&&variant!=='standard'?baseDetails+(baseDetails.includes('?')?'&':'?')+(course.id==='bright-mind-coaching'?'tradition':'variant')+'='+encodeURIComponent(variant):baseDetails
 useEffect(()=>{const dialog=ref.current;if(dialog&&!dialog.open)dialog.showModal()},[])
 return <dialog ref={ref} className={styles.modal} aria-labelledby={titleId} data-coach-purchase-modal={presenting?undefined:course.id} data-coach-course-presentation={presenting?course.id:undefined} data-paid-course-entry-stage={entry.stage}
  onClose={onClose} onClick={event=>{event.stopPropagation();if(event.target===event.currentTarget){const r=event.currentTarget.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)event.currentTarget.close()}}}>
  <header className={styles.header}><span className={styles.brand}><Flower2 size={25} aria-hidden="true"/>Holistic House</span><button type="button" className={styles.close} aria-label={t.close} onClick={()=>ref.current?.close()}><X size={25}/></button></header>
  <div className={styles.hero}>
   <span className={styles.badge}><GraduationCap size={20} aria-hidden="true"/>{presenting?e.intro:t.paid}</span>
   <h2 id={titleId}>{course.title}</h2><p>{course.description}</p>
  </div>
  <div className={styles.summary}><CalendarDays size={25} aria-hidden="true"/><strong>{coachCourseSessionSummary(lang,course)}</strong></div>
  {presenting?<><p role="status" className={styles.notice}>{e.history}</p><p className={styles.summary}>{e.ask}</p><div className={styles.actions}><button type="button" className={styles.pay} onClick={()=>setEntry(confirmPaidCoursePreview(entry))}>{e.yes}<ArrowRight size={22}/></button><button type="button" className={styles.details} onClick={()=>ref.current?.close()}>{e.no}</button></div></>:<><div className={styles.price}><span>{offer?t.price:t.planned}</span><strong>{price}</strong></div>
  <div className={styles.actions}>
   {offer?<Link className={styles.pay} href={courseCartPath(lang,[offer.id])} prefetch={false} onClick={()=>ref.current?.close()}><ShoppingCart size={23}/>{t.pay}<ArrowRight size={22}/></Link>:
   <><button type="button" className={styles.pay} disabled aria-describedby={noticeId}><ShoppingCart size={23}/>{t.pay}</button><p className={styles.notice} id={noticeId}>{e.unavailable}</p></>}
   {details&&<Link className={styles.details} href={details} prefetch={false} onClick={()=>ref.current?.close()}><BookOpen size={23}/>{t.details}</Link>}
  </div></>}
 </dialog>
}
