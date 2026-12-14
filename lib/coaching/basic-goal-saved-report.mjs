// The exact owner-scoped saved protocol is the only authority. No model calls.
import {clarityCourseResult} from './clarity-course-results.mjs'
import {BASIC_GOAL_MEASURED_RELEASE,BASIC_GOAL_MEASURED_VERSION} from './basic-coaching-measurements.mjs'
import {claritySemanticResult} from './clarity-session-fields.mjs'
export function basicGoalSavedReport(protocol){
 const t=protocol?.template
 if(!protocol||protocol.courseSessionId!=='clarity_day_1'||protocol.dialogueRelease!==BASIC_GOAL_MEASURED_RELEASE||
  protocol.courseScenarioVersion!==BASIC_GOAL_MEASURED_VERSION||protocol.clarityTimeLimitReached!==true||
  !['en','ru','es'].includes(protocol.locale)||protocol.provenance!=='client_reviewed_dialogue'||!protocol.savedAt||
  !t||t.sessionId!==protocol.courseSessionId||t.releaseId!==protocol.dialogueRelease||
  t.schemaVersion!==protocol.courseScenarioVersion||t.templateVersion!==protocol.templateVersion)return null
 try{
  const result=clarityCourseResult(protocol,protocol.locale,{template:t})
  if(!result||result.id!==protocol.id||result.scenarioVersion!==BASIC_GOAL_MEASURED_VERSION||
    result.dialogueRelease!==BASIC_GOAL_MEASURED_RELEASE||result.templateVersion!==t.templateVersion||
    !result.rows.some(r=>r.status==='confirmed'&&['client_reviewed_quote','server_verified'].includes(r.source)))return null
  return {...result,locale:protocol.locale,completedAt:protocol.completedAt}
 }catch{return null}
}
export function basicGoalReportPdfOptions(result){
 const model=claritySemanticResult(1,result.rows,result.locale),lang=result.locale
 const copy={
  ru:{title:'Моя карта цели · Протокол сессии',before:'До',after:'После',change:'Изменение',missing:'Не подтверждено',skipped:'Пропущено',note:'Личные самооценки, не диагноз. Изменение оценок не означает достижения цели. Непроверенные пункты не заполнены.'},
  en:{title:'My goal map · Session report',before:'Before',after:'After',change:'Change',missing:'Not confirmed',skipped:'Skipped',note:'Personal self-ratings, not a diagnosis. A rating change does not mean that a goal was achieved. Unverified fields are left open.'},
  es:{title:'Mi mapa de la meta · Informe de sesión',before:'Antes',after:'Después',change:'Cambio',missing:'Sin confirmar',skipped:'Omitido',note:'Autoevaluaciones personales, no un diagnóstico. Un cambio de valoración no significa que se haya alcanzado la meta.'}
 }[lang]
 const outcomeCopy={
  ru:{goal_plan:'Цель и план действий сверены',goal_partial_plan:'Цель и первый шаг сверены, часть плана открыта',goal_exploring:'Направление исследовано, цель не выбрана',partial:'Основной результат пока неполный'},
  en:{goal_plan:'Goal and action plan reviewed',goal_partial_plan:'Goal and first step reviewed; some details remain open',goal_exploring:'Direction explored; goal not chosen',partial:'Core result still incomplete'},
  es:{goal_plan:'Meta y plan de acción revisados',goal_partial_plan:'Meta y primer paso revisados; faltan detalles',goal_exploring:'Rumbo explorado; sin meta elegida',partial:'Resultado principal aún incompleto'}
 }[lang]
 const values=(model.measurements||[]).map(m=>m.label+': '+copy.before+' '+(m.before===null?'—':m.before+'/10')+' · '+copy.after+' '+(m.after===null?'—':m.after+'/10')+' · '+copy.change+' '+(m.change===null?'—':(m.change>0?'+':'')+m.change))
 const lines=result.rows.filter(r=>!r.archived&&!r.requiresSeparateReview).map(r=>r.label+': '+(r.status==='confirmed'&&['client_reviewed_quote','server_verified'].includes(r.source)?r.quote:r.status==='skipped_by_client'?copy.skipped:copy.missing))
 return {locale:lang,slug:'basic-coaching-goal-report',entryKind:'protocol',title:copy.title,sessionDate:result.completedAt,topic:'',clientQuestion:'',actionPlan:'',entries:[],clientReflection:result.summary||'',clientNextStep:result.nextStep||'',protocolOverview:[outcomeCopy[model.methodOutcome?.outcome]||outcomeCopy.partial,...values,...lines].join('\n'),protocolNote:copy.note}
}
