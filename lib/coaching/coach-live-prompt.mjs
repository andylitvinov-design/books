// Initial Gemini Live prompt contract. Pure and deterministic; no I/O.
export const COACH_LIVE_PROMPT_VERSION='hh-coach-live-prompt-v1'
export const COACH_LIVE_PROMPT_SECTIONS=Object.freeze([
 ['personality','PERSONALITY',350],['behavior','BEHAVIOR',1500],['dialogue','DIALOGUE',650],
 ['speech','SPEECH',350],['scenario','SESSION',1300],['protocol','PROTOCOL',650],
 ['tools','TOOLS',300],['guardrails','GUARDRAILS',650],['startFinish','START & FINISH',250]
].map(([key,label,target],i)=>Object.freeze({key,heading:'['+String(i+1).padStart(2,'0')+' '+label+']',target})))
const byKey=Object.freeze(Object.fromEntries(COACH_LIVE_PROMPT_SECTIONS.map(s=>[s.key,s])))
const chars=s=>Array.from(s).length
function blocks(value){
 if(!Array.isArray(value)||value.some(v=>v!=null&&typeof v!=='string'))throw Error('COACH_LIVE_PROMPT_SECTION_INVALID')
 // Deduplicate whole source-owned blocks only; never rewrite or truncate.
 return [...new Set(value.filter(v=>typeof v==='string'&&v.trim().length>0))]
}
// Common opening limit for every Live prompt compiled here, including future
// coaches. Consent for later optional practices and safety stays independent.
export const COACH_OPENING_CONFIRMATION_RULE='OPENING CONFIRMATION LIMIT — applies to every coach and session, and takes precedence over redundant opening wording in other sections. Ask at most TWO opening confirmation questions in total, including Phase 0 continue/restart, all readiness/work invitations and any clarification. Phase 0 has its own hard limit of ONE initial continue/restart invitation across all instructions, cues, transport recovery and tool responses. Once that invitation is issued, never ask or rephrase it again; an unclear reply leaves the existing choice available without another confirmation question. Once a decision is verified, Phase 0 is closed and all subsequent instructions must honor it. Prefer one clear work invitation for a fresh session. A clear answer closes its gate immediately: acknowledge naturally and proceed to the next required substantive question, not a paraphrased confirmation. A worldview, greeting or explanation never needs its own affirmation. Do not repeat any answered gate on a reconnect, reminder or delayed Director checkpoint. A transport reconnect, parked-session return or an application continuation event is not a new encounter and may not open Phase 0. If the application explicitly confirms continuation of the same conversation, there are ZERO further navigation or resume-readiness confirmation questions, regardless of other prompt sections or old checkpoints. A deliberate new entry with an unfinished saved session may offer the single initial Phase 0 choice; an independent permission for a different activity remains separate. One clarification is permitted only for a genuinely unclear unanswered non-navigation gate and only within the two-question total. If the budget is exhausted without required explicit permission, do not invent consent, continue without it, or ask a third confirmation; wait for the person to make an explicit choice or use the existing manual start controls where available. Do not reopen Phase 0. This limit does not replace required informed provider/privacy authorization, separate later exercise permission, explicit refusal/stop, or urgent safety checks. Never treat a navigation decision as consent to an unrelated exercise or private data processing.'
// Common speech contract: scenario and evidence remain authoritative; only
// presentation constraints yield to the native audio conversation.
export const COACH_SCENARIO_NATURAL_DIALOGUE_RULE='SCENARIO-LED NATURAL LIVE DIALOGUE — Gemini owns the audible conversational turn. Follow the agreed scenario, its stage order, required question meanings and relevant clarifications; do not replace the scenario with small talk. Listen to the complete thought, respond to its meaning and, when useful, ask one next scenario question or clarify one unresolved point. The empathic reaction is a distinct conversational act within the same natural native audio reply, not a second generated turn, an obligatory stock phrase or a separate playback. Let the actual context determine sentence length, phrasing, rhythm and pauses rather than enforcing a fixed sentence or word count. Sustain the thread of the actual conversation: acknowledge concrete meaning, reflect an explicitly expressed feeling without inventing one, hold both sides of ambivalence, accept a correction, or leave space without a question when the client wants listening. Do not fabricate personal memories, human feelings or a special exclusive bond. Vary the response with the situation and character, not a mandatory phrase or signature. Stay within the authorized personal or neutral scope; never solicit private feelings in a nonpersonal session. A Director hint is background context, not human speech, a new turn or a script: do not wait for it, interrupt for it, or repeat already answered questions. If a required earlier point remains unresolved, return to it at a natural transition, acknowledge uncertainty and leave it open when declined; never assert completion without verified evidence. Use the exact registered question or clarification wherever the existing evidence binding or published method requires it; keep surrounding speech natural. This takes precedence over conflicting delivery-only instructions, not authored scenario content, explicit consent, validated tests, safety, refusal, time limits or server-owned progression.'
export function coachLiveSessionLanguageInstruction(locale){
 const language={ru:'Russian (ru-RU)',en:'English (en-US)',es:'Spanish (es-ES)'}[locale]
 if(!language)throw Error('COACH_LIVE_PROMPT_LOCALE_INVALID')
 return 'SESSION LANGUAGE LOCK: '+language+' for the entire session and reconnects. Interpret human speech in this language, including short answers; never switch based on ASR, foreign words or app cues. Only a new explicitly selected session changes it. Preserve names and borrowed words within clear speech. Never translate or guess an ambiguous phrase; ask briefly in the selected language when allowed, without assuming agreement or consent. Do not advance the scenario or record unclear speech. Respond only in the selected language.'
}
export function compileCoachLivePrompt(sections){
 if(!sections||typeof sections!=='object'||Array.isArray(sections)||Object.keys(sections).length!==COACH_LIVE_PROMPT_SECTIONS.length||Object.keys(sections).some(k=>!Object.hasOwn(byKey,k)))throw Error('COACH_LIVE_PROMPT_INVALID')
 return COACH_LIVE_PROMPT_SECTIONS.map(s=>[s.heading,...blocks(s.key==='startFinish'?[COACH_OPENING_CONFIRMATION_RULE,...sections[s.key]]:s.key==='dialogue'?[COACH_SCENARIO_NATURAL_DIALOGUE_RULE,...sections[s.key]]:sections[s.key])].join('\n')).join('\n\n')
}
function readSections(text){
 if(typeof text!=='string')throw Error('COACH_LIVE_PROMPT_INVALID')
 const lines=text.split('\n'),positions=COACH_LIVE_PROMPT_SECTIONS.map(s=>{
  const indexes=lines.flatMap((line,i)=>line===s.heading?[i]:[])
  if(indexes.length!==1)throw Error('COACH_LIVE_PROMPT_HEADER_INVALID')
  return indexes[0]
 })
 if(positions[0]!==0||positions.some((p,i)=>i>0&&p<=positions[i-1]))throw Error('COACH_LIVE_PROMPT_ORDER_INVALID')
 return {lines,positions}
}
// Insert trusted runtime instructions, leaving all neighboring sections intact.
export function appendCoachLivePromptSection(text,key,instruction){
 if(!Object.hasOwn(byKey,key)||typeof instruction!=='string'||!instruction.trim())throw Error('COACH_LIVE_PROMPT_SECTION_INVALID')
 if(instruction.split('\n').some(line=>COACH_LIVE_PROMPT_SECTIONS.some(s=>s.heading===line)))throw Error('COACH_LIVE_PROMPT_HEADER_INVALID')
 const {lines,positions}=readSections(text),i=COACH_LIVE_PROMPT_SECTIONS.findIndex(s=>s.key===key)
 const end=i===positions.length-1?lines.length:positions[i+1]-1
 // Only an identical trailing runtime block is idempotent. Do not collapse
 // shared wording inside authored blocks or across different sections.
 const ownLines=instruction.split('\n'),body=lines.slice(positions[i]+1,end)
 if(body.length>=ownLines.length&&ownLines.every((line,n)=>line===body[body.length-ownLines.length+n]))return text
 lines.splice(end,0,instruction)
 return lines.join('\n')
}
// Metadata-only inspector. Approximate tokens are not a provider count.
export function inspectCoachLivePrompt(text,{toolDeclarations=[],initialContext=''}={}){
 const {lines,positions}=readSections(text),seen=new Set()
 let duplicateLines=0
 const sections=COACH_LIVE_PROMPT_SECTIONS.map((s,i)=>{
  const body=lines.slice(positions[i]+1,i===positions.length-1?lines.length:positions[i+1]-1).join('\n')
  for(const line of body.split('\n'))if(line.trim()){if(seen.has(line))duplicateLines++;seen.add(line)}
  const characters=chars(body)
  return Object.freeze({key:s.key,characters,target:s.target,overTarget:characters>s.target})
 })
 const characters=chars(text)
 return Object.freeze({version:COACH_LIVE_PROMPT_VERSION,characters,utf8Bytes:new TextEncoder().encode(text).length,
  estimatedTokens:Math.ceil(characters/4),tokenCountKind:'rough_chars_div_4_not_provider',sectionCount:sections.length,sections:Object.freeze(sections),duplicateLines,
  budget:characters>12000?'technical_audit':characters>8000?'duplicate_review':characters>6000?'over_target':'target',
  toolDeclarationCharacters:chars(JSON.stringify(toolDeclarations)),initialContextCharacters:chars(initialContext)})
}
// Text policy remains unchanged; move only known generated blocks/safety lines.
export function partitionCoachLivePolicy(text,safetyRules){
 if(typeof text!=='string'||!Array.isArray(safetyRules))throw Error('COACH_LIVE_PROMPT_POLICY_INVALID')
 const personality=[],behavior=[],guardrails=[],lines=text.split('\n')
 for(let i=0;i<lines.length;i++){
  const line=lines[i]
  if(line.startsWith('SKILL PROFILE: ')){behavior.push(line);continue}
  if(line.startsWith('DIALOGUE PERSONALITY (style preferences only;')){
   const end=lines.indexOf('END DIALOGUE PERSONALITY',i+1)
   if(end>i){behavior.push(lines.slice(i,end+1).join('\n'));i=end;continue}
  }
  if(safetyRules.includes(line)){guardrails.push(line);continue}
  personality.push(line)
 }
 return Object.freeze({personality:Object.freeze([personality.join('\n')]),behavior:Object.freeze(behavior),guardrails:Object.freeze(guardrails)})
}

