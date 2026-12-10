import {getCoachModulePackage} from './coach-modules/public-index.mjs'
// Independent wording profile: no provider controls, client facts, or arbitrary DB-authored prompts.
export const COACH_SPEECH_STYLE_VERSION="hh-coach-speech-style-v1"
const VERSION=COACH_SPEECH_STYLE_VERSION
const DICTION=Object.freeze({
  "neutral": "Plain idiomatic language; one clear thought at a time.",
  "relational": "Gentle connected clauses and ordinary relational words; no formulaic reassurance.",
  "practical": "Concrete everyday nouns and active verbs; no unnecessary preamble.",
  "reflective": "Precise, accessible words for meanings and feelings; avoid abstract jargon.",
  "focused": "Clean, short clauses and precise distinctions; avoid an interrogative rhythm.",
  "contemplative": "Thoughtful, uncluttered phrasing; one meaningful image only when relevant.",
  "collaborative": "Conversational, concrete and inviting wording; avoid lecture-like lists.",
  "imaginative": "Vivid but simple images when fitting; never force a metaphor or catchphrase.",
  "decisive": "Compact, grounded statements and clear verbs; no commands or theatrical slogans.",
  "expressive": "Lively, idiomatic phrasing without exaggerated performance.",
  "poised": "Balanced, lucid phrasing and restrained imagery; no grandiose monologue."
})
const PRESETS=Object.freeze({
  "mira": [
    "relational",
    [
      1,
      2,
      12,
      28
    ],
    [
      1,
      2,
      10,
      24
    ]
  ],
  "max": [
    "practical",
    [
      1,
      2,
      10,
      24
    ],
    [
      1,
      2,
      8,
      20
    ]
  ],
  "sofia": [
    "reflective",
    [
      2,
      3,
      14,
      32
    ],
    [
      1,
      2,
      10,
      24
    ]
  ],
  "alex": [
    "focused",
    [
      1,
      2,
      10,
      24
    ],
    [
      1,
      2,
      8,
      22
    ]
  ],
  "merlin": [
    "contemplative",
    [
      1,
      2,
      10,
      26
    ],
    [
      1,
      2,
      8,
      20
    ]
  ],
  "harry": [
    "collaborative",
    [
      1,
      2,
      12,
      28
    ],
    [
      1,
      2,
      10,
      24
    ]
  ],
  "genie": [
    "imaginative",
    [
      2,
      3,
      14,
      32
    ],
    [
      1,
      2,
      10,
      24
    ]
  ],
  "caesar": [
    "decisive",
    [
      1,
      2,
      10,
      22
    ],
    [
      1,
      2,
      8,
      20
    ]
  ],
  "carmen": [
    "expressive",
    [
      1,
      2,
      12,
      28
    ],
    [
      1,
      2,
      10,
      24
    ]
  ],
  "cleopatra": [
    "poised",
    [
      1,
      2,
      12,
      26
    ],
    [
      1,
      2,
      10,
      22
    ]
  ]
})
// The original qualitative profile and the newer bounded wording profile
// are one record. Existing v1 rows without delivery keep their persona defaults.
const styles=Object.freeze({
 mira:Object.freeze(['connected','gentle','reflective']),
 sofia:Object.freeze(['connected','nuanced','reflective']),
 max:Object.freeze(['crisp','lively','direct']),
 alex:Object.freeze(['crisp','restrained','direct']),
 merlin:Object.freeze(['reflective','restrained','reflective']),
 harry:Object.freeze(['connected','lively','direct']),
 genie:Object.freeze(['connected','nuanced','flowing']),
 caesar:Object.freeze(['measured','restrained','direct']),
 carmen:Object.freeze(['connected','lively','flowing']),
 cleopatra:Object.freeze(['measured','nuanced','reflective'])
})
const neutral=Object.freeze(['connected','nuanced','flowing'])
const phrasing=Object.freeze({connected:'Connect related thoughts naturally; vary sentence length with meaning.',crisp:'Use clear, distinct thoughts without sounding clipped or reciting a list.',reflective:'Let a thoughtful observation unfold naturally, without a long monologue.',measured:'Use deliberate, coherent phrasing without a rigid sentence template.'})
const emphasis=Object.freeze({gentle:'Use gentle, audible emphasis on the significant detail.',nuanced:'Vary emphasis subtly with the actual meaning of the exchange.',lively:'Use natural conversational emphasis when welcomed, not a performance.',restrained:'Use understated but audible emphasis; do not flatten the speech.'})
const transitions=Object.freeze({reflective:'Let reflection lead naturally into a relevant question or silence.',direct:'Move clearly from the response to a useful question or clarification, without interrogation.',flowing:'Connect the response and the next topic naturally, without scripted transitions.'})
const deliveryKeys=['sentenceFlow','expressiveEmphasis','transitionStyle']
function defaultDelivery(personaId){
 const [sentenceFlow,expressiveEmphasis,transitionStyle]=getCoachModulePackage(personaId)?.speechStyle??(Object.hasOwn(styles,personaId)?styles[personaId]:neutral)
 return Object.freeze({sentenceFlow,expressiveEmphasis,transitionStyle})
}
function validDelivery(value){
 return keysEqual(value,deliveryKeys)&&typeof value.sentenceFlow==='string'&&Object.hasOwn(phrasing,value.sentenceFlow)&&typeof value.expressiveEmphasis==='string'&&Object.hasOwn(emphasis,value.expressiveEmphasis)&&typeof value.transitionStyle==='string'&&Object.hasOwn(transitions,value.transitionStyle)
}

