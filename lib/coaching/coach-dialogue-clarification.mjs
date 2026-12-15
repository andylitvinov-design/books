// Dialogue repair is guidance, never evidence or consent. No raw client
// transcription, inferred symptom, private fact or user-provided instruction
// is included in the returned application control cue.
const normalize=value=>typeof value==='string'?value.normalize('NFKC').toLowerCase().replace(/[’]/gu,"'").replace(/\s+/gu,' ').trim():''
const bare=value=>normalize(value).replace(/[.!…]+$/gu,'').trim()
const fixed={
 stop:/^(?:стоп|останови(?:те)?(?: практику| сессию)?|прекрати(?:те)?(?: практику| сессию)?|хватит|не продолжай(?:те)?|stop(?: the (?:practice|session))?|please stop|enough|don't continue|detente|para(?: la práctica| la sesión)?|basta|no continúes)$/iu,
 repeat:/^(?:не расслышал[аи]?|не слышно|(?:я )?не (?:совсем )?понял[аи]?(?: вопрос)?|(?:я )?не (?:совсем )?понимаю(?: вопрос)?|мне (?:не совсем понятно|непонятно)|повтори(?:те)?(?: вопрос)?(?: пожалуйста)?|пожалуйста повторите|ещ[её] раз|что вы сказали|что ты сказал[аи]?|что вы имеете в виду|это как|как это|в смысле|как это понимать|i (?:didn't|did not|can't) hear(?: you)?|i (?:don't|do not|didn't|did not) understand(?: the question)?|what do you mean|how so|what does that mean|what did you say|(?:please )?repeat(?: the question| that| it)?|say that again|no (?:oí|escuché|entendí|entiendo)(?: la pregunta)?|repite(?: la pregunta)?|otra vez|qué quieres decir)[?¿？]*$/iu,
 uncertain:/^(?:не знаю(?: пока)?|пока не знаю|не уверен[а]?(?: пока)?|не совсем уверен[а]?|мне трудно сказать|сложно сказать|трудно сказать|затрудняюсь ответить|может быть|наверное|возможно|не определил(?:ся|ась)|not sure(?: yet)?|i(?:'m| am) not sure(?: yet)?|i (?:don't|do not) know(?: yet)?|hard to say|i can't say|maybe|perhaps|no sé(?: todavía)?|no estoy segur[oa]|es difícil decir|quizás|tal vez)$/iu,
 filler:/^(?:э+|эм+|м+|хм+|ну+|мм+|uh+|um+|hmm+|erm+|eh+|em+|mmm+)$/iu,
 vague:/^(?:нормально|как обычно|всякое|что угодно|всё равно|неважно|в целом|по-разному|обычно|fine|as usual|whatever|anything|doesn't matter|sort of|normal|lo de siempre|me da igual|cualquiera|más o menos)$/iu,
 correction:/^(?:нет[,\s]+(?:не так|не совсем так|не это)|я (?:не это имел[а]? в виду|хотел[а]? сказать другое)|я имел[а]? в виду другое|неправильно поняли|no[,\s]+(?:not that|that's not what i meant)|that's not what i meant|i meant something else|me refería a otra cosa|no[,\s]+no es eso)$/iu
}
// Narrow literal requests only. Never interpret silence, quotes or uncertain ASR as a pause request.
export function isExplicitReflectionRequest(text){
 const value=bare(text)
 return /^(?:(?:пожалуйста[, ]+)?(?:дай(?:те)?(?: мне)? (?:немного )?подумать|мне нужно (?:немного )?времени(?:,)? (?:чтобы )?подумать|я хочу немного подумать|можно (?:я )?подумаю)(?:, пожалуйста)?|(?:please )?(?:give me (?:a moment|some time) to think|let me think|i need (?:a moment|some time) to think|can i (?:have a moment to think|think for a moment))(?:, please)?|(?:por favor[, ]+)?(?:dame un momento para pensar|déjame pensar|necesito un momento para pensar|¿?puedo pensar un momento)(?:, por favor)?)[?？]?$/iu.test(value)
}
export function dialogueRepairReason({text,rejected=false}={}){
 if(rejected||typeof text!=='string'||!text.trim())return 'recognition'
 const value=bare(text)
 if(fixed.stop.test(value))return 'stop'
 if(isExplicitReflectionRequest(text))return 'uncertain'
 if(fixed.repeat.test(value.replace(/,\s*/gu,' ')))return 'repeat'
 if(fixed.correction.test(value))return 'correction'
 if(fixed.uncertain.test(value))return 'uncertain'
 if(fixed.filler.test(value)||!/[\p{L}\p{N}]/u.test(value))return 'recognition'
 if(fixed.vague.test(value))return 'vague'
 if(/^(?:да|нет|yes|no|sí)(?:[\s,;—-]+)(?:но|but|pero)(?:\s|$)/iu.test(value)||/\s(?:или|либо|or|o)\s/iu.test(value))return 'multiple'
 if(/[?？¿]/u.test(value)||/^[«“"„']/u.test(value))return 'question'
 return 'other'
}
// Only concrete, action-oriented slots require more than an explicit vague
// placeholder. A short feeling or a neutral preference can be a valid answer.
// This is a conservative live check, never an inference about the person.
const detailFields=new Set(['goal','G1.goal_statement','success','G1.success_criterion','horizon','G1.horizon','timing','G1.action_due','next','G1.action','plan','experiment','decision_rule','controls_metrics','transition_plan','target_structure','accountability_people','launch_review'])
const detailPlaceholders=/^(?:лучше|хорошо|нормально|как-нибудь|когда-нибудь|потом|что-нибудь|что-то|всё|все|как обычно|по-разному|неважно|better|good|fine|somehow|someday|later|something|anything|everything|as usual|whatever|it depends|mejor|bien|normal|algún día|luego|algo|cualquier cosa|todo|como siempre|depende)$/iu
export function protocolFieldNeedsDetail(fieldId,text){
 return detailFields.has(fieldId)&&detailPlaceholders.test(bare(text))
}
// Call this AFTER the field validator has found a problem. Do not treat
// ordinary short or compound speech as an error in every kind of field.
export function protocolFieldRepairReason({text,rejected=false,mismatch=false,formatMismatch=false,incomplete=false,neutralChoice=false}={}){
 const reason=dialogueRepairReason({text,rejected})
 if(['stop','recognition','repeat','correction','uncertain','multiple','question'].includes(reason))return reason
 // Neutral preference mismatch is not a numerical/structural format error.
 // Preserve the conversational reason so the acknowledgment fits the reply.
 if(neutralChoice&&(reason==='vague'||reason==='other'))return reason
 if(formatMismatch)return 'format'
 if(mismatch)return 'mismatch'
 if(incomplete||reason==='vague')return 'insufficient'
 return 'insufficient'
}
// Only unambiguous speech-repair phrases are vetoed globally; "or", "fine",
// and other context-dependent expressions remain for the actual field validator.
export function isDialogueRepairControl(text){
 const reason=dialogueRepairReason({text})
 return ['repeat','stop','correction'].includes(reason)
}
export function isDialogueRepairUncertain(text){
 const reason=dialogueRepairReason({text})
 return ['uncertain','recognition'].includes(reason)
}
const introductions={
 ru:{
  recognition:'Мне не удалось расслышать последнюю фразу.',
  repeat:'Конечно, уточню вопрос.',
  uncertain:'Можно не знать точного ответа.',
  vague:'Хочу понять, что вам сейчас ближе.',
  multiple:'Хочу уточнить, какой вариант вам подходит.',
  correction:'Спасибо, что уточнили.',
  question:'Попробую сформулировать вопрос яснее.',
  other:'Хочу понять вас точнее.',
  out_of_order:'Уточню ещё один момент.',
  mismatch:'Спасибо. Хочу точнее понять именно этот момент.',
  format:'Хочу уточнить ответ, чтобы не исказить ваш смысл.',
  insufficient:'Хочу чуть лучше понять, что именно вы имеете в виду.'
 },
 en:{
  recognition:'I did not quite catch your answer.',
  repeat:'Of course, I can make the question clearer.',
  uncertain:'It is okay not to know yet.',
  vague:'I want to understand what feels closer to you.',
  multiple:'I want to check which option suits you.',
  correction:'Thank you for clarifying.',
  question:'I can make the question clearer.',
  other:'I want to understand you more accurately.',
  out_of_order:'I want to clarify one more thing.',
  mismatch:'Thank you. I want to understand this particular point more clearly.',
  format:'I want to check the answer without changing what you mean.',
  insufficient:'I would like to understand a little more precisely what you mean.'
 },
 es:{
  recognition:'No alcancé a oír bien tu respuesta.',
  repeat:'Claro, puedo aclarar la pregunta.',
  uncertain:'Está bien no saberlo todavía.',
  vague:'Quiero entender qué te resulta más cercano.',
  multiple:'Quiero aclarar qué opción te conviene.',
  correction:'Gracias por aclararlo.',
  question:'Puedo formular la pregunta de forma más clara.',
  other:'Quiero entenderte mejor.',
  out_of_order:'Quiero aclarar algo más.',
  mismatch:'Gracias. Quiero comprender mejor este punto en particular.',
  format:'Quiero precisar la respuesta sin cambiar lo que quieres decir.',
  insufficient:'Me gustaría comprender un poco mejor a qué te refieres.'
 }
}
export function dialogueRepairPrefix(reason,locale){
 const table=introductions[locale]||introductions.en
 return Object.hasOwn(table,reason)?table[reason]:table.other
}
// The shared prompt is additive. It never authorizes a new provider or
// personal collection and cannot replace the authored question or evidence gate.
export function dialogueRepairInstruction(){
 return 'GENTLE PRECISE CLARIFICATION: distinguish bad hearing or broken transcription from a clear but incomplete, general, contradictory, multiple-choice or uncertain answer. For poor hearing, acknowledge that you did not catch it; do not pretend to understand. For uncertainty, normalize the difficulty without interpreting it as a skip or a yes. For multiple answers, clarify which single option is relevant; for a vague answer, narrow only the current authorized question. For a correction, thank the speaker and verify the corrected answer before changing anything; never silently overwrite a confirmed field. For a request to repeat, rephrase the question, not the client answer. For a question from the speaker, respond briefly if appropriate and then return to the current question. Use a single short respectful acknowledgment, then ONE concrete question in the selected language if needed. A literal request for time to think is not an answer or consent: acknowledge briefly if appropriate, do not ask another question, and wait for actual speech. Do not turn normal reflection into repeated clarification. Never say the client is wrong, confused or unclear, never interrogate, and do not use an aphorism to fill confusion. If the first clarification still yields no usable answer, offer an explicit skip only where permitted or an available typed response; do not loop. If readiness or practice consent is unresolved, do not pressure, start the practice or infer yes; respect a refusal or explicit stop immediately. Never invent missing values or mark a field saved. Keep all privacy, clinical-safety, timebox and evidence rules.'
}
