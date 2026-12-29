// Server-side model choice only; callers cannot supply a model ID.
// Existing route auth, consent and free-provider gates must run first.
export function shouldUseCoachLargeV3({purpose,textOnly,fileName,freeConfirmed,basicEnabled}={}){
  return purpose==='my_coach'&&textOnly===true&&freeConfirmed==='true'&&
    (fileName==='coach-review.wav'||basicEnabled==='true')
}

// Independent Whisper review is not enabled by this module. These conservative
// quality bounds are rejection heuristics, NOT calibrated probabilities.
// Use only verbose_json from the approved server-selected model; never trust
// a browser-supplied confidence claim or convert low-quality text into evidence.
export function coachWhisperReviewQuality(result){
 if(!result||typeof result.text!=='string'||!result.text.trim()||!Array.isArray(result.segments)||!result.segments.length)return false
 const quality=result.segments.every(segment=>segment&&typeof segment.text==='string'&&segment.text.trim()&&
  Number.isFinite(segment.avg_logprob)&&segment.avg_logprob>=-1&&
  Number.isFinite(segment.no_speech_prob)&&segment.no_speech_prob>=0&&segment.no_speech_prob<=0.6&&
  Number.isFinite(segment.compression_ratio)&&segment.compression_ratio>0&&segment.compression_ratio<=2.4)
 if(!quality)return false
 // Confidence belongs to the exact segment transcript, not arbitrary whole text.
 // Ignore formatting whitespace and canonical Unicode only; do not normalize away
 // numbers, negation, punctuation, case, or ordering.
 const normalized=text=>text.normalize('NFC').replace(/\s+/gu,' ').trim()
 return normalized(result.text)===normalized(result.segments.map(s=>s.text).join(' '))
}
