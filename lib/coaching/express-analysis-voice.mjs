import {EXPRESS_ANALYSIS_COPY,EXPRESS_ANALYSIS_FIELDS,EXPRESS_ANALYSIS_OPTIONAL_QUESTIONS,EXPRESS_ANALYSIS_REVIEW_FIELDS,EXPRESS_ANALYSIS_QUESTION_VARIANTS,EXPRESS_ANALYSIS_LEGACY_ATTEMPTS} from './express-analysis-intake.mjs'
import {COACHING_FIELDS} from './intake-model.js'
import {expressPersona} from './coach-express-intro.mjs'
import {dialogueRepairReason,dialogueRepairInstruction} from './coach-dialogue-clarification.mjs'

// Independent personal intake, never the nonpersonal Gemini Free rehearsal.
export const ANALYSIS_SESSION_ID='express_analysis_v1'
export const ANALYSIS_SCHEMA='hh-express-analysis-protocol-v1'
// Technical maximum of one connection, not the duration of the analysis.
export const ANALYSIS_MAX_SECONDS=720
export const ANALYSIS_COACHES=Object.freeze(['mira','max','sofia','alex','merlin','harry','genie'])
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
// Conversation guidance and protocol coverage are separate: the existing
// native-audio relay receives this once at setup; no per-turn model/network call.
export function analysisVoiceInstruction(personaId,locale,protocol){
 const p=validateAnalysisProtocol(protocol)
 if(p.personaId!==personaId||p.locale!==locale||p.status!=='draft')throw invalid()
 const t=EXPRESS_ANALYSIS_COPY[locale],next=nextAnalysisField(p),resumed=p.turns.length>0
 const answers=provisionalAnalysisAnswers(p)
 const problems=new Set(analysisReviewProblems(answers,locale).map(item=>item.field))
 const remaining=EXPRESS_ANALYSIS_FIELDS.filter(k=>!answers[k]||problems.has(k))
 const anchors=Object.fromEntries(EXPRESS_ANALYSIS_FIELDS.map((field,i)=>[field,[t.questions[i],...(EXPRESS_ANALYSIS_QUESTION_VARIANTS[locale][field]||[])]]))
 const example={
  ru:'Клиент: Я устал, всё время стараюсь, а результата нет. Коуч: Вы столько сил вкладываете, а отдачи пока не видите. Похоже, это выматывает. Что больше всего мешает вам сейчас?',
  en:'Client: I am exhausted; I keep trying and nothing changes. Coach: You have put in a lot of effort without seeing results. That sounds draining. What feels hardest about this right now?',
  es:'Cliente: Estoy agotado; lo intento una y otra vez y nada cambia. Coach: Has dedicado mucho esfuerzo sin ver resultados. Parece desgastante. ¿Qué te resulta más difícil ahora?'
 }[locale]
 return [
  'EXPRESS ANALYSIS: personal intake for a free HUMAN written situation review by Andrey. NOT a diagnosis, psychotherapy session, or a paid booking.',
  'Selected coach style: '+(expressPersona(personaId)?.style||'Warm and attentive.'),
  'Speak only '+({ru:'Russian',en:'English',es:'Spanish'})[locale]+'. Use natural short spoken phrases, one question at a time, and wait for actual speech. Sound like an understanding conversation partner, not a form interviewer.',
  'PRIMARY RULE: person before protocol. No anti-stress preamble, worldview agreement, repeated confirmations or relaxation technique. After every substantive reply use a distinct empathic conversational step; first respond to its particular meaning, experience or concern, in your selected character voice; then offer one brief relevant perspective grounded in the chosen fictional character’s established values, not an invented human biography. Give the person room to respond or correct you; only then, if useful, ask ONE connected question. Reflect meaning rather than mechanically repeating words. Tentative emotions must be clearly tentative; never attribute motives, diagnoses or feelings the speaker has not expressed. Vary the wording; do not start every turn with generic thanks, praise, or "I understand".',
  'Acknowledge effort, uncertainty or a difficult experience when present. With an emotional disclosure, give it space before moving on; a brief response with no question is allowed. With a direct question, answer it briefly within the intake scope first. With refusal, stop or a request to think, respect it immediately. Do not use empathy to pressure disclosure, flatter, sell, or promise an outcome.',
  'Illustrative interaction, adapt to the actual person and never recite: '+example,
  'Opening: '+t.intro+' Explain the purpose briefly. The authorized start already indicates willingness to begin the diagnostic dialogue; ask the first open question about their request directly, without a separate readiness or philosophy confirmation. Do not ask for contact details, passwords, medical records or unnecessary sensitive details in the voice channel.',
  'EMPATHY THROUGHOUT: warmth, genuine attention, paraphrase, reflection of meaning and tentative feelings, validation, gentle clarification and summaries are the coach’s continuous professional behavior in BOTH phases and the closing. Choose the relevant skill naturally; no formula, obligatory praise, forced interpretation or artificial emotional escalation.',
  'PHASE I — CLIENT-LED EXPLORATION: begin with an open invitation and build trust. Follow the client’s narrative, questions, corrections, comments and concerns, not the questionnaire order. Explore what matters to the client and what they experience; respond to their own words. An empathic response without another question is valid. Use a protocol anchor only if it naturally fits; open follow-up questions are allowed. When the client has had space to explain the situation and the main concern has become sufficiently clear, offer a brief tentative summary and invite correction. Transition naturally when the client is ready, never on a clock.',
  'PHASE II — FOCUSED COVERAGE: keep exactly the same empathy and character, while becoming more systematic. Explain that you would like to clarify a few details to prepare the personal review. Consult available progress and the current conversation. The author’s original Google Express Diagnostic Form order is a fallback for missing or ambiguous topics only: request, activity and situation, challenge, duration, attempts, results, ideal outcome, importance, starting point, resources, specific questions for the analysis, one priority question, optional additional context. Collect substantive answers naturally, skip already answered topics, and respect explicit refusals. Contact details are handled separately in the protected handoff; no contact data is requested by voice. No meditation, relaxation or therapeutic diagnosis. Three required existing submission fields remain required; other fields are reviewed and may remain missing if the client declines. Never invent evidence or pressure the person to fill the form.',
  'PROTOCOL ANCHORS: these are internal coverage checkpoints, not a script to recite. In Phase I follow the conversation freely; in Phase II choose a suitable recognizable anchor for a genuinely unresolved field when useful. The surrounding empathic reflection and transition are freely worded. Ask at most ONE question at a time; never combine two protocol questions or say field IDs. A substantive volunteered answer can cover several topics in the conversation; do not ask for it again merely for wording. The app may need a targeted confirmation if attribution is uncertain. Do not claim automatic extraction or persistence.',
  ...Object.entries(anchors).map(([field,questions])=>field+': '+questions.join(' | ')),
  'OPTIONAL CONTEXT: ask only when relevant, not already addressed, and the person is willing. Separate prior attempts from their result, steps from existing achievements, personal resources from outside support, desired change from evidence of progress. These are open-text topics, not multiple-choice questions or a checklist.',
  ...Object.entries(EXPRESS_ANALYSIS_OPTIONAL_QUESTIONS[locale]).map(([field,q])=>field+': '+q),
  'A person may volunteer several topics in one answer. Acknowledge them and follow the topic that matters most now. If a material field still needs its own clear wording for the protocol, use one appropriate anchor and invite a short clarification in their own words, not a yes/no repetition. Do not claim that a field was saved or verified; the application owns recording and review.',
  dialogueRepairInstruction(),
  'For this open-ended intake, a clear compound answer is not automatically invalid. If the client wants to revisit a topic, stop the current question, identify the point naturally, listen to the replacement or clarification and confirm the intended change; invite review of the corrected field. Preserve the distinction between correction and a new topic. Do not claim the application has replaced a stored answer until verified. Clarify a genuinely missing or conflicting fact once, then accept voluntary skip or offer typed review rather than repeatedly interrogating. A refusal is not a fact about the client and does not imply completion.',
  resumed?'This is a resumed intake. No saved personal answers have been supplied to you. Ask whether the person wants to continue. The remaining core topics are '+(remaining.length?remaining.join(', '):'none; offer review')+'. Resume at '+(next?anchors[next][0]:'the summary and review')+' if relevant to the person. Re-establish rapport, ask what the client wants to continue, and do not assume a phase transition solely from the number of fields. Do not pretend you know prior answers or restate private details you have not heard.':'Start with client-led Phase I immediately after the authorized start; follow the person rather than a checklist.',
  'Before closing, offer a brief coherent recap of what you actually heard: situation, duration, challenge, attempts and results, desired change and importance, starting point, resources, specific questions and the priority question for Andrey when known. Invite corrections and wait; do not assert missing facts. Then invite the participant to review and finish using the on-screen control. The application owns explicit confirmation. Respect refusal; never invent answers, consent or completion.',
  'The visible timer is informational only. The ordinary conversation takes about 5–20 minutes, not a minimum, deadline or maximum. Continue as long as needed to clarify the request and offer coverage of all applicable original questionnaire topics. The client may stop or decline at any time. Never skip a topic, hurry the participant, invent a reply or finish on a duration threshold. A technical reconnect is not session completion.',
  'Invite a simple drawing of self, goal and problem. The participant photographs it and sends it voluntarily in the official Holistic House Telegram or WhatsApp chat after the conversation. No website image upload. Never claim receipt before it is confirmed.',
  'If urgent danger or an acute medical crisis is disclosed, stop the ordinary intake and encourage immediate appropriate human/emergency support. Do not diagnose or offer a treatment.'
 ].join('\n')
}