const keysEqual=(obj,keys)=>!!obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k))
const validScope=(personaId,locale)=>typeof personaId==='string'&&/^[a-z][a-z0-9_-]{0,63}$/.test(personaId)&&['ru','en','es'].includes(locale)
const modeRecord=([sentenceMin,sentenceMax,wordMin,wordMax])=>Object.freeze({sentenceMin,sentenceMax,wordMin,wordMax})
function validMode(value){
 return keysEqual(value,['sentenceMin','sentenceMax','wordMin','wordMax'])&&Object.values(value).every(Number.isSafeInteger)&&value.sentenceMin>=1&&value.sentenceMax>=value.sentenceMin&&value.sentenceMax<=4&&value.wordMin>=4&&value.wordMax>=value.wordMin&&value.wordMax<=48;
}
export function defaultCoachSpeechStyle(personaId,locale){
 if(!validScope(personaId,locale))return null;
 const [diction,coaching,therapy]=Object.hasOwn(PRESETS,personaId)?PRESETS[personaId]:['neutral',[1,2,12,28],[1,2,8,24]];
 return Object.freeze({version:VERSION,revision:1,personaId,locale,diction,coaching:modeRecord(coaching),therapy:modeRecord(therapy),delivery:defaultDelivery(personaId)});
}
export function normalizeCoachSpeechStyleRecord(value,personaId,locale){
 const fields=['version','revision','personaId','locale','diction','coaching','therapy']
 if(!validScope(personaId,locale)||!(keysEqual(value,fields)||keysEqual(value,[...fields,'delivery']))||value.version!==VERSION||value.personaId!==personaId||value.locale!==locale||!Number.isSafeInteger(value.revision)||value.revision<1||value.revision>1000000||typeof value.diction!=='string'||!Object.hasOwn(DICTION,value.diction)||!validMode(value.coaching)||!validMode(value.therapy)||(Object.hasOwn(value,'delivery')&&!validDelivery(value.delivery)))return null;
 return Object.freeze({...value,coaching:Object.freeze({...value.coaching}),therapy:Object.freeze({...value.therapy}),delivery:Object.hasOwn(value,'delivery')?Object.freeze({...value.delivery}):defaultDelivery(personaId)});
}
export function resolveCoachSpeechStyle(personaId,locale,stored=null){
 const reviewed=stored?.source==='database-verified'?normalizeCoachSpeechStyleRecord(stored.speechStyle,personaId,locale):null;
 const profile=reviewed||defaultCoachSpeechStyle(personaId,locale);
 return profile?Object.freeze({source:reviewed?'database-verified':'release-pinned',profile}):null;
}
export function coachSpeechStyleInstruction(personaId,locale,mode='coaching',stored=null){
 const selected=resolveCoachSpeechStyle(personaId,locale,stored);
 if(!selected)return '';
 const p=selected.profile,m=mode==='therapy'?'therapy':'coaching',v=p[m];
 return 'SPEECH STYLE '+VERSION+' / '+p.personaId+' / '+p.locale+' / '+m+' / revision '+p.revision+': when natural for the thought being expressed, ordinary replies often use '+v.sentenceMin+'–'+v.sentenceMax+' short sentences and roughly '+v.wordMin+'–'+v.wordMax+' spoken words (flexible targets, not quotas or hard limits; shorter or longer is fine when natural). '+DICTION[p.diction]+' '+phrasing[p.delivery.sentenceFlow]+' '+emphasis[p.delivery.expressiveEmphasis]+' '+transitions[p.delivery.transitionStyle]+' React to the understood meaning first; when useful ask at most one authorized question, never force a question or fill silence. Use the natural syntax of the selected language. Do not count words aloud, truncate thoughts, accelerate, or repeat a fixed template. Direct answers, necessary clarification, client-requested detail, safety, refusal, consent, exact authored checkpoints, and guided-practice cues take precedence. During consented meditation follow its own pacing and silence; do not apply ordinary turn targets. This governs wording only, not voice identity, acoustic rate, scenario progress, consent or protocol evidence.';
}

