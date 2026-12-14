'use client'
import {useState} from 'react'
import Link from 'next/link'
import {coachWrittenChatScenario,coachWrittenChatSuggestions} from '@/lib/coaching/coach-written-chat-scenarios.mjs'
import {coachCourseLaunchHref} from '@/lib/coach-course-launch.mjs'
import styles from './my-coach-written-chat-assist.module.css'

export function CoachWrittenChatWelcome({personaId,locale}){
 const scenario=coachWrittenChatScenario(personaId,locale)
 if(!scenario)return null
 return <div className={styles.welcome} data-coach-written-welcome={scenario.personaId} data-coach-chat-scenario={scenario.version}>
  <p>{scenario.welcome}</p><small>{scenario.disclosure}</small>
 </div>
}
const copy={ru:{title:'Подсказки',on:'Включены',off:'Выключены',hint:'Выберите реплику — она появится в поле сообщения. Отправлять или редактировать решаете вы.',offer:'Открыть программу · условия и запись отдельно',locked:'Сначала завершите текущую реплику.'},en:{title:'Suggestions',on:'On',off:'Off',hint:'Choose a prompt to fill the message field. Edit it or send it yourself.',offer:'Open program · separate terms and enrollment',locked:'Finish your current message first.'},es:{title:'Sugerencias',on:'Activadas',off:'Desactivadas',hint:'Elige una frase para llenar el campo de mensaje. Tú decides si la editas o envías.',offer:'Abrir programa · condiciones e inscripción por separado',locked:'Termina primero tu mensaje actual.'}}
export default function MyCoachWrittenChatAssist({personaId,locale,opening,stageIndex,lastTurn,blocked=false,disabled=false,hasDraft=false,onDraft,onNavigate,showOffers=false}){
 const [enabled,setEnabled]=useState(true)
 const t=copy[locale]||copy.en,scenario=coachWrittenChatScenario(personaId,locale)
 if(!scenario||blocked)return null
 const options=coachWrittenChatSuggestions({personaId,locale,opening,stageIndex,lastTurn,blocked})
 const href=showOffers&&opening?.completed===true&&options.length>0?coachCourseLaunchHref(scenario.locale,scenario.program,personaId):null
 return <section className={styles.assist} data-coach-chat-assist aria-label={t.title}>
  <label className={styles.toggle}><strong>{t.title}</strong><span><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/>{enabled?t.on:t.off}</span></label>
  {enabled&&options.length>0&&<>
   <div className={styles.chips}>{options.map(item=><button type="button" key={item.id} data-coach-chat-suggestion={item.id} disabled={disabled||hasDraft} onClick={()=>onDraft(item.text)}>{item.text}</button>)}</div>
   <small>{hasDraft?t.locked:t.hint}</small>
   {href&&<details className={styles.offers}><summary>{scenario.more}</summary><Link href={href} prefetch={false} onClick={onNavigate} data-coach-chat-offer={scenario.program}>{scenario.programTitle} · {t.offer}</Link></details>}
  </>}
 </section>
}
