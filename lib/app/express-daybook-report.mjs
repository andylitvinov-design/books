// Owner-scoped read-only report projection; never invent a target or outcome.
import {buildPersonalProgress,normalizeProgressEntries,dailyProgressSeries} from './personal-progress.mjs'
import {readProgressEvent} from './personal-progress-events.mjs'
import {expressRelaxJournalProgress,expressRelaxJournalComparison,expressRelaxNoteClosed} from '../coaching/express-relax.mjs'
import {tensionTopicLabel} from '../coaching/relax-tension-rating.mjs'
const copy={
 "en": {
  "title": "My Reports",
  "back": "Daybook",
  "course": "Express Anti-Stress",
  "sub": "7 short sessions for calm and balance",
  "progress": "My Progress",
  "was": "Was",
  "now": "Now",
  "plan": "Plan",
  "notSet": "Target not set",
  "missing": "Not recorded",
  "latest": "Latest saved rating",
  "noPair": "No comparable pair recorded yet.",
  "lower": "Tension decreased by",
  "higher": "Tension increased by",
  "same": "Tension did not change.",
  "points": "points",
  "load": "Load remaining results",
  "loading": "Loading private results…",
  "error": "Could not verify saved results.",
  "partial": "Partial or conflicting history. Load or refresh before export.",
  "insights": "Key insights",
  "reviewed": "Latest reviewed methods",
  "comfortableCount": "Comfortable methods",
  "independent": "Independent methods",
  "passport": "My Personal Passport",
  "passportSub": "Relax Profile · preferences and methods",
  "recommendations": "My Recommendations",
  "recommendationsSub": "Next steps from saved observations",
  "sessions": "Session Results",
  "sessionsSub": "Seven methods · rating history",
  "before": "Before",
  "after": "After",
  "comfortable": "Comfortable",
  "neutral": "Neutral",
  "uncomfortable": "Uncomfortable",
  "closed": "Closed record",
  "unfinished": "Unfinished record",
  "empty": "No saved observation yet.",
  "review": "Review your experience before deciding whether to repeat this method.",
  "avoid": "This method was uncomfortable or tension increased. Do not automatically repeat it; choose a gentler alternative or discuss it with a professional.",
  "noAdvice": "No personalized suggestion yet. Save and review a practice first.",
  "pdf": "Download PDF Report",
  "pdfError": "Could not open the private PDF.",
  "pdfWait": "PDF is available after a result is saved and the complete history is loaded.",
  "notice": "Private self-ratings, not medical outcomes or proof of effectiveness. Each pair belongs to one attempt.",
  "find": "Find a practice",
  "history": "Saved rating history",
  "editTarget": "Set my target",
  "targetLabel": "Desired tension level",
  "saveTarget": "Save my target",
  "saving": "Saving…",
  "targetError": "The target was not confirmed. Retry the same save.",
  "retryTarget": "Retry save",
  "targetNote": "Your own desired level for this topic, not a medical recommendation.",
  "trend": "Tension history for this topic",
  "assigned": "Guided independent practice",
  "stopped": "Stopped by choice",
  "completed": "Completed (self-report)",
  "assignedUnverified": "Some assigned practices could not be verified against their source."
 },
 "ru": {
  "title": "Мои отчёты",
  "back": "Дневник",
  "course": "Экспресс-антистресс",
  "sub": "7 коротких сессий для спокойствия и равновесия",
  "progress": "Мой прогресс",
  "was": "Было",
  "now": "Сейчас",
  "plan": "План",
  "notSet": "Цель не задана",
  "missing": "Не записано",
  "latest": "Последняя сохранённая оценка",
  "noPair": "Пока нет сопоставимых оценок.",
  "lower": "Напряжение снизилось на",
  "higher": "Напряжение усилилось на",
  "same": "Напряжение не изменилось.",
  "points": "балл(а)",
  "load": "Загрузить остальные результаты",
  "loading": "Загружаем личные результаты…",
  "error": "Не удалось проверить сохранённые результаты.",
  "partial": "История неполная или содержит конфликт. Загрузите записи или обновите страницу перед экспортом.",
  "insights": "Главные наблюдения",
  "reviewed": "Методики с последним откликом",
  "comfortableCount": "Комфортные методики",
  "independent": "Самостоятельные методики",
  "passport": "Мой персональный паспорт",
  "passportSub": "Профиль релаксации · предпочтения и методы",
  "recommendations": "Мои рекомендации",
  "recommendationsSub": "Дальнейшие шаги по вашим наблюдениям",
  "sessions": "Результаты сессий",
  "sessionsSub": "Семь методик · история оценок",
  "before": "До",
  "after": "После",
  "comfortable": "Комфортно",
  "neutral": "Нейтрально",
  "uncomfortable": "Некомфортно",
  "closed": "Запись закрыта",
  "unfinished": "Запись не завершена",
  "empty": "Пока нет сохранённого наблюдения.",
  "review": "Оцените свой опыт и решите, хотите ли вы повторить эту методику.",
  "avoid": "Методика была некомфортной или напряжение усилилось. Не повторяйте её автоматически; выберите более мягкий вариант или обсудите с профессионалом.",
  "noAdvice": "Персональных предложений пока нет. Сначала выполните практику и сохраните отклик.",
  "pdf": "Скачать отчёт PDF",
  "pdfError": "Не удалось открыть личный PDF.",
  "pdfWait": "PDF доступен после сохранения результата и загрузки всей истории.",
  "notice": "Это личные самооценки, не медицинские результаты и не доказательство эффективности. Каждая пара относится к одной попытке.",
  "find": "Подобрать практику",
  "history": "История сохранённых оценок",
  "editTarget": "Задать мою цель",
  "targetLabel": "Желаемый уровень напряжения",
  "saveTarget": "Сохранить мою цель",
  "saving": "Сохранение…",
  "targetError": "Сохранение цели не подтверждено. Повторите ту же запись.",
  "retryTarget": "Повторить сохранение",
  "targetNote": "Ваш желаемый уровень для этой темы, а не медицинская рекомендация.",
  "trend": "Динамика напряжения по этой теме",
  "assigned": "Назначенная практика",
  "stopped": "Остановлено по выбору клиента",
  "completed": "Выполнена по самооценке",
  "assignedUnverified": "Часть назначенных практик не удалось сверить с исходной записью."
 },
 "es": {
  "title": "Mis informes",
  "back": "Agenda",
  "course": "Antiestrés exprés",
  "sub": "7 sesiones breves para la calma y el equilibrio",
  "progress": "Mi progreso",
  "was": "Antes",
  "now": "Ahora",
  "plan": "Plan",
  "notSet": "Meta sin definir",
  "missing": "Sin registrar",
  "latest": "Última valoración guardada",
  "noPair": "Aún no hay un par comparable.",
  "lower": "La tensión disminuyó en",
  "higher": "La tensión aumentó en",
  "same": "La tensión no cambió.",
  "points": "puntos",
  "load": "Cargar resultados restantes",
  "loading": "Cargando resultados privados…",
  "error": "No se pudieron verificar los resultados.",
  "partial": "Historial parcial o en conflicto. Carga o actualiza antes de exportar.",
  "insights": "Observaciones clave",
  "reviewed": "Métodos con última opinión",
  "comfortableCount": "Métodos cómodos",
  "independent": "Métodos autónomos",
  "passport": "Mi pasaporte personal",
  "passportSub": "Perfil de relajación · preferencias y métodos",
  "recommendations": "Mis recomendaciones",
  "recommendationsSub": "Próximos pasos según tus observaciones",
  "sessions": "Resultados de sesiones",
  "sessionsSub": "Siete métodos · historial de valoraciones",
  "before": "Antes",
  "after": "Después",
  "comfortable": "Cómodo",
  "neutral": "Neutral",
  "uncomfortable": "Incómodo",
  "closed": "Registro cerrado",
  "unfinished": "Registro pendiente",
  "empty": "Todavía no hay observaciones guardadas.",
  "review": "Revisa tu experiencia antes de decidir si deseas repetir este método.",
  "avoid": "El método resultó incómodo o aumentó la tensión. No lo repitas automáticamente; elige una alternativa suave o consulta a un profesional.",
  "noAdvice": "Aún no hay sugerencias personales. Realiza una práctica y guarda tu opinión.",
  "pdf": "Descargar informe PDF",
  "pdfError": "No se pudo abrir el PDF privado.",
  "pdfWait": "El PDF está disponible tras guardar un resultado y cargar todo el historial.",
  "notice": "Autoevaluaciones privadas, no resultados médicos ni prueba de eficacia. Cada par corresponde a un intento.",
  "find": "Encontrar una práctica",
  "history": "Historial de valoraciones",
  "editTarget": "Definir mi meta",
  "targetLabel": "Nivel de tensión deseado",
  "saveTarget": "Guardar mi meta",
  "saving": "Guardando…",
  "targetError": "No se confirmó el guardado. Reintenta el mismo registro.",
  "retryTarget": "Reintentar guardado",
  "targetNote": "Tu nivel deseado para este tema, no una recomendación médica.",
  "trend": "Historial de tensión de este tema",
  "assigned": "Práctica autónoma guiada",
  "stopped": "Detenida por decisión propia",
  "completed": "Completada según tu registro",
  "assignedUnverified": "Algunas prácticas asignadas no se pudieron verificar con su origen."
 }
}
export const expressReportCopy=locale=>copy[Object.hasOwn(copy,locale)?locale:'en']
export function expressDaybookReport(entries,{complete=false,today,locale='en'}={}){
 const norm=normalizeProgressEntries(entries)
 const source=norm.entries.filter(r=>typeof today==='string'&&r.localDay<=today)
 const verified=complete===true&&typeof today==='string'&&Array.isArray(entries)&&norm.entries.length===entries.length&&!norm.conflict
 const progress=expressRelaxJournalProgress(source,{complete:verified})
 const comparison=expressRelaxJournalComparison(source,{complete:verified})
 const model=buildPersonalProgress(source,{today,period:'all',course:'express-relax',locale,complete:verified})
 const assigned=(model.assigned||[])
 const practised=new Set([...model.independent.map(p=>p.coachId),...assigned.filter(a=>a.status==='completed').map(a=>a.coachId)])
 const methods=comparison.rows.map((r,i)=>{
  const {notes,reviewed,feedback}=progress.lessons[i],latest=notes[0]
  return {...r,feedback:latest&&reviewed?.id===latest.id?feedback:null,closed:Boolean(latest&&expressRelaxNoteClosed(latest)),independent:practised.has(r.lesson.coachId)}
 })
 const latest=model.attempts.filter(a=>a.topic&&(a.before!==null||a.after!==null)).at(-1)||null
 const targetRecord=verified&&latest?.topic&&latest.topic!=='other'?source.map(readProgressEvent).filter(e=>e?.type==='express-target'&&e.topic===latest.topic&&typeof e.at==='string'&&Number.isFinite(Date.parse(e.at))).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.id.localeCompare(b.id)).at(-1):null
 const series=latest?.topic&&latest.topic!=='other'?dailyProgressSeries(model.attempts.filter(a=>a.topic===latest.topic&&(a.before!==null||a.after!==null)),today,'all'):[]
 const recommendations=verified?methods.filter(m=>m.feedback==='uncomfortable'||m.delta>0||m.closed&&m.feedback).map(m=>({coachId:m.lesson.coachId,kind:m.feedback==='uncomfortable'||m.delta>0?'avoid':'review'})):[]
 return {complete:verified,methods,latest,target:targetRecord?.value??null,targetRecordId:targetRecord?.id??null,series,assigned,assignedUnverified:model.assignedUnverified,recommendations,attempts:model.attempts,reviewed:methods.filter(m=>m.feedback).length,comfortable:methods.filter(m=>m.feedback==='comfortable').length,independent:methods.filter(m=>m.independent).length,hasData:methods.some(m=>m.feedback||m.independent)||assigned.length>0||model.attempts.some(a=>a.before!==null||a.after!==null)}
}
export function reportChange(report,t){
 const d=report.latest?.delta
 return !Number.isInteger(d)?t.noPair:d===0?t.same:(d<0?t.lower:t.higher)+' '+Math.abs(d)+' '+t.points+'.'
}
export function expressDaybookReportPdf(report,{locale='en',today}={}){
 if(!report?.complete||!report.hasData||typeof today!=='string')return null
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=expressReportCopy(lang),score=v=>Number.isInteger(v)?v+'/10':t.missing
 const name=id=>report.methods.find(m=>m.lesson.coachId===id)?.lesson.title[lang]||id
 const entries=[{question:t.progress,answer:[t.latest+': '+(report.latest?.day||t.missing),report.latest?.topic?tensionTopicLabel(report.latest.topic,lang):'',t.was+': '+score(report.latest?.before),t.now+': '+score(report.latest?.after),t.plan+': '+(report.target===null?t.notSet:score(report.target)),reportChange(report,t)].filter(Boolean).join('\n')},{question:t.insights,answer:[t.reviewed+': '+report.reviewed+'/7',t.comfortableCount+': '+report.comfortable+'/7',t.independent+': '+report.independent+'/7'].join('\n')}]
 for(const m of report.methods)entries.push({question:t.passport+' · '+m.lesson.title[lang],answer:[m.localDay||t.missing,m.topic?tensionTopicLabel(m.topic,lang):'',t.before+': '+score(m.before),t.after+': '+score(m.after),m.feedback?t[m.feedback]:t.missing,m.attemptId?(m.closed?t.closed:t.unfinished):t.empty].filter(Boolean).join('\n')})
 entries.push({question:t.recommendations,answer:report.recommendations.length?report.recommendations.map(r=>name(r.coachId)+': '+t[r.kind]).join('\n'):t.noAdvice})
 for(const a of report.attempts)entries.push({question:t.sessions+' · '+a.day+' · '+name(a.coachId),answer:[a.topic?tensionTopicLabel(a.topic,lang):'',t.before+': '+score(a.before),t.after+': '+score(a.after),a.closed?t.closed:t.unfinished].filter(Boolean).join('\n')})
 for(const a of report.assigned||[])entries.push({question:t.assigned+' · '+a.day+' · '+name(a.coachId),answer:[a.status==='completed'?t.completed:t.stopped,t.before+': '+score(a.before),t.after+': '+score(a.after)].join('\n')})
 if(report.assignedUnverified)entries.push({question:t.assigned,answer:t.assignedUnverified})
 return entries.length<=500?{locale:lang,title:t.title+' · '+t.course,slug:'express-relax-report',sessionDate:today+'T12:00:00Z',entries,entryKind:'course',protocolNote:t.notice}:null
}