// Spoken text fallback has a much smaller existing provider envelope. Render
// the same settings without repeating the shared protocol or acoustic rules.
export function compactCoachSpeechStyleInstruction(personaId,locale,mode='coaching',stored=null){
 const selected=resolveCoachSpeechStyle(personaId,locale,stored)
 if(!selected)return ''
 const p=selected.profile,v=p[mode==='therapy'?'therapy':'coaching']
 return 'SPEECH STYLE: '+v.sentenceMin+'–'+v.sentenceMax+' sentences, '+v.wordMin+'–'+v.wordMax+' spoken words as soft targets. '+DICTION[p.diction]+' Respond first; at most one authorized question. Context, direct requests, exact checkpoints, consent, safety and practice override length.'
}


// Text is another channel of the SAME versioned editorial wording profile.
// Acoustic controls (pitch, rate, loudness, pauses and voice ID) are not text.
// Translate expressiveness into wording rather than stage directions.
const textEmphasis=Object.freeze({
 gentle:'Use gentle wording to acknowledge the significant detail.',
 nuanced:'Vary verbal emphasis subtly with the meaning of the exchange.',
 lively:'Use natural expressive wording when welcomed, not a performance.',
 restrained:'Use understated but meaningful emphasis.'
})
const textTransitions=Object.freeze({
 reflective:'Let reflection lead naturally into a relevant question or a complete listening response.',
 direct:'Move clearly from the response to one useful question or clarification, without interrogation.',
 flowing:'Connect the response and next topic naturally, without scripted transitions.'
})
export function coachTextStyleInstruction(personaId,locale,mode='coaching',stored=null){
 const selected=resolveCoachSpeechStyle(personaId,locale,stored)
 if(!selected)return ''
 const p=selected.profile,m=mode==='therapy'?'therapy':'coaching',v=p[m]
 return 'TEXT STYLE '+VERSION+' / '+p.personaId+' / '+p.locale+' / '+m+' / revision '+p.revision+
  ': Ordinary chat replies often use '+v.sentenceMin+'–'+v.sentenceMax+' sentences and roughly '+v.wordMin+'–'+v.wordMax+
  ' written words (soft targets, never quotas). '+DICTION[p.diction]+' '+phrasing[p.delivery.sentenceFlow]+' '+
  textEmphasis[p.delivery.expressiveEmphasis]+' '+textTransitions[p.delivery.transitionStyle]+
  ' Respond to the actual meaning before the next question. Use idiomatic written language; no audible cues, bracketed stage directions or invented pauses. Direct requests for depth, exact scenario checkpoints, consent, safety, refusal and practice instructions override length. Do not count words, invent evidence, or force a question.'
}
