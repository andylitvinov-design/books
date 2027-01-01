// Server-owned authored definitions and immutable registry pins; no client answers.
import {createHash} from 'node:crypto'
import {AppError,canonicalJSON} from '../assessments/contracts.js'
import {protocolLocales,validateProtocolTemplate} from './protocol-template-contract.mjs'
import {COACH_LIVE_PROMPT_VERSION,COACH_LIVE_PROMPT_SECTIONS} from './coach-live-prompt.mjs'
import {ANALYSIS_SESSION_ID,ANALYSIS_SCHEMA} from './express-analysis-voice.mjs'
import {EXPRESS_ANALYSIS_FIELDS,EXPRESS_ANALYSIS_REVIEW_FIELDS,EXPRESS_ANALYSIS_COPY,EXPRESS_ANALYSIS_OPTIONAL_QUESTIONS,EXPRESS_ANALYSIS_SECONDS,expressAnalysisFieldLabel} from './express-analysis-intake.mjs'
import {COACHING_FIELDS} from './intake-model.js'

export const EXPRESS_ANALYSIS_RELEASE='express-coaching-v2'
export const EXPRESS_ANALYSIS_TEMPLATE_VERSION='hh-express-analysis-v2.1'
export const EXPRESS_SESSION_PROMPT_MAX=2000
export const EXPRESS_SESSION_PROMPT_BODY=Object.freeze({
  "ru": "Цель: помочь клиенту прояснить ситуацию и подготовить данные для добровольного письменного анализа Андрея. Ориентир 5–20 минут; время не определяет переходы и завершение.\nI. Контакт и исследование. Кратко объясни цель, пригласи к свободному рассказу. Следуй за клиентом, его вопросами, чувствами и комментариями, а не анкетой. Уточняй важное, используй общие правила живого диалога. Когда основной запрос прояснён, предложи резюме и дай возможность исправить его. Перейди дальше, когда клиент готов.\nII. Сбор данных. Объясни, зачем нужны дополнительные детали. Сохраняй эмпатию и характер общения. Используй карту протокола и переданный прогресс; выясняй только недостающие или неоднозначные темы. Не повторяй ясный ответ ради формулировки. При необходимости мягко перепроверь противоречия. По просьбе клиента вернись к любой теме, уточни, заменяет или дополняет новый ответ прежний. Уважай отказ.\nIII. Завершение. Проверь итоговое резюме вместе с клиентом. Предложи добровольную отправку на анализ и рисунок через официальный чат. Не объявляй данные сохранёнными или сессию завершённой без подтверждения приложения. При восстановлении используй только переданный прогресс, не выдумывай прошлые ответы.",
  "en": "Purpose: help the client clarify their situation and prepare information for an optional written review by Andrey. Allow about 5–20 minutes; time never determines transitions or completion.\nI. Contact and exploration. Briefly explain the purpose and invite a free account. Follow the client’s story, questions, feelings and comments, not the questionnaire. Explore what matters using the shared dialogue rules. When the main concern is clear, reflect a short summary and invite correction. Transition when the client is ready.\nII. Focused coverage. Explain why more detail helps. Keep the same empathy and character. Use the protocol map and supplied progress; explore missing or ambiguous topics only. Never repeat a clear answer merely for wording. Gently verify conflicts. At the client’s request revisit any topic and clarify whether the new answer replaces or adds to the earlier one. Respect refusal.\nIII. Review and close. Check the summary together. Offer optional sharing for review and a drawing via the official chat. Never claim a save or completion without application confirmation. On resume use supplied progress only; never invent previous answers.",
  "es": "Objetivo: ayudar a la persona a aclarar su situación y preparar datos para una revisión escrita opcional de Andrey. Orientación: 5–20 minutos; el tiempo no determina transiciones ni cierre.\nI. Contacto y exploración. Explica brevemente el propósito e invita a hablar libremente. Sigue el relato, las preguntas, los sentimientos y los comentarios de la persona, no el cuestionario. Explora lo importante con las reglas comunes de diálogo. Cuando la consulta principal esté clara, resume e invita a corregir. Avanza cuando la persona esté preparada.\nII. Cobertura enfocada. Explica por qué ayudan más detalles. Mantén la empatía y el carácter. Usa el mapa del protocolo y el progreso recibido; aclara solo temas pendientes o ambiguos. No repitas respuestas claras por su redacción. Verifica contradicciones con suavidad. Si la persona lo pide, vuelve a cualquier tema y aclara si la nueva respuesta sustituye o amplía la anterior. Respeta el rechazo.\nIII. Revisión y cierre. Comprueba el resumen juntos. Ofrece compartirlo voluntariamente y enviar un dibujo por el chat oficial. No afirmes que se guardó o terminó sin confirmación de la aplicación. Al reanudar usa solo el progreso recibido; no inventes respuestas anteriores."
})
const fail=()=>{throw new AppError('INVALID_EXPRESS_SESSION_PROMPT',422)}
const localize=fn=>Object.fromEntries(protocolLocales.map(l=>[l,fn(l)]))
const digest=(domain,value)=>createHash('sha256').update(domain+'\0'+canonicalJSON(value),'utf8').digest('hex')
const same=(a,b)=>canonicalJSON(a)===canonicalJSON(b)
const headings=new Set(COACH_LIVE_PROMPT_SECTIONS.map(s=>s.heading))
export const isExpressAnalysisScope=(sessionId,releaseId)=>sessionId===ANALYSIS_SESSION_ID&&releaseId===EXPRESS_ANALYSIS_RELEASE
function prompt(body){
 if(!body||typeof body!=='object'||Object.keys(body).length!==protocolLocales.length||protocolLocales.some(l=>typeof body[l]!=='string'||!body[l].trim()||Array.from(body[l]).length>EXPRESS_SESSION_PROMPT_MAX||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(body[l])||body[l].split('\n').some(line=>headings.has(line.trim()))))fail()
 const normalized=localize(l=>body[l].trim())
 const sha256=digest('hh-session-prompt-body-v1',normalized)
 return {version:same(normalized,EXPRESS_SESSION_PROMPT_BODY)?'2.1':'studio-'+sha256.slice(0,24),body:normalized,sha256,compilerMinVersion:COACH_LIVE_PROMPT_VERSION}
}
export function authoredExpressAnalysisTemplate(){
 const stages=[
  {id:'explore',label:{ru:'Контакт и свободное исследование',en:'Contact and client-led exploration',es:'Contacto y exploración libre'}},
  {id:'coverage',label:{ru:'Сбор и уточнение данных',en:'Focused coverage',es:'Cobertura enfocada'}},
  {id:'review',label:{ru:'Проверка и завершение',en:'Review and close',es:'Revisión y cierre'}}
 ]
 // These are coverage goals, not fixed spoken questions or automatic stage transitions.
 const scenario={version:'2',document:'docs/coaching/EXPRESS_COACHING_V2_CLIENT_LED_20261207.md',
  transitions:{explore:'Client has had room to speak, main concern understood and client ready',coverage:'Applicable topics addressed, missing/unclear/refused distinguished; return to exploration when needed',review:'Client reviews summary; application owns save and completion'},
  order:['explore','coverage','review'],continuousEmpathy:true}
 const fields=EXPRESS_ANALYSIS_REVIEW_FIELDS.map(id=>{
  const source=COACHING_FIELDS.find(f=>f.id===id),i=EXPRESS_ANALYSIS_FIELDS.indexOf(id)
  if(!source)fail()
  return {id,questionId:id,stageId:'coverage',kind:'text',required:source.required,max:source.max,core:i>=0,
   label:localize(l=>expressAnalysisFieldLabel(source,l)),
   question:localize(l=>i>=0?EXPRESS_ANALYSIS_COPY[l].questions[i]:EXPRESS_ANALYSIS_OPTIONAL_QUESTIONS[l][id])}
 })
 return validateProtocolTemplate({sessionId:ANALYSIS_SESSION_ID,releaseId:EXPRESS_ANALYSIS_RELEASE,
  templateVersion:EXPRESS_ANALYSIS_TEMPLATE_VERSION,schemaVersion:ANALYSIS_SCHEMA,programType:'coaching',durationSeconds:EXPRESS_ANALYSIS_SECONDS,
  stages,fields,scenario,scenarioRef:{releaseId:EXPRESS_ANALYSIS_RELEASE,version:scenario.version,sha256:digest('hh-session-scenario-v1',scenario)},
  timing:{kind:'advisory',minMinutes:5,maxMinutes:20},sessionPrompt:prompt(EXPRESS_SESSION_PROMPT_BODY)})
}
// At present the existing client recorder accepts only its registered question
// anchors. Do not allow a Studio edit to silently break evidence attribution.
export function validateExpressAnalysisTemplate(value,{draft=false}={}){
 const t=validateProtocolTemplate(value),base=authoredExpressAnalysisTemplate()
 if(!isExpressAnalysisScope(t.sessionId,t.releaseId)||!t.sessionPrompt)fail()
 const {sessionPrompt,templateVersion,...rest}=t
 const {sessionPrompt:basePrompt,templateVersion:baseVersion,...expected}=base
 if(!same(rest,expected)||!same(sessionPrompt,prompt(sessionPrompt.body)))fail()
 if(!draft&&templateVersion===baseVersion&&!same(sessionPrompt,basePrompt))fail()
 return t
}
export function editExpressAnalysisPrompt(template,edits){
 const t=validateExpressAnalysisTemplate(template,{draft:true})
 if(!Array.isArray(edits)||edits.length>3)fail()
 const body={...t.sessionPrompt.body},seen=new Set()
 for(const e of edits){
  if(!e||e.collection!=='sessionPrompt'||e.id!=='sessionPrompt'||e.property!=='body'||!protocolLocales.includes(e.locale)||seen.has(e.locale))fail()
  seen.add(e.locale);body[e.locale]=e.text
 }
 const sessionPrompt=prompt(body)
 // Draft retains a source templateVersion until the existing publication
 // transaction assigns a new studio revision; validate the content on publish.
 return {...t,sessionPrompt}
}
export function expressAnalysisPromptPin(template){
 const t=validateExpressAnalysisTemplate(template)
 return {sessionId:t.sessionId,releaseId:t.releaseId,templateVersion:t.templateVersion,promptVersion:t.sessionPrompt.version,
  promptSha256:t.sessionPrompt.sha256,templateSha256:digest('hh-session-template-v1',t),compilerVersion:COACH_LIVE_PROMPT_VERSION}
}
export function validateExpressAnalysisPromptPin(pin){
 if(!pin||typeof pin!=='object'||Array.isArray(pin)||Object.keys(pin).length!==7||
  !isExpressAnalysisScope(pin.sessionId,pin.releaseId)||typeof pin.templateVersion!=='string'||!/^[A-Za-z0-9_.:-]{1,160}$/.test(pin.templateVersion)||
  typeof pin.promptVersion!=='string'||!/^(?:2\.1|studio-[a-f0-9]{24})$/.test(pin.promptVersion)||
  !/^[a-f0-9]{64}$/.test(pin.promptSha256)||!/^[a-f0-9]{64}$/.test(pin.templateSha256)||pin.compilerVersion!==COACH_LIVE_PROMPT_VERSION)fail()
 return pin
}
export function assertExpressAnalysisPromptPin(template,pin){
 if(!same(expressAnalysisPromptPin(template),validateExpressAnalysisPromptPin(pin)))fail()
 return template
}

