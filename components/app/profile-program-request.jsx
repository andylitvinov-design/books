'use client'

import {coachCourseTitle} from '@/lib/coaching/course-catalog.mjs'
import {egyptianGoalReportPdf} from '@/lib/goal-program-pdf.mjs'
import {getHealthCoaching} from '@/lib/egyptian-health-coaching.mjs'
import {useState} from 'react'
import {ChevronDown,FileText} from 'lucide-react'
import {MandatoryMessengerActions} from '@/components/mandatory-messenger-actions'
import {whatsappEnquiryUrl} from '@/lib/whatsapp-enquiry'
import {telegramBusinessServiceTitle,telegramServiceRequestUrl} from '@/lib/assist/telegram-business-request.mjs'
import styles from './profile-program-request.module.css'

const copy = {
  en:{details:'Request Details',book:'Request a consultation',request:'I would like details and to request a consultation.',note:'Send your message to request a consultation.'},
  ru:{details:'Запросить детали',book:'Запросить консультацию',request:'Хочу узнать подробности и запросить консультацию.',note:'Отправьте сообщение для запроса консультации.'},
  es:{details:'Solicitar detalles',book:'Solicitar una consulta',request:'Quiero conocer los detalles y solicitar una consulta.',note:'Envía tu mensaje para solicitar una consulta.'}
}

export default function ProfileProgramRequest({locale='en',program,open,onOpenChange,request,option,showTrigger=true,detailsOnly=false,downloadPersonalGoal=false,downloadHealthCoaching=false}) {
  const lang=Object.hasOwn(copy,locale)?locale:'en'
  const t=copy[lang]
  const detailNote={en:"Send us a message to get more details about the program.",ru:"Напишите нам, чтобы получить подробности о программе.",es:"Escríbenos para conocer los detalles del programa."}[lang]
  const [localOpen,setLocalOpen]=useState(false)
  const expanded=open??localOpen
  const toggle=onOpenChange??setLocalOpen
  const service=program==='business'?'business':'coaching'
  const id=program+'-contact-options'
  if(!showTrigger&&!expanded)return null
  // The approved brochure describes the Egyptian personal-goal programme.
  // Never offer it under a different tradition or another service.
  const brochure=showTrigger&&program==='goal'&&downloadPersonalGoal===true
  const brochureLang=lang==='ru'?'ru':'en'
  const health=showTrigger&&program==='health'&&downloadHealthCoaching===true?getHealthCoaching(lang):null
  return <div className={styles.root} data-profile-program-request={program} data-personal-goal-pdf={brochure||undefined} data-health-coaching-pdf={health?true:undefined}>
    {showTrigger&&<button type="button" className={styles.trigger} data-program-request-trigger
      aria-expanded={expanded} aria-controls={id} onClick={()=>toggle(!expanded)}>
      {t.details}<ChevronDown size={20} aria-hidden="true"/>
    </button>}
    {brochure&&<a className={styles.brochure} href={egyptianGoalReportPdf(brochureLang)} hrefLang={brochureLang} download={'egyptian-coaching-program-'+brochureLang+'-20261227.pdf'} data-personal-goal-report-pdf aria-label={{ru:'Скачать PDF программы личной цели в Египетской традиции',en:'Download personal goal programme PDF (Egyptian tradition)',es:'Descargar PDF del programa de meta personal (EN, tradición egipcia)'}[lang]}><FileText size={17} aria-hidden="true"/>{{ru:'Скачать PDF',en:'Download PDF',es:'PDF (EN)'}[lang]}</a>}
    {health&&<a className={styles.brochure} href={health.pdfHref} hrefLang={health.pdfLocale} download={'egyptian-health-coaching-'+health.pdfLocale+'.pdf'} data-health-coaching-report-pdf aria-label={health.pdfAria}><FileText size={17} aria-hidden="true"/>{health.pdfLabel}</a>}
    <div className={styles.options} id={id} hidden={!expanded} data-program-contact-options>
      {expanded&&<><MandatoryMessengerActions locale={lang} compact label={detailsOnly?t.details:t.book}
        whatsappUrl={whatsappEnquiryUrl({locale:lang,service:telegramBusinessServiceTitle(service,lang),request:request??t.request,option:option??coachCourseTitle(program==='business'?'goal':program,lang)})}
        telegramUrl={health?'https://t.me/AndyTherapist?text='+encodeURIComponent(health.request):telegramServiceRequestUrl(service,lang)}/>
        <p className={styles.note}>{detailsOnly?detailNote:t.note}</p></>}
    </div>
  </div>
}
