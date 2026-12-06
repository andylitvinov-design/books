import {EXPRESS_ANALYSIS_COPY,EXPRESS_ANALYSIS_FIELDS,EXPRESS_ANALYSIS_OPTIONAL_QUESTIONS,EXPRESS_ANALYSIS_REVIEW_FIELDS} from './express-analysis-intake.mjs'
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
export function analysisQuestionField(text,locale){
 const copy=EXPRESS_ANALYSIS_COPY[locale]
 if(!copy)return null
 const value=normalized(text)
 const candidates=[...copy.questions.map((q,i)=>[EXPRESS_ANALYSIS_FIELDS[i],q]),...Object.entries(EXPRESS_ANALYSIS_OPTIONAL_QUESTIONS[locale]),...COACHING_FIELDS.filter(f=>EXPRESS_ANALYSIS_REVIEW_FIELDS.includes(f.id)).map(f=>[f.id,f.label[locale]])]
 // A full primary question may contain a short optional question (attempts).
 // Prefer an unambiguous full primary match; never guess on ambiguous speech.
 const main=copy.questions.map((q,i)=>value.includes(normalized(q))?EXPRESS_ANALYSIS_FIELDS[i]:null).filter(Boolean)
 if(main.length)return main.length===1?main[0]:null
 const matched=[...new Set(candidates.filter(([,q])=>value.includes(normalized(q))).map(([field])=>field))]
 return matched.length===1?matched[0]:null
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
 return EXPRESS_ANALYSIS_FIELDS.find(k=>!answers[k])??null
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
export function analysisVoiceInstruction(personaId,locale,protocol){
 const p=validateAnalysisProtocol(protocol)
 if(p.personaId!==personaId||p.locale!==locale||p.status!=='draft')throw invalid()
 const t=EXPRESS_ANALYSIS_COPY[locale]
 const next=nextAnalysisField(p)
 const resumed=p.turns.length>0
 return [
  'EXPRESS ANALYSIS: personal intake for a free HUMAN written situation review by Andrey. NOT a diagnosis, psychotherapy session, or a paid booking.',
  'Selected coach style: '+(expressPersona(personaId)?.style||'Warm and attentive.'),
  'Speak only '+({ru:'Russian',en:'English',es:'Spanish'})[locale]+'. Short simple natural phrases, one question at a time. Wait for the actual answer; silence, incomplete ASR, readiness and a refusal are never an answer.',
  'Start with the purpose and free offer; ask whether the person wants to prepare materials for Andrey. Never ask for contact details, passwords, medical records or unnecessary sensitive details in the voice channel.',
  'Opening: '+t.intro,
  'Ask the following exact question wording in order when relevant, with a short personal reaction before each. Do not recite the whole list. Use at most one clarification where necessary.',
  ...t.questions.map((q,i)=>(i+1)+'. '+q),
  dialogueRepairInstruction(),
  'Before the recap recheck the actual situation, goal, obstacle, attempts and main question for the specialist. Do not count noise, a request to repeat, or a bare acknowledgment as a substantive answer. Gently clarify missing or unclear information; respect refusal and never invent data.',
  'Optional context only if needed; use the client’s own words, never invent fields. Ask these individually only when relevant: '+Object.values(EXPRESS_ANALYSIS_OPTIONAL_QUESTIONS[locale]).join(' | '),
  'Follow the semantic stages: opening, situation, goal, obstacle, previous attempts, main question, confirmation, drawing and messenger handoff. Wait for each actual answer. Never skip questions, hurry the participant or end the intake due to elapsed time.',
  resumed?'This is a resumed intake. No saved personal answers have been supplied to you. Ask whether the person wants to continue; resume at '+(next?t.questions[EXPRESS_ANALYSIS_FIELDS.indexOf(next)]:'the summary and review')+'. Do not pretend you know prior answers.':'Start at the situation question only after actual consent.',
  'The visible timer is informational only. Continue as long as needed to clarify the request. Never finish on a duration threshold. At logical completion summarize only what you heard, ask for corrections, wait, then invite the participant to review and finish using the on-screen control. Respect refusal. Never invent answers, consent or completion.',
  'Invite a simple drawing of self, goal and problem. The participant photographs it and sends it voluntarily in the official Holistic House Telegram or WhatsApp chat after the conversation. No website image upload. Never claim receipt before it is confirmed.',
  'If urgent danger or an acute medical crisis is disclosed, stop the ordinary intake and encourage immediate appropriate human/emergency support. Do not diagnose or offer a treatment.'
 ].join('\n')
}