// Targeted protected seed: do not advance an edited or rolled-back head.
export async function stageExpressAnalysisTemplate(db,{verifyOnly=false}={}){
 const template=authoredExpressAnalysisTemplate(),args=[template.sessionId,template.releaseId,template.templateVersion]
 if(!verifyOnly)await db.query('insert into app_private.protocol_templates(session_id,release_id,version,payload) values($1,$2,$3,$4) on conflict do nothing',[...args,template])
 const source=(await db.query('select payload from app_private.protocol_templates where session_id=$1 and release_id=$2 and version=$3',args)).rows[0]?.payload
 if(!source||!same(source,template))throw Error('EXPRESS_ANALYSIS_TEMPLATE_SEED_MISMATCH')
 if(!verifyOnly)await db.query('insert into app_private.protocol_template_heads(session_id,release_id,version) values($1,$2,$3) on conflict do nothing',args)
 const published=(await db.query('select h.version,v.payload from app_private.protocol_template_heads h join app_private.protocol_templates v using(session_id,release_id,version) where h.session_id=$1 and h.release_id=$2',args.slice(0,2))).rows[0]
 if(!published||published.payload?.templateVersion!==published.version)throw Error('EXPRESS_ANALYSIS_TEMPLATE_HEAD_MISSING')
 const pin=expressAnalysisPromptPin(published.payload)
 return {sessionId:pin.sessionId,releaseId:pin.releaseId,templateVersion:pin.templateVersion,promptVersion:pin.promptVersion,promptSha256:pin.promptSha256,templateSha256:pin.templateSha256}
}
