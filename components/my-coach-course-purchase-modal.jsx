'use client'

import {useEffect,useId,useRef} from 'react'
import Link from 'next/link'
import {ArrowRight,BookOpen,CalendarDays,Flower2,LockKeyhole,ShoppingCart,X} from 'lucide-react'
import {coachCourseLaunchHref} from '@/lib/coach-course-launch.mjs'
import {getCoachProgramComparison} from '@/lib/coach-program-comparison.mjs'
import {coachCourseSessionSummary} from '@/lib/coaching/course-session-display.mjs'
import {coachCourseOffer,courseCartPath} from '@/lib/commerce/course-cart.mjs'
import styles from './my-coach-course-purchase-modal.module.css'
import payment from './my-coach-payment-card.module.css'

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

export default function MyCoachCoursePurchaseModal({course,lang='en',personaId,onClose}){
 const ref=useRef(null),titleId=useId(),noticeId=useId(),t=copy[lang]||copy.en
 const offer=coachCourseOffer(course.id,lang)
 const price=offer?new Intl.NumberFormat(lang,{style:'currency',currency:offer.currency}).format(offer.amountMinor/100):course.price
 const details=coachCourseLaunchHref(lang,course.id,personaId)
 useEffect(()=>{const dialog=ref.current;if(dialog&&!dialog.open)dialog.showModal()},[])
 return <dialog ref={ref} className={styles.modal} aria-labelledby={titleId} data-coach-purchase-modal={course.id} data-coach-payment-preview
  onClose={onClose} onClick={event=>{event.stopPropagation();if(event.target===event.currentTarget){const r=event.currentTarget.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)event.currentTarget.close()}}}>
  <header className={styles.header}><span className={styles.brand}><Flower2 size={25} aria-hidden="true"/>Holistic House</span><button type="button" className={styles.close} aria-label={t.close} onClick={()=>ref.current?.close()}><X size={25}/></button></header>
  <section className={payment.paymentCard} data-coach-payment-card>
  <div className={payment.paymentHero}>
   <LockKeyhole size={28} aria-hidden="true"/>
   <span className={styles.badge}>{t.paid}</span>
   <h2 id={titleId}>{course.title}</h2><p>{course.description}</p>
  </div>
  <div className={styles.summary}><CalendarDays size={25} aria-hidden="true"/><strong>{coachCourseSessionSummary(lang,course)}</strong></div>
  <div className={styles.price}><span>{offer?t.price:t.planned}</span><strong>{price}</strong></div>
  <div className={styles.actions}>
   {offer?<Link className={styles.pay+' '+payment.primary} href={courseCartPath(lang,[offer.id])} prefetch={false} onClick={()=>ref.current?.close()}><ShoppingCart size={23}/>{t.pay}<ArrowRight size={22}/></Link>:
   <><button type="button" className={styles.pay+' '+payment.primary} disabled aria-describedby={noticeId}><ShoppingCart size={23}/>{t.pay}</button><p className={styles.notice+' '+payment.paymentStatus} id={noticeId}>{t.closed}</p></>}
   {details&&<Link className={styles.details+' '+payment.secondary} href={details} prefetch={false} onClick={()=>ref.current?.close()}><BookOpen size={23}/>{t.details}</Link>}
  </div>
  </section>
 </dialog>
}
