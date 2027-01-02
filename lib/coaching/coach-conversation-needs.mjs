/**
 * Explicit conversation-delivery preferences only.
 *
 * Pure and local: no inference, evidence, consent, protocol advancement,
 * persistence, provider call or transcription of client words in the result.
 * Callers own safety and all authorization. Only user speech may update this.
 */
export const COACH_CONVERSATION_NEEDS_VERSION='hh-coach-conversation-needs-v1'
export const COACH_CONVERSATION_NEEDS_INSTRUCTION='EXPLICIT CONVERSATION NEEDS: respect an actual request to just listen, avoid advice, or ask no questions. Acknowledge the request briefly and warmly, then offer a concise grounded reflection or listening space without a follow-up question when questions are declined. Do not turn the request into a field answer, agreement, consent, readiness, reviewed result or completed checkpoint. Keep any unanswered checkpoint open without repeating or repairing its question while the boundary applies. Retain the boundary across ordinary conversation and reconnection; only a later explicit human invitation changes it. A request for questions does not also request advice, and a request for advice does not also invite questions. Repair a misunderstanding before returning to the roadmap; do not guess what the speaker meant or demand a correction. These preferences do not bypass safety, a stop, privacy, mandatory consent, the existing time budget or required closing. A question boundary alone does not revoke existing exercise permission; it never supplies missing permission. Keep the authorized privacy scope and never solicit details outside it.'
const MAX_MESSAGE_CHARS=3000
const normalize=value=>value.normalize('NFKC').toLowerCase()
  .replace(/[’‘]/gu,"'").replace(/ё/gu,'е')
  .replace(/[áàâä]/gu,'a').replace(/[éèêë]/gu,'e')
  .replace(/[íìîï]/gu,'i').replace(/[óòôö]/gu,'o')
  .replace(/[úùûü]/gu,'u').replace(/\s+/gu,' ').trim()
