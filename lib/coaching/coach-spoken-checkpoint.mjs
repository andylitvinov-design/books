// Literal boundary parsing only. Callers retain their own field eligibility,
// source-turn and confirmation checks; this function is never a receipt.
export function literalSpokenCheckpointQuestion(spoken, authoredQuestions){
 if(typeof spoken!=='string'||!Array.isArray(authoredQuestions))return null
 const text=spoken.trim()
 if(!text||text.length>1600)return null
 for(const q of [...new Set(authoredQuestions)].filter(q=>typeof q==='string'&&q.length>0).sort((a,b)=>b.length-a.length)){
  if(!/[?？]$/u.test(q)||(q.match(/[?？]/gu)||[]).length!==1||!text.endsWith(q))continue
  const prefix=text.slice(0,-q.length)
  if(!prefix) return q
  // A completed declarative reflection may precede the question. Never
  // accept multi-question turns, quoted examples, hypothetical prompts or
  // punctuation-free approximations as this type of evidence.
  if(prefix.length>500||!/[.!…]\s+$/u.test(prefix)||/[?？¿«»“”"„:]/u.test(prefix))continue
  if(/(?:\b(?:for example|suppose|imagine|hypothetical|if i asked|not asking|would ask|por ejemplo|imagina|supongamos|hipot[eé]tic|no te pregunto)\b|(?:например|представь|допустим|гипотетич|если бы я спросил|не спрашиваю))/iu.test(prefix))continue
  return q
 }
 return null
}
// A deliberately narrow live advisory matcher. It cannot authorize a value,
// consent, rating or review. The exact registered question must still be heard.
export function matchSpokenTextCheckpoint(row, spoken, authoredQuestions){
 if(row?.kind!=='text'||!row.scenarioVersion||row.requiresConsent||row.requiresSeparateReview||row.archived)return null
 return literalSpokenCheckpointQuestion(spoken,authoredQuestions)
}