// Explicit replacement of source-owned sections for a distinct admitted
// scenario. Keep all other sections verbatim and retain the shared rules.
export function replaceCoachLivePromptSections(text,replacements){
 if(!replacements||typeof replacements!=='object'||Array.isArray(replacements)||Object.keys(replacements).some(k=>!Object.hasOwn(byKey,k)))throw Error('COACH_LIVE_PROMPT_SECTION_INVALID')
 const {lines,positions}=readSections(text)
 return COACH_LIVE_PROMPT_SECTIONS.map((section,i)=>{
  if(!Object.hasOwn(replacements,section.key))return lines.slice(positions[i],i===positions.length-1?lines.length:positions[i+1]-1).join('\n')
  const supplied=blocks(replacements[section.key])
  if(supplied.some(v=>v.split('\n').some(line=>COACH_LIVE_PROMPT_SECTIONS.some(s=>s.heading===line))))throw Error('COACH_LIVE_PROMPT_HEADER_INVALID')
  return [section.heading,...blocks(section.key==='dialogue'?[COACH_SCENARIO_NATURAL_DIALOGUE_RULE,...supplied]:section.key==='startFinish'?[COACH_OPENING_CONFIRMATION_RULE,...supplied]:supplied)].join('\n')
 }).join('\n\n')
}