const pattern=parts=>new RegExp(parts.join('|'),'u')
const wordEnd='(?=$|[\\s,.:;!?])'
// Preserve contractions; remove actual quoted/code examples before matching.
function withoutQuotes(value){
  return value.replace(/\x60{3}[\s\S]*?\x60{3}/gu,' ')
    .replace(/\x60[^\x60]*\x60/gu,' ')
    .replace(/"[^"]*"|«[^»]*»|“[^”]*”|‘[^’]*’/gu,' ')
    .replace(/(^|[\s(:])'[^'\n]+'(?=$|[\s).,!?:;])/gu,' ')
}
// Ignore reported/conditional commands. "If possible" / "Если можно" remain
// real requests. Separate later sentences can still make a current request.
const notCurrent=pattern([
  '^(?:(?:например|допустим|предположим|представим|гипотетически)(?=$|[\\s,:])|(?:а\\s+|и\\s+)?если\\s+(?:бы|я|ты|вы|он|она|кто-то)(?=\\s))',
  '^(?:мне\\s+(?:сказали|говорили|сказал[аи]?|посоветовали)|(?:(?:мой|моя|мои|наш|наша)\\s+)?(?:мама|мать|папа|отец|подруга|друг|начальник|начальница|коллега|клиент|пациент|он|она|они)(?=\\s)[^.!?;]{0,70}\\s(?:сказал[аи]?|говорит|говорят|просит|просят|попросил[аи]?))',
  '^(?:я\\s+(?:сказал[аи]?|говорил[аи]?|попросил[аи]?)\\s+(?:ему|ей|им|маме|папе|другу|подруге|коллеге|партнеру|мужу|жене))',
  '^(?:я\\s+не\\s+(?:говорю|говорил[аи]?|сказал[аи]?|думаю|считаю)(?=\\s|,)|я\\s+не\\s+прошу\\s*,?\\s*(?:что|чтобы)(?=\\s))',
  '^(?:(?:what\\s+|and\\s+)?if\\s+(?:i|we|you|someone|they|he|she)\\b|suppose\\b|imagine\\b|hypothetically\\b|for example\\b)',
  '^(?:(?:my\\s+)?(?:mother|father|friend|partner|colleague|client|patient|boss|he|she|they)\\b[^.!?;]{0,70}\\b(?:said|says|asked|asks|told|tells)|i\\s+(?:told|said to|asked)\\s+(?:him|her|them|my\\b))',
  '^(?:i(?:\\s+am|\\x27m)?\\s+not\\s+(?:saying|claiming)\\b|i(?:\\s+am|\\x27m)?\\s+not\\s+asking\\s+(?:that|you)\\b|i\\s+(?:did not|didn\\x27t)\\s+say\\b|i\\s+(?:did not|didn\\x27t)\\s+ask\\s+(?:that|you)\\b)',
  '^(?:(?:y\\s+)?si\\s+(?:yo|alguien|dijera|te dijera|pidiera)\\b|supongamos\\b|imagina\\b|por ejemplo\\b|hipoteticamente\\b)',
  '^(?:(?:mi\\s+)?(?:madre|padre|amigo|amiga|pareja|colega|cliente|jefe|ella|el|ellos)\\b[^.!?;]{0,70}\\b(?:dijo|dice|pidio|pide)|me\\s+(?:dijeron|dijo|pidieron|pidio))',
  '^(?:no\\s+(?:digo|dije|he dicho|estoy diciendo)\\b|no\\s+(?:pido|estoy pidiendo)\\s+que\\b)',
])
const listen=pattern([
  '(?:^|[\\s,])(?:просто\\s+)?выслушай(?:те)?(?:\\s+меня)?'+wordEnd,
  '(?:^|[\\s,])(?:просто\\s+(?:по)?слушай(?:те)?(?:\\s+меня)?|(?:по)?слушай(?:те)?\\s+меня)'+wordEnd,
  '(?:можешь|можете)\\s+(?:просто\\s+)?(?:меня\\s+)?(?:выслушать|послушать)(?:\\s+меня)?'+wordEnd,
  '(?:мне\\s+(?:важно|нужно)|я\\s+хочу)\\s*,?\\s*чтобы\\s+(?:ты|вы)\\s+(?:просто\\s+)?(?:выслушал[аи]?|выслушали|слушал[аи]?|слушали)(?:\\s+меня)?'+wordEnd,
  '(?:я\\s+(?:хочу|хотел(?:а)?\\s+бы)|мне\\s+(?:(?:сейчас|просто)\\s+)*(?:нужно|важно|хочется))\\s*,?\\s*чтобы\\s+меня\\s+(?:просто\\s+)?(?:выслушали|послушали)'+wordEnd,
  '(?:^|[\\s,])(?:я\\s+)?(?:просто\\s+)?хочу\\s+(?:сейчас\\s+|просто\\s+|только\\s+)*(?:выговориться|поговорить без советов)'+wordEnd,
  '(?:мне\\s+(?:сейчас\\s+|просто\\s+|только\\s+)*(?:нужно|хочется)\\s+выговориться|можно\\s+(?:мне\\s+)?(?:просто\\s+)?выговориться)'+wordEnd,
  'мне\\s+(?:сейчас\\s+|просто\\s+|только\\s+)*нужна\\s+(?:эмоциональная\\s+)?поддержка\\s*,?\\s*(?:а не|вместо)\\s+(?:решени[ея]|совет(?:ы|ов)?)'+wordEnd,
  '(?:^|[\\s,])(?:просто\\s+)?побуд(?:ь|ьте)\\s+со мной'+wordEnd,
  '\\b(?:just listen(?: to me)?|hear me out|(?:i\\s+(?:just\\s+)?want|i(?:\\x27d| would) like)\\s+to\\s+(?:just\\s+)?vent|(?:can|could|may) i\\s+(?:just\\s+)?vent)\\b',
  '\\bi\\s+(?:just\\s+)?need\\s+(?:some\\s+)?support\\s*,?\\s*(?:not|rather than|instead of)\\s+(?:a\\s+)?(?:solution|solutions|advice)\\b',
  '\\b(?:just\\s+be\\s+with\\s+me|i\\s+(?:just\\s+)?need\\s+you\\s+to\\s+listen)\\b',
  '\\b(?:solo\\s+escuchame|simplemente\\s+escuchame|quiero\\s+(?:solo\\s+)?desahogarme|necesito\\s+desahogarme|puedo\\s+(?:solo\\s+)?desahogarme|puedes\\s+(?:solo\\s+)?escucharme|solo necesito que me escuches)\\b',
  '^(?:(?:por favor),?\\s+)?(?:solo|simplemente)\\s+escucha(?:,?\\s+por favor)?$',
  '\\bnecesito\\s+(?:solo\\s+)?apoyo\\s*,?\\s*(?:no|en lugar de)\\s+(?:soluciones|consejos)\\b',
])
const negatedListen=pattern([
  '(?:не\\s+(?:хочу|прошу|нужно|надо)[^,.;!?]{0,45}(?:выслуш|слуш|выговор|побуд)|не\\s+(?:выслушай|послушай|слушай|побудь))',
  '\\b(?:i\\s+(?:do not|don\\x27t)\\s+(?:want|need)[^,.;!?]{0,45}(?:listen|vent|be with)|(?:do not|don\\x27t)\\s+(?:just\\s+)?listen|not asking[^,.;!?]{0,35}(?:listen|vent))\\b',
  '\\b(?:no\\s+(?:quiero|necesito)[^,.;!?]{0,35}(?:escuch[a-z]*|desahog[a-z]*)|no\\s+(?:me\\s+)?escuches)\\b',
])
const blockAdvice=pattern([
  '(?:без\\s+(?:непрошеных\\s+)?советов|никаких\\s+советов|не\\s+(?:хочу|надо|нужно|прошу)(?:\\s+мне)?\\s+совет(?:а|ов)?|не\\s+(?:давай(?:те)?|дай(?:те)?|предлагай(?:те)?)(?:\\s+мне)?\\s+совет|не\\s+советуй(?:те)?|не\\s+предлагай(?:те)?\\s+упражнен)',
  '\\b(?:no advice|without advice|(?:do not|don\\x27t)\\s+(?:advise me|(?:give|offer|suggest)(?:\\s+me)?\\s+(?:any\\s+)?advice|suggest exercises)|i\\s+(?:do not|don\\x27t)\\s+(?:want|need)\\s+(?:any\\s+)?advice|(?:i(?:\\x27m| am)\\s+)?not\\s+(?:looking|asking)\\s+for\\s+advice)\\b',
  '\\b(?:sin consejos|no\\s+(?:quiero|necesito)\\s+(?:mas\\s+)?consejos|no me\\s+(?:des consejos|aconsejes)|no quiero que me des consejos)\\b',
])
const blockQuestions=pattern([
  '(?:без\\s+(?:новых\\s+|дополнительных\\s+)?вопросов|никаких\\s+вопросов|не\\s+(?:надо|нужно|хочу)\\s+(?:сейчас\\s+)?вопросов|не\\s+задавай(?:те)?\\s+(?:(?:мне|сейчас|больше|пока|новых)\\s+)*вопрос(?:ы|ов)|не\\s+спрашивай(?:те)?(?:\\s+меня)?(?:\\s+сейчас)?(?=$|[,.!?;]))',
  '(?:не\\s+(?:хочу|надо|нужно)\\s*,?\\s*чтобы\\s+(?:ты|вы)\\s+(?:мне\\s+)?(?:задавал[аи]?|задавали)\\s+вопросы)',
  '\\b(?:no\\s+(?:more\\s+)?questions|without questions|(?:do not|don\\x27t)\\s+ask(?: me)?\\s+(?:any\\s+|more\\s+)?questions|stop\\s+asking(?: me)?\\s+questions|i\\s+(?:do not|don\\x27t)\\s+want\\s+(?:any\\s+)?questions)\\b',
  '\\bi\\s+(?:do not|don\\x27t)\\s+want\\s+you\\s+to\\s+ask(?: me)?\\s+(?:any\\s+)?questions\\b',
  '\\b(?:sin preguntas|no\\s+(?:quiero|necesito)\\s+(?:mas\\s+)?preguntas|no(?:\\s+me)?\\s+hagas\\s+(?:mas\\s+)?preguntas|deja de hacerme preguntas)\\b',
])
// Topic-specific avoidance is not silently promoted to a global question ban.
const scopedQuestionBoundary=/(?:вопрос(?:ы|ов)\s+(?:о|об|про)\s|questions\s+(?:about|on)\s|preguntas\s+sobre\s)/u
const negatedQuestionBlock=/\b(?:do not|don't)\s+stop\s+asking(?: me)?\s+questions\b/u
const inviteAdvice=pattern([
  '(?:^|[\\s,])(?:дай(?:те)?(?:\\s+мне)?\\s+(?:конкретный\\s+)?совет|можно\\s+(?:мне\\s+)?(?:(?:твой|ваш)\\s+)?совет|посоветуй(?:те)?|что\\s+(?:мне\\s+)?делать|что\\s+(?:ты\\s+|вы\\s+)?(?:советуешь|советуете|посоветуешь|посоветуете|порекомендуешь|порекомендуете)|(?:теперь\\s+)?(?:можешь|можете)\\s+(?:мне\\s+)?советовать)'+wordEnd,
  '(?:я\\s+(?:теперь\\s+)?хочу\\s+(?:твой\\s+|ваш\\s+)?совет|мне\\s+(?:теперь\\s+)?нужен\\s+(?:твой\\s+|ваш\\s+)?совет)'+wordEnd,
  '\\b(?:give me\\s+(?:some\\s+)?advice|i\\s+(?:now\\s+)?want\\s+(?:your\\s+)?advice|i(?:\\x27d| would)\\s+like\\s+your\\s+advice|what\\s+(?:should i do|do you recommend)|please advise(?: me)?|you\\s+(?:can|may)\\s+(?:give|offer)\\s+(?:me\\s+)?advice)\\b',
  '\\b(?:dame\\s+(?:un\\s+)?consejo|quiero\\s+(?:tu\\s+)?consejo(?:s)?|que\\s+(?:me recomiendas|debo hacer)|(?:ya\\s+)?puedes\\s+aconsejarme)\\b',
])
const inviteQuestions=pattern([
  '(?:^|[\\s,])(?:(?:теперь\\s+)?(?:можешь|можете|можно)\\s+(?:снова\\s+)?(?:задавать(?:\\s+мне)?\\s+вопросы|спрашивать(?:\\s+меня)?)|задай(?:те)?(?:\\s+мне)?\\s+(?:вопрос|несколько вопросов))'+wordEnd,
  '(?:^|[\\s,])(?:(?:теперь\\s+)?можно\\s+вопросы|давайте\\s+(?:теперь\\s+)?вопросы)'+wordEnd,
  '\\b(?:(?:you\\s+(?:can|may)|feel free to)\\s+(?:ask(?:\\s+me)?\\s+(?:questions|a question))|ask me\\s+(?:a question|questions))\\b',
  '\\b(?:(?:ya\\s+)?puedes\\s+(?:preguntarme|hacerme preguntas)|hazme\\s+(?:una pregunta|preguntas)|preguntame)\\b',
])
const negatedAdviceInvitation=pattern([
  '(?:не\\s+(?:прошу|хочу|нужно|надо)[^,.;!?]{0,65}совет|не\\s+(?:дай(?:те)?|посоветуй(?:те)?|можешь|можете|можно))',
  '\\b(?:(?:do not|don\\x27t)\\s+(?:give|offer|advise)|i\\s+(?:do not|don\\x27t)\\s+(?:want|need)[^,.;!?]{0,55}advice|not asking[^,.;!?]{0,55}advice)\\b',
  '\\b(?:no\\s+(?:quiero|necesito|puedes)[^,.;!?]{0,55}(?:consejo|aconsej)|no me\\s+(?:des|aconsejes))',
])
const negatedQuestionInvitation=pattern([
  '(?:не\\s+(?:прошу|хочу|нужно|надо)[^,.;!?]{0,65}(?:спраш|вопрос)|не\\s+(?:давай(?:те)?|задай(?:те)?|можешь|можете|можно))',
  '\\b(?:(?:do not|don\\x27t)\\s+ask|i\\s+(?:do not|don\\x27t)\\s+(?:want|need)[^,.;!?]{0,55}(?:ask|question)|not asking[^,.;!?]{0,55}(?:ask|question))',
  '\\b(?:no\\s+(?:quiero|necesito|puedes)[^,.;!?]{0,55}pregunt|no me\\s+(?:hagas|preguntes))',
])
// Explicit second-person misunderstandings in natural RU/ES word order.
// Shared with contactRepair so contact-only repair does not reset prior facts.
const directMisunderstanding=[
  '^(?:(?:нет|но|кажется|мне кажется),?\\s+)?(?:ты|вы)\\s+(?:(?:опять|снова)\\s+)?(?:меня\\s+(?:(?:опять|снова)\\s+)?(?:неправильно|неверно)\\s+(?:понял[аи]?|поняли|понимаешь|понимаете)|(?:неправильно|неверно)\\s+(?:понял[аи]?|поняли|понимаешь|понимаете)\\s+меня)'+wordEnd,
  '^(?:(?:no|pero|creo que),?\\s+)?(?:tu\\s+)?me\\s+(?:entendiste|has\\s+entendido)\\s+mal'+wordEnd,
]
const repair=pattern([
  ...directMisunderstanding,
  '(?:ты|вы)\\s+(?:(?:опять|снова|кажется)\\s+)?меня\\s+не\\s+(?:слышишь|слышите|понимаешь|понимаете|понял[аи]?|поняли)'+wordEnd,
  '(?:ты|вы)\\s+(?:(?:опять|снова)\\s+)?не\\s+(?:слышишь|слышите|понимаешь|понимаете|понял[аи]?|поняли)\\s+меня'+wordEnd,
  '(?:я\\s+(?:имел|имела)\\s+в\\s+виду\\s+другое|нет\\s*,\\s*(?:не так|это не то))'+wordEnd,
  '\\b(?:you(?:\\s+are|\\x27re)\\s+not\\s+(?:really\\s+)?(?:listening|hearing me|understanding me)|you\\s+misunderstood\\s+(?:me|my point)|that(?:\\s+is|\\x27s)\\s+not\\s+what\\s+i\\s+meant)\\b',
  '\\b(?:no\\s+me\\s+(?:estas|esta)\\s+(?:escuchando|entendiendo)|no me\\s+(?:entiendes|entendiste|has entendido)|eso\\s+no\\s+es\\s+lo\\s+que\\s+queria\\s+decir)\\b',
])
function currentSegments(message){
  if(typeof message!=='string'||!message.trim()||message.length>MAX_MESSAGE_CHARS)return []
  const cleaned=normalize(withoutQuotes(message))
  return cleaned.split(/[.!?;]+/u).map(x=>x.trim().replace(/^[¿¡]\s*/u,''))
    .filter(x=>x&&!notCurrent.test(x.replace(/^(?:сегодня|вчера|раньше|недавно|тогда|today|yesterday|earlier|hoy|ayer|antes)\s*,?\s+/u,'')))
}
// Contact complaints ask for repair without retracting the client's topic.
// Factual corrections around these phrases remain visible to the caller's
// correction matcher; quoted/reported/conditional speech is never inspected.
const contactRepair=pattern([
  ...directMisunderstanding,
  '(?:ты|вы)\\s+(?:(?:опять|снова|кажется)\\s+)?меня\\s+не\\s+(?:слышишь|слышите|понимаешь|понимаете|понял[аи]?|поняли)'+wordEnd,
  '(?:ты|вы)\\s+(?:(?:опять|снова)\\s+)?не\\s+(?:слышишь|слышите|понимаешь|понимаете|понял[аи]?|поняли)\\s+меня'+wordEnd,
  '\\b(?:you(?:\\s+are|\\x27re)\\s+not\\s+(?:really\\s+)?(?:listening|hearing me|understanding me)|you\\s+misunderstood\\s+(?:me|my point))\\b',
  '\\b(?:no\\s+me\\s+(?:estas|esta)\\s+(?:escuchando|entendiendo)|no me\\s+(?:entiendes|entendiste|has entendido))\\b',
])
/** Scope a lexical hint to the same current, unquoted user speech as needs.
 * Only a boolean leaves this helper. No transcript/evidence is returned. */
export function currentCoachConversationMatch(message,matcher,{withoutContactRepair=false}={}){
  if(!(matcher instanceof RegExp))return false
  const safeMatcher=new RegExp(matcher.source,matcher.flags.replace(/[gy]/gu,''))
  const removeContact=new RegExp(contactRepair.source,'gu')
  return currentSegments(message).some(part=>safeMatcher.test(
    withoutContactRepair?part.replace(removeContact,' '):part))
}
/** A present explicit advice request is a response act, not method consent. */
export function currentCoachAdviceRequest(message){
  const parts=currentSegments(message)
  if(parts.some(x=>listen.test(x)&&!negatedListen.test(x))||parts.some(x=>blockAdvice.test(x)))return false
  return parts.some(x=>inviteAdvice.test(x)&&!negatedAdviceInvitation.test(x))
}
function previousNeeds(value){
  const listeningRequested=value?.listeningRequested===true
  return {noAdvice:value?.noAdvice===true||listeningRequested,
    noQuestions:value?.noQuestions===true||listeningRequested,
    listeningRequested,repairRequested:false}
}
export function advanceCoachConversationNeeds(previous,message){
  const next=previousNeeds(previous)
  const parts=currentSegments(message)
  // A prohibition wins over a conflicting invitation in the same utterance.
  // A later, unambiguous user utterance can release either boundary separately.
  const listenNow=parts.some(x=>listen.test(x)&&!negatedListen.test(x))
  const adviceBlocked=parts.some(x=>blockAdvice.test(x))
  const questionsBlocked=parts.some(x=>blockQuestions.test(x)&&!scopedQuestionBoundary.test(x)&&!negatedQuestionBlock.test(x))
  const adviceInvited=parts.some(x=>inviteAdvice.test(x)&&!negatedAdviceInvitation.test(x))
  const questionsInvited=parts.some(x=>inviteQuestions.test(x)&&!negatedQuestionInvitation.test(x))
  if(listenNow){
    next.listeningRequested=true;next.noAdvice=true;next.noQuestions=true
  }else{
    if(adviceBlocked)next.noAdvice=true
    else if(adviceInvited){next.noAdvice=false;next.listeningRequested=false}
    if(questionsBlocked)next.noQuestions=true
    else if(questionsInvited){next.noQuestions=false;next.listeningRequested=false}
  }
  next.repairRequested=parts.some(x=>repair.test(x))
  return Object.freeze(next)
}
export function readCoachConversationNeeds({turns=[],message='',initial}={}){
  let state=previousNeeds(initial)
  if(Array.isArray(turns))for(const row of turns){
    if(row?.role!=='user')continue
    const words=typeof row.content==='string'?row.content:typeof row.text==='string'?row.text:null
    if(words!==null)state=advanceCoachConversationNeeds(state,words)
  }
  // Reset transient repair even when there is no current text.
  return advanceCoachConversationNeeds(state,message)
}
