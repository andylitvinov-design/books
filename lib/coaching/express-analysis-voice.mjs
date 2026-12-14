import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {EXPRESS_ANALYSIS_COPY,EXPRESS_ANALYSIS_FIELDS,EXPRESS_ANALYSIS_OPTIONAL_QUESTIONS,EXPRESS_ANALYSIS_REVIEW_FIELDS,EXPRESS_ANALYSIS_QUESTION_VARIANTS,EXPRESS_ANALYSIS_LEGACY_ATTEMPTS} from './express-analysis-intake.mjs'
import {COACHING_FIELDS} from './intake-model.js'
import {expressPersona} from './coach-express-intro.mjs'
import {dialogueRepairReason,dialogueRepairInstruction} from './coach-dialogue-clarification.mjs'
import {compactCoachVoiceBiography,getCoachBiography} from './coach-biographies.mjs'
import {compileCoachLivePrompt,inspectCoachLivePrompt,coachLiveSessionLanguageInstruction} from './coach-live-prompt.mjs'
import {lockedCoachSessionVoice,coachLiveVocalDelivery} from './gemini-voice-catalog.mjs'

// Independent personal intake, never the nonpersonal Gemini Free rehearsal.
export const ANALYSIS_SESSION_ID='express_analysis_v1'
export const ANALYSIS_SCHEMA='hh-express-analysis-protocol-v1'
// Technical maximum of one connection, not the duration of the analysis.
export const ANALYSIS_MAX_SECONDS=720
export const ANALYSIS_COACHES=PUBLIC_COACH_PERSONA_IDS
const languages=['ru','en','es']
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i
const control=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u
const plain=o=>o&&typeof o==='object'&&!Array.isArray(o)
const exact=(o,keys)=>plain(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))
const invalid=()=>Error('EXPRESS_ANALYSIS_PROTOCOL_INVALID')
const limits=Object.fromEntries(COACHING_FIELDS.map(f=>[f.id,f.max]))
const required=COACHING_FIELDS.filter(f=>f.required).map(f=>f.id)
const fields=new Set(COACHING_FIELDS.map(f=>f.id))
const validText=(s,max)=>typeof s==='string'&&s.length<=max&&!control.test(s)
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
export function analysisJournalTags(personaId){
 if(!ANALYSIS_COACHES.includes(personaId))throw invalid()
 return ['express-analysis','express-analysis-v1','native-coach-'+personaId]
}
function normalizeAnswers(answers){
 if(!plain(answers)||Object.keys(answers).some(k=>!fields.has(k)))throw invalid()
 const result={}
 for(const f of COACHING_FIELDS){
  if(!Object.hasOwn(answers,f.id))continue
  const value=answers[f.id]
  if(!validText(value,limits[f.id]))throw invalid()
  if(value.trim())result[f.id]=value.trim()
 }
 return result
}
function verifyTurn(t){
 if(!exact(t,['id','role','text','field'])||!validText(t.id,180)||!t.id||
    !['coach','client'].includes(t.role)||!validText(t.text,4096)||!t.text.trim()||
    !(t.field===null||EXPRESS_ANALYSIS_REVIEW_FIELDS.includes(t.field)))throw invalid()
 return {id:t.id,role:t.role,text:t.text.trim(),field:t.field}
}
export function validateAnalysisProtocol(p){
 if(!exact(p,['schema','id','personaId','locale','status','turns','answers'])||
    p.schema!==ANALYSIS_SCHEMA||!uuid.test(p.id)||!ANALYSIS_COACHES.includes(p.personaId)||
    !languages.includes(p.locale)||!['draft','reviewed'].includes(p.status)||
    !Array.isArray(p.turns)||p.turns.length>100)throw invalid()
 const turns=p.turns.map(verifyTurn)
 if(new Set(turns.map(t=>t.id)).size!==turns.length)throw invalid()
 const answers=normalizeAnswers(p.answers)
 if(p.status==='reviewed'&&required.some(k=>!answers[k]))throw invalid()
 const result={schema:ANALYSIS_SCHEMA,id:p.id,personaId:p.personaId,locale:p.locale,status:p.status,turns,answers}
 if(JSON.stringify(result).length>20000)throw Error('EXPRESS_ANALYSIS_PROTOCOL_FULL')
 return result
}
export function newAnalysisProtocol({id,personaId,locale}){
 return validateAnalysisProtocol({schema:ANALYSIS_SCHEMA,id,personaId,locale,status:'draft',turns:[],answers:{}})
}
const normalized=text=>String(text||'').normalize('NFKC').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
// Match a deliberate final question, not a phrase quoted in a reflection,
// a recap, or a multi-field interrogation. Unknown paraphrases stay unassigned.
function analysisQuestionAnchors(locale){
 const copy=EXPRESS_ANALYSIS_COPY[locale]
 if(!copy)return []
 return [...copy.questions.map((q,i)=>[EXPRESS_ANALYSIS_FIELDS[i],q]),...Object.entries(EXPRESS_ANALYSIS_OPTIONAL_QUESTIONS[locale]),...COACHING_FIELDS.filter(f=>EXPRESS_ANALYSIS_REVIEW_FIELDS.includes(f.id)).map(f=>[f.id,f.label[locale]]),...Object.entries(EXPRESS_ANALYSIS_QUESTION_VARIANTS[locale]).flatMap(([field,questions])=>questions.map(q=>[field,q]))]
}
export function analysisQuestionField(text,locale){
 if(!EXPRESS_ANALYSIS_COPY[locale])return null
 const value=normalized(text),whole=' '+value+' '
 if(!value)return null
 const tail=q=>value===q||value.endsWith(' '+q)
 const legacy=normalized(EXPRESS_ANALYSIS_LEGACY_ATTEMPTS[locale])
 // Compatibility for clients that still use the old two-part anchor.
 if(tail(legacy)&&value===legacy)return 'attempts'
 const candidates=analysisQuestionAnchors(locale).map(([field,q])=>[field,normalized(q)])
 const terminal=new Set(candidates.filter(([,q])=>tail(q)).map(([field])=>field))
 if(terminal.size!==1)return null
 const field=[...terminal][0]
 if(candidates.some(([other,q])=>other!==field&&whole.includes(' '+q+' ')))return null
 return field
}
// Short agreement/refusal/acknowledgement is preserved, not treated as
// evidence of a substantive answer to a diagnostic question.
export function analysisAnswerField(text,field,locale){
 if(!EXPRESS_ANALYSIS_REVIEW_FIELDS.includes(field))return null
 const n=normalized(text)
 const acknowledgements={
  ru:/^(?:да|нет|угу|ага|не знаю|не хочу|не хочу отвечать|хорошо|понятно|спасибо|согласен|согласна|верно|правильно)$/u,
  en:/^(?:yes|no|okay|ok|sure|thanks|thank you|i agree|i don t know|i don t want to answer|correct|right)$/u,
  es:/^(?:sí|si|no|vale|gracias|de acuerdo|no sé|no quiero responder|correcto)$/u
 }
 if(!n)return null
 const refusal={ru:/^(?:не хочу (?:говорить|рассказывать|обсуждать|отвечать)(?: .*)?|не буду (?:говорить|рассказывать|обсуждать|отвечать)(?: .*)?|это личное)$/u,en:/^(?:i (?:do not|don t) want to (?:talk|discuss|answer|share)(?: .*)?|i (?:would rather|prefer) not to (?:talk|discuss|answer|share)(?: .*)?|that is private|that s private)$/u,es:/^(?:no quiero (?:hablar|contestar|responder|compartir)(?: .*)?|prefiero no (?:hablar|contestar|responder|compartir)(?: .*)?|es personal|es privado)$/u}
 const processQuestion={ru:/^(?:зачем (?:вы |ты )?спрашиваете(?: .*)?|зачем этот вопрос|сколько стоит (?:этот |этот самый )?(?:анализ|сеанс|сессия)|куда (?:вы |ты )?(?:отправите|отправляете|сохраняете) (?:мои )?(?:ответы|данные|запись)|кто увидит (?:мои )?(?:ответы|данные|запись))$/u,en:/^(?:why are you asking(?: .*)?|why this question|how much does (?:the |this )?(?:analysis|session|review) cost|who (?:can|will) see my (?:answers|data|recording)|where (?:are|will) my (?:answers|data|recording) (?:stored|sent|be stored|be sent))$/u,es:/^(?:por qué me preguntas(?: .*)?|para qué esta pregunta|cuánto cuesta (?:el |esta |la )?(?:análisis|sesión|revisión)|quién verá mis (?:respuestas|datos)|dónde (?:se guardan|se envían) mis (?:respuestas|datos))$/u}
 if(refusal[locale]?.test(n)||processQuestion[locale]?.test(n))return null
 // Explicit negative answers to attempts/obstacles can be meaningful.
 if(['attempts','biggestDifficulty'].includes(field)&&/^(?:нет|no)$/u.test(n))return field
 if(acknowledgements[locale]?.test(n)||['recognition','repeat','stop','correction','uncertain','vague'].includes(dialogueRepairReason({text})))return null
 if(/^(?:пропустить|пропустим|skip|omitir|не буду отвечать|prefiero no responder|i prefer not to answer)$/u.test(n))return null
 return field
}
// Actual completed client speech is saved even if the coach paraphrases a question.
// An ambiguous answer stays unassigned rather than becoming an invented field.
export function appendAnalysisTurn(protocol,{id,role,text,field=null,final}){
 const p=validateAnalysisProtocol(protocol)
 if(final!==true||p.status!=='draft')throw invalid()
 const candidate=verifyTurn({id,role,text,field})
 const old=p.turns.find(t=>t.id===id)
 if(old){if(!same(old,candidate))throw invalid();return p}
 return validateAnalysisProtocol({...p,turns:[...p.turns,candidate]})
}
export function provisionalAnalysisAnswers(protocol){
 const p=validateAnalysisProtocol(protocol),result={}
 for(const turn of p.turns){
  if(turn.role!=='client'||!turn.field)continue
  result[turn.field]=result[turn.field]?[result[turn.field],turn.text].join('\n'):turn.text
 }
 // Exact prior user edits take priority over provisional ASR.
 return {...result,...p.answers}
}
// Deterministic quality check on collected or manually corrected fields.
export function analysisReviewProblems(answers,locale){
 const values=plain(answers)?answers:{}
 return COACHING_FIELDS.filter(f=>EXPRESS_ANALYSIS_REVIEW_FIELDS.includes(f.id)).flatMap(f=>{
  const value=values[f.id]
  if(typeof value!=='string'||!value.trim())return f.required?[{field:f.id,reason:'missing'}]:[]
  if(!validText(value,f.max)||analysisAnswerField(value,f.id,locale)!==f.id)return [{field:f.id,reason:'clarify'}]
  return []
 })
}
export function analysisProtocolFields(protocol){
 const p=validateAnalysisProtocol(protocol),values=p.status==='reviewed'?p.answers:provisionalAnalysisAnswers(p)
 const problems=new Map(analysisReviewProblems(values,p.locale).map(v=>[v.field,v.reason]))
 return COACHING_FIELDS.filter(f=>EXPRESS_ANALYSIS_REVIEW_FIELDS.includes(f.id)).map(f=>({
  id:f.id,required:f.required,value:values[f.id]||'',
  status:problems.get(f.id)==='clarify'?'clarify':values[f.id]?(p.status==='reviewed'?'reviewed':'collected'):'missing'
 }))
}
export function nextAnalysisField(protocol){
 const p=validateAnalysisProtocol(protocol),answers=provisionalAnalysisAnswers(p)
 const problems=new Set(analysisReviewProblems(answers,p.locale).map(item=>item.field))
 return EXPRESS_ANALYSIS_FIELDS.find(k=>!answers[k]||problems.has(k))??null
}
export function reviewAnalysisProtocol(protocol,answers,confirmed){
 const p=validateAnalysisProtocol(protocol)
 if(confirmed!==true||p.status!=='draft')throw invalid()
 if(analysisReviewProblems(answers,p.locale).length)throw Error('ANALYSIS_REVIEW_NEEDS_CLARIFICATION')
 return validateAnalysisProtocol({...p,status:'reviewed',answers:normalizeAnswers(answers)})
}
export function analysisJournalDraft(protocol,{revision,timezone,localDay}){
 const p=validateAnalysisProtocol(protocol)
 if(!Number.isSafeInteger(revision)||revision<0)throw invalid()
 return {id:p.id,revision,text:JSON.stringify(p),tags:analysisJournalTags(p.personaId),
  kind:'note',locale:p.locale,timezone,localDay,goalId:null}
}
export function readAnalysisJournal(entry,{personaId,locale,id}={}){
 try{
  if(!entry||entry.kind!=='note'||entry.goalId!==null||!Number.isSafeInteger(entry.revision)||entry.revision<1||
     !validText(entry.text,20000))return null
  const p=validateAnalysisProtocol(JSON.parse(entry.text))
  if(p.id!==entry.id||p.locale!==entry.locale||JSON.stringify(p)!==entry.text||
     !same([...entry.tags].sort(),[...analysisJournalTags(p.personaId)].sort())||
     (personaId!==undefined&&p.personaId!==personaId)||(locale!==undefined&&p.locale!==locale)||(id!==undefined&&p.id!==id))return null
  const budget=entry.analysisVoiceBudget
  const observed=budget&&Number.isSafeInteger(budget.usedMs)&&budget.usedMs>=0&&(budget.remainingMs===null||Number.isSafeInteger(budget.remainingMs)&&budget.remainingMs>=0&&budget.remainingMs<=720000)&&typeof budget.busy==='boolean'
  return {protocol:p,revision:entry.revision,timezone:entry.timezone,localDay:entry.localDay,...(observed?{voiceBudget:{usedMs:budget.usedMs,remainingMs:budget.remainingMs,busy:budget.busy}}:{})}
 }catch{return null}
}
// The server resolves a validated, pinned registry template before calling
// this pure compiler. No default template or private answer is injected.
export function analysisVoiceInstruction(personaId,locale,protocol,template,skillInstruction='',voiceDeliveryProfile=null){
 const p=validateAnalysisProtocol(protocol)
 if(p.personaId!==personaId||p.locale!==locale||p.status!=='draft'||!template||
    template.sessionId!==ANALYSIS_SESSION_ID||template.schemaVersion!==ANALYSIS_SCHEMA||
    typeof template.sessionPrompt?.body?.[locale]!=='string'||typeof skillInstruction!=='string'||
    !Array.isArray(template.fields)||template.fields.map(f=>f.id).join(',')!==EXPRESS_ANALYSIS_REVIEW_FIELDS.join(','))throw invalid()
 const t=EXPRESS_ANALYSIS_COPY[locale],answers=provisionalAnalysisAnswers(p)
 const voice=lockedCoachSessionVoice(personaId,locale)
 const problems=new Set(analysisReviewProblems(answers,locale).map(item=>item.field))
 const remaining=EXPRESS_ANALYSIS_FIELDS.filter(k=>!answers[k]||problems.has(k))
 const collected=EXPRESS_ANALYSIS_FIELDS.filter(k=>!remaining.includes(k))
 const anchor=template.fields.find(f=>f.id===remaining[0])?.question[locale]
 const core=template.fields.filter(f=>f.core),optional=template.fields.filter(f=>!f.core)
 const render=rows=>rows.map(f=>f.id+': '+f.question[locale]).join(' | ')
 const instruction=compileCoachLivePrompt({
  personality:['You are the selected fictional Holistic House AI coach. '+(expressPersona(personaId)?.style||'Warm and attentive.'),
   compactCoachVoiceBiography(getCoachBiography(personaId))],
  behavior:[skillInstruction],
  dialogue:['PRIMARY RULE: person before protocol. Empathy throughout BOTH phases and closing: listen, respond to the actual meaning before changing topic, paraphrase, reflect tentative feelings, validate, clarify or summarize naturally. Offer a brief relevant character perspective when useful, not a mandatory interpretation. Give room to respond. Answer client questions first. Ask at most one question and wait; a response without a question is valid. Avoid mechanical praise, repeated thanks, interrogations and invented feelings.'],
  speech:[coachLiveSessionLanguageInstruction(locale),voice?coachLiveVocalDelivery(personaId,locale,voice,'coaching',voiceDeliveryProfile):'',
   'Speak only '+({ru:'Russian',en:'English',es:'Spanish'})[locale]+'. Use the locked voice and approved character style, natural short spoken phrases and the client’s pace.'],
  scenario:[template.sessionPrompt.body[locale]],
  protocol:['The original Google Express Diagnostic Form is a coverage map, not an interview script. In free exploration use open follow-ups; in focused coverage use a recognizable anchor below when field attribution is needed. Never say field IDs or combine two questions. If the client already answered several topics, do not ask them again for wording; clarify once only if needed. Three required existing submission fields remain required (request, idealOutcome, priorityQuestion); other topics may be declined. Do not claim automatic extraction or persistence.',
   'Core anchors: '+render(core),'Optional context, only if relevant: '+render(optional)],
  tools:['No model tool is declared for editing or saving this protocol. Application owns recording, review and submission. Use progress only when actually supplied; do not claim a field was verified.'],
  guardrails:['Personal intake for an optional HUMAN written review, NOT a diagnosis, psychotherapy session, or a paid booking. Never request contact details, passwords, medical records or unnecessary sensitive details by voice. No meditation, anti-stress preamble, worldview agreement or relaxation exercise. No pressure, invented facts, treatment or promises. Respect stop, refusal, correction, silence and requests to think. Do not turn a qualified answer into a bare yes/no. If urgent danger or acute medical crisis is disclosed, stop ordinary intake and encourage immediate appropriate human/emergency support.',dialogueRepairInstruction()],
  startFinish:[p.turns.length?'This is a resumed intake; no saved personal answers were supplied. Ask whether the client wants to continue and re-establish rapport. Previously collected (not necessarily confirmed): '+(collected.join(', ')||'none')+'. The remaining core topics are '+(remaining.join(', ')||'none; offer review')+'. Resume at '+(anchor||'summary and review')+' when relevant. Do not assume a phase from field count or claim knowledge of earlier answers.':'Opening: '+t.intro+' Authorized start already indicates willingness; ask one open question directly and follow the client.',
   'The timer is informational only: 5–20 minutes is an estimate, not a minimum, deadline or maximum. Technical reconnect is not completion. Before closing, summarize only heard facts, invite corrections, and wait. Invite on-screen review and explicit finish. Drawing is voluntary, sent through official Holistic House Telegram or WhatsApp; never claim receipt.']
 })
 // Fail closed on injected or duplicate reserved section headings; do not log text.
 inspectCoachLivePrompt(instruction)
 return instruction
}
