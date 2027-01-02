// Pure speech-evidence primitives. No model calls, storage or audio transport.
const localeSet=new Set(['ru','en','es'])
// Script compatibility is deliberately not language identification. Preserve
// code-switching, names and acronyms; the caller still validates meaning,
// microphone evidence, consent and any proposed protocol field separately.
export function coachSpeechScriptCompatible(value,locale){
  if(typeof value!=='string'||!localeSet.has(locale))return false
  const words=value.normalize('NFC').match(/[\p{L}\p{M}]+/gu)||[]
  if(!words.length)return true
  const expected=locale==='ru'?/\p{Script=Cyrillic}/u:/\p{Script=Latin}/u
  if(words.some(word=>expected.test(word)))return true
  return words.length<=3&&words.every(word=>/^\p{Lu}[\p{L}\p{M}]*$/u.test(word))
}
// Live captions often omit languageCode. Latin script alone cannot distinguish
// English or Spanish from German, French, Italian, or Portuguese. Keep this
// small, conservative offline guard synchronous; do not translate, guess a
// replacement, call a second provider, or reinterpret names/borrowed words.
// Only distinct diagnostic words or exact short expressions are evidence.
const latinSpeechMarkers={
  en:new Set('the that this these those would could should have really actually because think feel what when where with without your yourself'.split(' ')),
  es:new Set('usted ustedes tengo tienes tenemos quiero queremos siento estamos estoy porque aunque gracias buenos buenas cómo qué cuándo dónde realmente todavía'.split(' ')),
  de:new Set('natürlich naturlich nicht wirklich ich mich dich sich bin bist sind haben möchte mochte können konnen danke bitte genau überhaupt uberhaupt vielleicht warum deshalb'.split(' ')),
  fr:new Set('bonjour merci vraiment suis êtes etes avez avons voudrais pourquoi parce beaucoup maintenant toujours jamais désolé desole écoutez ecoutez'.split(' ')),
  it:new Set('buongiorno grazie davvero sono siamo vorrei voglio possiamo perché perche niente ancora quindi piacere'.split(' ')),
  pt:new Set('obrigado obrigada realmente você voce vocês voces não nao estou estamos tenho temos gostaria porque então entao também tambem'.split(' ')),
  nl:new Set('natuurlijk eigenlijk niet echt graag bedankt waarom misschien kunnen hebben willen'.split(' ')),
}
const standaloneLatinSpeech={
  en:/^(?:yes|now|yeah|hello|thank you|good morning|not really|of course|i don't know)$/u,
  es:/^(?:sí|hola|gracias|buenos días|buenas tardes|no realmente|por supuesto|no sé)$/u,
  de:/^(?:natürlich|naturlich|nicht wirklich|natürlich nicht|nein|danke|guten tag|ich weiß nicht|ich weiss nicht)$/u,
  fr:/^(?:bonjour|merci beaucoup|pas vraiment|bien sûr|je ne sais pas)$/u,
  it:/^(?:buongiorno|grazie mille|non proprio|non lo so)$/u,
  pt:/^(?:obrigado|obrigada|não sei|não mesmo|com certeza|errei tá bom|errei ta bom|tá bom|está bom)$/u,
  nl:/^(?:natuurlijk|niet echt|dank je wel|ik weet het niet)$/u,
}
function foreignLatinSpeech(words,expectedLocale,source){
  const normalized=words.map(word=>word.toLowerCase())
  // Keep apostrophes within exact standalone expressions; lexical marker
  // counting still uses the previous letter-only tokens for mixed speech.
  const phrase=(source.normalize('NFC').replace(/’/gu,"'").toLowerCase()
    .match(/[\p{L}\p{M}]+(?:'[\p{L}\p{M}]+)*/gu)||[]).join(' ')
  if(standaloneLatinSpeech[expectedLocale]?.test(phrase))return false
  const expected=latinSpeechMarkers[expectedLocale]
  if(normalized.some(word=>expected?.has(word)))return false
  for(const [locale,markers] of Object.entries(latinSpeechMarkers)){
    if(locale===expectedLocale)continue
    if(standaloneLatinSpeech[locale]?.test(phrase))return true
    if(new Set(normalized.filter(word=>markers.has(word))).size>=2)return true
  }
  return false
}
// Session locale is fixed, never inferred from an ASR hypothesis. Reject a
// wholly foreign script even when the provider capitalizes it as a name.
// Preserve names and borrowed words embedded in otherwise compatible speech.
// EN and ES share Latin script with many other languages: use explicit tags
// and high-signal lexical evidence when tags are absent. Never translate or guess.
export function suspectSpokenLanguage(value,expectedLocale,providerLocale){
  if(!localeSet.has(expectedLocale))return false
  const words=String(value||'').normalize('NFC').match(/[\p{L}\p{M}]+/gu)||[]
  if(!words.length)return false
  const phrase=words.join(' ')
  const cyr=/\p{Script=Cyrillic}/u.test(phrase),latin=/\p{Script=Latin}/u.test(phrase)
  if(expectedLocale==='ru'?!cyr:!latin)return true
  if(cyr&&latin)return false
  const reported=typeof providerLocale==='string'?providerLocale.toLowerCase().split(/[-_]/)[0]:''
  if(/^[a-z]{2,3}$/.test(reported)&&!['und','mul','zxx'].includes(reported)&&reported!==expectedLocale)return true
  // "no" is valid in both EN and ES; names and short ambiguous tokens
  // remain usable. Distinct foreign phrases are never accepted as evidence.
  return expectedLocale!=='ru'&&foreignLatinSpeech(words,expectedLocale,String(value||''))
}

export function speechEvidenceLanguage(value,locale){
  const text=String(value||'').trim()
  if(!localeSet.has(locale)||!text)return 'unknown'
  const cyr=(text.match(/\p{Script=Cyrillic}/gu)||[]).length
  const lat=(text.match(/\p{Script=Latin}/gu)||[]).length
  // Mixed speech, names and acronym-only answers are not definitive mismatches.
  if(!cyr&&!lat)return 'unknown'
  if(cyr&&lat)return 'mixed'
  if(locale==='ru'&&lat){
    // A short all-lowercase foreign-script token with Polish-style orthography
    // can be a misrecognition of Russian. This is only a review signal.
    if(/^[a-z]{8,40}$/u.test(text)&&/(?:sz|cz|rz|czy)/u.test(text))return 'review'
    return lat>=20?'review':'unknown'
  }
  if(locale!=='ru'&&cyr>=20)return 'review'
  return locale==='ru'&&cyr||locale!=='ru'&&lat?'compatible':'unknown'
}
export function speechEvidenceCandidate({raw,candidate,locale,revision,currentRevision,userEdited=false}={}){
  if(userEdited||revision!==currentRevision)return {state:'stale'}
  const a=String(raw||'').trim(),b=String(candidate||'').trim()
  if(!a||!b)return {state:'uncertain'}
  const normal=s=>s.normalize('NFC').toLocaleLowerCase(localeSet.has(locale)?locale:'en').replace(/[.!?,;:]+$/u,'').replace(/\s+/gu,' ').trim()
  // Never promote disagreements (even apparently obvious replacements)
  // into a confirmed client fact. The UI can offer the acoustic candidate.
  if(normal(a)===normal(b)&&speechEvidenceLanguage(b,locale)!=='review')
    return {state:'machine_checked',text:b}
  return {state:'uncertain',candidate:b}
}
export function speechWordErrors(reference,hypothesis){
  const words=s=>String(s||'').normalize('NFC').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]
  const a=words(reference),b=words(hypothesis)
  let row=Array.from({length:b.length+1},(_,i)=>i)
  for(let i=1;i<=a.length;i++){
    const next=[i]
    for(let j=1;j<=b.length;j++)next[j]=Math.min(row[j]+1,next[j-1]+1,row[j-1]+(a[i-1]===b[j-1]?0:1))
    row=next
  }
  return {errors:row[b.length],words:a.length}
}
// Scope the initial live guard narrowly. Long foreign-language passages and
// mixed-language input may be intentional; never suppress them automatically.
export function isSuspectShortRussianSpeech(text,locale){
  return locale==='ru'&&/^[a-z]{8,40}$/u.test(String(text||'').trim())&&speechEvidenceLanguage(text,locale)==='review'
}

// Expanded checks are opt-in and are only a review signal, not language detection.
// Preserve code-switching, short ordinary words and all typed input.
export function shouldReviewSpeech(text,locale,expanded=false){
 return isSuspectShortRussianSpeech(text,locale)||(expanded===true&&speechEvidenceLanguage(text,locale)==='review')
}
export function speechReviewCandidateText(candidate,raw,locale){
 if(typeof candidate!=='string'||candidate.length>1200||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(candidate))return ''
 const value=candidate.trim()
 if(!value||speechEvidenceLanguage(value,locale)==='review')return ''
 if(shouldReviewSpeech(raw,locale,true)&&value===String(raw).trim())return ''
 return value
}

// Observational review never changes a stored turn, Director, results or memory.
export function observeSpeechCandidate(row,text){
 if(!row?.observationOnly)return {...row,candidate:speechReviewCandidateText(text,row.raw,row.locale),pending:false}
 const candidate=speechReviewCandidateText(text,row.raw,row.locale)
 if(row.edited!==null&&row.edited!==undefined)return {...row,candidate,pending:false}
 if(!candidate||speechEvidenceCandidate({raw:row.raw,candidate,locale:row.locale,revision:0,currentRevision:0}).state==='machine_checked')return null
 return {...row,candidate,pending:false}
}
export function canObserveOrdinarySpeech({enabled,source,reviewAvailable,sensitive,raw,count}={}){
 return enabled===true&&source==='speech'&&reviewAvailable===true&&sensitive===false&&typeof raw==='string'&&raw.trim().length>0&&raw.length<=1200&&Number.isInteger(count)&&count>=0&&count<30
}

// Ordinary observations stay invisible while pending. Only actionable differences
// or an explicit human edit may open the review surface.
export function visibleSpeechReview(row){
 return Boolean(row)&&(!row.observationOnly||(!row.pending&&Boolean(row.candidate||row.edited)))
}
