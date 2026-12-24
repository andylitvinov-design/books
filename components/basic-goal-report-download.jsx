'use client'
import {useState} from 'react'
import {downloadCoachingSessionPdf} from '@/lib/personal-coaching/session-pdf'
export default function BasicGoalReportDownload({options,locale}){
 const [error,setError]=useState(false)
 return <div><button type="button" onClick={()=>{try{downloadCoachingSessionPdf(options);setError(false)}catch{setError(true)}}}>
  {({ru:'Скачать протокол PDF',en:'Download report PDF',es:'Descargar informe PDF'})[locale]}
 </button>{error&&<p role="alert">{({ru:'Не удалось скачать PDF. Отчёт доступен на этой странице.',en:'Could not download PDF. Your report is still available here.',es:'No se pudo descargar el PDF. Tu informe sigue disponible aquí.'})[locale]}</p>}</div>
}
