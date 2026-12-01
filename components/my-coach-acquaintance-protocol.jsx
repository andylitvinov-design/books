'use client'

import {useId,useState} from 'react'
import {acquaintanceArchiveScenario} from '@/lib/coaching/acquaintance-template-view.mjs'
import SessionProgressRail from './session-progress-rail'
import styles from './my-coach-acquaintance.module.css'

const words={
 en:{issued:'Current question',empty:'No answer yet',pending:'Awaiting confirmation',confirmed:'Confirmed',skipped:'Skipped',current:'Current stage',review:'Review your statements',private:'Kept in this session',draft:'Needs clarification'},
 ru:{issued:'Текущий вопрос',empty:'Пока без ответа',pending:'Ожидает подтверждения',confirmed:'Подтверждено',skipped:'Пропущено',current:'Текущий этап',review:'Сверка сведений',private:'Только в этой встрече',draft:'Требует уточнения'},
 es:{issued:'Pregunta actual',empty:'Sin respuesta todavía',pending:'Pendiente de confirmación',confirmed:'Confirmado',skipped:'Omitido',current:'Etapa actual',review:'Revisar los datos',private:'Solo en esta sesión',draft:'Necesita aclaración'}
}

function stageEvidence(questions,answers) {
 const latest=new Map(answers.map(answer=>[answer.questionId,answer.status]))
 const statuses=questions.map(q=>latest.get(q.id))
 if(statuses.some(status=>['needs_review','needs_clarification','unresolved'].includes(status)))return 'pending'
 if(statuses.includes('confirmed_by_client')&&statuses.every(status=>['confirmed_by_client','skipped_by_client'].includes(status)))return 'confirmed'
 if(statuses.includes('confirmed_by_client'))return 'partial'
 if(statuses.length&&statuses.every(status=>status==='skipped_by_client'))return 'skipped'
 return 'empty'
}

export default function AcquaintanceProtocol({protocol,locale,archiveTemplate,activeStage,reviewed=false,turns=[],title}){
 const [chosen,setChosen]=useState(null)
 const sectionId=useId()
 if(!protocol?.stages?.length)return null
 const scenario=acquaintanceArchiveScenario(protocol,locale,archiveTemplate),t=words[locale]
 if(!scenario)return <p role="status">{{en:'This saved protocol version is unavailable.',ru:'Сохранённая версия протокола недоступна.',es:'La versión guardada del protocolo no está disponible.'}[locale]}</p>
 const stages=protocol.stages.map(stage=>{
  const definition=scenario.stages.find(item=>item.id===stage.id)
  const answers=(protocol.answers||[]).filter(row=>row.stageId===stage.id)
  const questions=scenario.questions.filter(q=>stage.questionIds.includes(q.id)||answers.some(row=>row.questionId===q.id)||
   (!q.topicId&&definition?.fields.includes(q.field)))
  const evidence=stage.id==='review'?(reviewed&&protocol.answers?.some(row=>row.status==='confirmed_by_client')?'confirmed':'empty'):stageEvidence(questions.filter(q=>stage.questionIds.includes(q.id)||answers.some(row=>row.questionId===q.id)),answers)
  return {...stage,label:definition?.title||stage.id,answers,questions,evidence,status:evidence,
   tone:evidence==='confirmed'?'green':['pending','partial'].includes(evidence)?'yellow':'gray',active:stage.id===activeStage}
 })
 const current=protocol.currentQuestion
 const question=['awaiting_answer','needs_clarification'].includes(current?.status)?scenario.questions.find(row=>row.id===current.questionId):null
 const shown=stages.find(stage=>stage.id===(chosen??activeStage))
 const evidenceLabel=key=>key==='partial'?t.pending:t[key]
 return <section className={styles.protocol} data-acquaintance-session-protocol>
  <h3>{title}</h3>
  {question&&!reviewed&&activeStage!=='review'&&<p><strong>{t.issued}</strong> · {question.question}</p>}
  <SessionProgressRail className={styles.stages} buttonClassName={styles.stage} stages={stages}
   locale={locale} label={title||scenario.title} selectedId={shown?.id} controls={sectionId}
   onSelect={id=>setChosen(shown?.id===id?'':id)}/>
  <div id={sectionId} hidden={!shown} className={styles.detail}>
   {shown&&<><strong>{shown.label}</strong>
    {shown.id==='review'?<p>{t.review} · {evidenceLabel(shown.evidence)}</p>:!shown.questions.length?<p>{t.empty}</p>:
     <dl>{shown.questions.map(question=><div key={question.id}>
      <dt>{question.label&&question.label!==question.question&&<strong>{question.label} · </strong>}{question.question}</dt>
      {shown.answers.filter(row=>row.questionId===question.id).map(row=>{
       const value=row.normalizedValue||row.evidenceQuote||row.answer||turns.find(turn=>turn.role==='user'&&turn.id===row.id)?.content
       const status=({needs_review:t.pending,confirmed_by_client:t.confirmed,skipped_by_client:t.skipped,not_shared_by_client:t.private,needs_clarification:t.draft,unresolved:t.draft,not_explored:t.empty})[row.status]||t.empty
       return <dd key={row.id}>{value&&<span>{value} · </span>}{status}{row.clarificationQuestion&&<p>{row.clarificationQuestion}</p>}</dd>
      })}
      {!shown.answers.some(row=>row.questionId===question.id)&&<dd>{t.empty}</dd>}
     </div>)}</dl>}
   </>}
  </div>
 </section>
}
