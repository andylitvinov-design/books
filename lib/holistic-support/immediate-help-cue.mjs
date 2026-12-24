// Existing conservative help cues, shared by the home conversation and local voice boundary.
const immediateHelp = [
  /\b(suicid\w*|kill myself|end my life|hurt myself)\b/i,
  /(?:хочу|собираюсь|планирую)\s+(?:умереть|покончить с собой)/i,
  /(?:суицид|самоубийств)/i,
  /\b(suicidarme|matarme|quitarme la vida)\b/i,
  /\b(?:want to die|self[- ]harm|end it all)\b/i,
  /(?:не хочу больше жить|хочу умереть|причинить себе вред)/i,
  /\b(?:quiero morir|hacerme da[nñ]o)\b/i,
];
export function hasImmediateHelpCue(text){return typeof text==='string'&&immediateHelp.some(pattern=>pattern.test(text))}
