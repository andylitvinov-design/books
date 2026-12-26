'use client'
import {useState} from 'react'
import Link from 'next/link'
import {coachWrittenChatScenario,coachWrittenChatSuggestions} from '@/lib/coaching/coach-written-chat-scenarios.mjs'
import {coachCourseLaunchHref} from '@/lib/coach-course-launch.mjs'
import {expressRelaxSessionHref} from '@/lib/coaching/express-relax-completion.mjs'
import styles from './my-coach-written-chat-assist.module.css'

export function CoachWrittenChatWelcome({personaId,locale}){
 const scenario=coachWrittenChatScenario(personaId,locale)
 if(!scenario)return null
 return <div className={styles.welcome} data-coach-written-welcome={scenario.personaId} data-coach-chat-scenario={scenario.version}>
  <p>{scenario.welcome}</p><small>{scenario.disclosure}</small>
 </div>
}
const copy={ru:{relax:'Начать релакс-сессию',title:'Подсказки',on:'Включены',off:'Выключены',hint:'Выберите реплику, чтобы отправить её. При первом сообщении нужно согласие на обработку.',offer:'Открыть программу · условия и запись отдельно',locked:'Сначала завершите текущую реплику.'},en:{relax:'Start relax session',title:'Suggestions',on:'On',off:'Off',hint:'Choose a reply to send it. The first message needs your consent.',offer:'Open program · separate terms and enrollment',locked:'Finish your current message first.'},es:{relax:'Iniciar sesión de relax',title:'Sugerencias',on:'Activadas',off:'Desactivadas',hint:'Elige una respuesta para enviarla. El primer mensaje requiere tu consentimiento.',offer:'Abrir programa · condiciones e inscripción por separado',locked:'Termina primero tu mensaje actual.'}}
export default function MyCoachWrittenChatAssist({personaId,locale,opening,stageIndex,lastTurn,blocked=false,disabled=false,hasDraft=false,onSend,callHref,onNavigate,showOffers=false,restoring=false}){
 const [enabled,setEnabled]=useState(false)
 const t=copy[locale]||copy.en,scenario=coachWrittenChatScenario(personaId,locale)
 if(!scenario||blocked&&!callHref)return null
 const options=restoring?({ru:[{id:'continue',text:'Хочу продолжить наш разговор.'},{id:'new-topic',text:'Хочу обсудить новую тему.'}],en:[{id:'continue',text:'I would like to continue our conversation.'},{id:'new-topic',text:'I would like to discuss a new topic.'}],es:[{id:'continue',text:'Me gustaría continuar nuestra conversación.'},{id:'new-topic',text:'Me gustaría hablar de un tema nuevo.'}]}[locale]||[{id:'continue',text:'I would like to continue our conversation.'}]):coachWrittenChatSuggestions({personaId,locale,opening,stageIndex,lastTurn,blocked})
 const relaxHref=!blocked&&!disabled?expressRelaxSessionHref(scenario.locale,personaId):null
 const href=showOffers&&opening?.completed===true&&options.length>0?coachCourseLaunchHref(scenario.locale,scenario.program,personaId):null
 return <section className={styles.assist} data-coach-chat-assist aria-label={t.title}>
  <div className={styles.primaryRow}>
   <button type="button" className={styles.moreToggle} aria-label={t.title} title={t.title} aria-expanded={enabled} onClick={()=>setEnabled(value=>!value)}>···</button>
   {relaxHref&&<Link href={relaxHref} onClick={onNavigate} prefetch={false} className={styles.relaxSuggestion} data-coach-chat-relax-suggestion>{t.relax}</Link>}
  </div>
  {enabled&&<>
   <div className={styles.chips}>{callHref&&<Link href={callHref} onClick={onNavigate} prefetch={false} data-coach-chat-suggestion-call>{({ru:'Начать звонок',en:'Start a call',es:'Iniciar llamada'})[locale]}</Link>}{!blocked&&options.map(item=><button type="button" key={item.id} data-coach-chat-suggestion={item.id} disabled={disabled||hasDraft} onClick={()=>onSend(item.text)}>{item.text}</button>)}</div>
   {!blocked&&options.length>0&&<small>{hasDraft?t.locked:t.hint}</small>}
   {href&&<details className={styles.offers}><summary>{scenario.more}</summary><Link href={href} prefetch={false} onClick={onNavigate} data-coach-chat-offer={scenario.program}>{scenario.programTitle} · {t.offer}</Link></details>}
  </>}
 </section>
}
