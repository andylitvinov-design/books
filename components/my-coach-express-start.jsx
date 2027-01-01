'use client'
import {ArrowRight,Mic} from 'lucide-react'
import {introductoryCoachHref} from '@/lib/coaching/goal-entry-link.mjs'
import {coachSessionHref} from '@/lib/coaching/persona-registry-public.mjs'
import dynamic from 'next/dynamic'
import {useGooglePageAction} from './use-google-page-action'
import styles from './my-coach-express-start.module.css'

// Sign-in is only shown after an explicit action or a verified resume.
const ReikiJoinDialog=dynamic(()=>import('./reiki-join-dialog').then(m=>m.ReikiJoinDialog),{ssr:false})

const COPY={
 en:{talk:'Talk now with Mira',checking:'Checking your account…',error:'Could not continue. Please try again.'},
 ru:{talk:'Поговорить с Мирой',checking:'Проверяем вход…',error:'Не удалось продолжить. Попробуйте ещё раз.'},
 es:{talk:'Hablar ahora con Mira',checking:'Verificando tu cuenta…',error:'No pudimos continuar. Inténtalo de nuevo.'},
}
export default function MyCoachExpressStart({locale='en',embedded=false,href,children,className,...buttonProps}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang]
 const target=href||introductoryCoachHref(coachSessionHref(lang,'mira'))
 const {busy,error,open,begin,signIn,dismiss}=useGooglePageAction({
  locale:lang,continuation:'my-coach-action',kind:'coach-link',
  onAuthorized:(action,_verified,resumed)=>{
   const {pathname,search}=window.location
   if(resumed&&pathname+search===action.href&&new URLSearchParams(search).get('entry')==='written-chat')return
   window.location.assign(action.href)
  },
 })
 function start(event){
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
  event.preventDefault()
  if(!busy)void begin({href:target})
 }
 return <>
  {className!==undefined?<a {...buttonProps} className={className||undefined} href={target} onClick={start} aria-busy={busy}>{children}</a>:
   <div className={embedded?`${styles.actionWrap} ${styles.embeddedWrap}`:styles.actionWrap} data-my-coach-mira-quick-start>
    <a className={styles.talkButton} {...buttonProps} href={target} onClick={start} aria-busy={busy} aria-disabled={busy||undefined} data-my-coach-mira-talk>
     <span className={styles.portrait} aria-hidden="true"/><Mic size={19} aria-hidden="true"/><span>{busy?t.checking:t.talk}</span><ArrowRight size={20} aria-hidden="true"/>
    </a>
   </div>}
  {error&&!open&&<p role="alert" className={styles.inlineError}>{t.error}</p>}
  {open&&<ReikiJoinDialog mode="coach" locale={lang} busy={busy} error={error?t.error:''} onGoogle={()=>void signIn()} onDismiss={dismiss}/>}
 </>
}
