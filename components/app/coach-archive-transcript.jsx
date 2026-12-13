import {speechTranscriptDisplayRows} from '@/lib/personal-coaching/speech-amendments.mjs'
import {ordinaryTranscriptFlags,ordinarySavedRecap} from '@/lib/personal-coaching/ordinary-session-intelligence.mjs'
import {coachCourseProtocolRows,coachStoredScenarioVersion} from '@/lib/coaching/coach-course-protocol-schema.mjs'
import dynamic from 'next/dynamic'
import {standardScenarioInteraction} from '@/lib/coaching/standard-scenario-public.mjs'
import styles from './my-coaching-plan.module.css'
const CoachTarotConfirmedSelection=dynamic(()=>import('../coach-tarot-picker').then(m=>m.CoachTarotConfirmedSelection),{ssr:false})

const copy={
 ru:{correction:'Подтверждённое уточнение расшифровки',original:'Первоначальное распознавание',interrupted:'Ответ перебит (мог быть услышан не полностью)',unavailable:'Уточнения не удалось отобразить. Исходный диалог сохранён.'},
 en:{correction:'Client-confirmed transcription correction',original:'Original recognition',interrupted:'Reply interrupted; may not have been fully heard',unavailable:'Corrections could not be displayed. The original dialogue is preserved.'},
 es:{correction:'Corrección de transcripción confirmada',original:'Reconocimiento original',interrupted:'Respuesta interrumpida',unavailable:'No se pudieron mostrar las correcciones. El diálogo original se conserva.'}
}
const intelligenceCopy={
 ru:{recap:'Сводка проверенных ответов',empty:'Нет подтверждённых ответов с точной исходной репликой.',source:'Реплика',recognition_uncertain:'Распознавание не подтверждено',unanswered:'Ответ не подтверждён',provisional:'Предварительный фрагмент'},
 en:{recap:'Reviewed answer recap',empty:'No confirmed answers with an exact source turn.',source:'Turn',recognition_uncertain:'Recognition unverified',unanswered:'Answer unconfirmed',provisional:'Provisional fragment'},
 es:{recap:'Resumen de respuestas revisadas',empty:'No hay respuestas confirmadas con un fragmento original exacto.',source:'Turno',recognition_uncertain:'Reconocimiento sin verificar',unanswered:'Respuesta sin confirmar',provisional:'Fragmento provisional'}
}
export function ArchivedDraft({draft,locale,you,coach}){
 if(!draft)return null
 const title={ru:'Черновой протокол до утверждения',en:'Draft protocol before approval',es:'Borrador del protocolo antes de la aprobación'}
 return <details data-coach-archived-draft>
  <summary>{title[locale]||title.en}</summary>
  <CoachArchiveTranscript protocol={draft.protocol} locale={locale} you={you} coach={coach}/>
 </details>
}
export default function CoachArchiveTranscript({protocol,locale='en',you,coach,saved=false}){
 const t=copy[locale]||copy.en,i=intelligenceCopy[locale]||intelligenceCopy.en
 const {rows,correctionsUnavailable}=speechTranscriptDisplayRows(protocol)
 const tarotInteraction=standardScenarioInteraction(protocol.courseSessionId,'tarot-selection-v1')
 let recap=[]
 // Exact owner-reviewed archive only; an unavailable pinned template must not
 // fall back to a newer edition or create a speculative summary.
 if(saved===true&&protocol.provenance==='client_reviewed_dialogue'&&(!protocol.templateVersion||protocol.template?.templateVersion===protocol.templateVersion)){
  try{recap=ordinarySavedRecap(protocol,coachCourseProtocolRows(protocol.courseSessionId,protocol.turns,protocol.courseFieldReview,protocol.locale,{
   scenarioVersion:coachStoredScenarioVersion(protocol),dialogueRelease:protocol.dialogueRelease??null,template:protocol.template
  }),{saved:true})}catch{/* original transcript remains available */}
 }
 return <div data-coach-archive-transcript>
  {saved===true&&tarotInteraction&&recap.some(row=>row.fieldId===tarotInteraction.fieldId)&&<CoachTarotConfirmedSelection fieldId={tarotInteraction.fieldId} rows={recap.filter(row=>row.fieldId===tarotInteraction.fieldId).map(row=>({id:row.fieldId,status:'confirmed',quote:row.value}))} locale={protocol.locale}/>}

  {saved===true&&<details data-coach-private-saved-recap><summary>{i.recap}</summary>
   {recap.length?<dl>{recap.map(row=><div key={row.fieldId}><dt>{row.label}</dt><dd style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{row.value}<small style={{display:'block'}}>{i.source} #{row.sequence}</small></dd></div>)}</dl>:<p>{i.empty}</p>}
  </details>}
  {correctionsUnavailable&&<p role="status">{t.unavailable}</p>}
  {rows.map(row=>row.kind==='correction'?
   <div className={styles.reportSection} key={row.key} data-coach-archive-correction={row.correction.id}>
    <b>{t.correction}</b>
    <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{row.correction.text}</p>
    <details><summary>{t.original}</summary><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{row.correction.raw}</p></details>
   </div>:
   <div className={styles.reportSection} key={row.key}>
    <b>{i.source} #{Number(row.key.slice(5))+1} · {row.turn.role==='user'?you:row.turn.authorPersonaId||coach}</b>
    <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{row.turn.content}</p>
    {ordinaryTranscriptFlags(row.turn).map(flag=><small key={flag} style={{display:'block'}}>{flag==='interrupted'?t.interrupted:i[flag]}</small>)}
   </div>)}
 </div>
}
