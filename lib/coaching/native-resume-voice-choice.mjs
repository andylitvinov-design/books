import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {getCoachPersona,localCoachText} from './persona-registry-public.mjs'

// Presentation only. Keep admission, exact saved edition and explicit action guards untouched.
export function nativeResumeChoicePresentation({requiresEditionChoice=false,phase='idle',micReady=false,micMuted=false,outputMuted=false,stalled=false}={}){
 if(requiresEditionChoice)return {hint:'edition',manualOpen:true}
 if(phase==='paused')return {hint:'paused',manualOpen:true}
 if(!['connecting','listening','speaking','thinking','reconnecting'].includes(phase))return {hint:'manual',manualOpen:true}
 if(micMuted||outputMuted)return {hint:'muted',manualOpen:true}
 if(stalled)return {hint:'stalled',manualOpen:true}
 return {hint:micReady?'voice':'waiting',manualOpen:false}
}

// The selected language remains the default. Only the active Phase 0 host
// opts into explicit RU/EN commands; a bare yes still requires the actual
// single-option invitation in the current locale.
export function chooseResume(text,locale,options={}){
 if(!['ru','en'].includes(locale))return null
 const primary=chooseLocalizedResume(text,locale,options)
 if(primary||options.allowBilingual!==true)return primary
 const alternate=chooseLocalizedResume(text,locale==='ru'?'en':'ru',{...options,allowContinue:true,continueOffered:false})
 return alternate==='continue'&&options.allowContinue===false?null:alternate
}

function chooseLocalizedResume(text,locale,{humanSpeech=false,rejected=false,allowContinue=true,continueOffered=false}={}){
 if(!humanSpeech||rejected||typeof text!=='string'||text.length>160)return null
 if(/[?？¿]/u.test(text)||/^[«“"„'‘]/u.test(text.trim()))return null
 // Preserve quoted speech; normalize only apostrophes inside English contractions.
 const s=text.normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/(\p{L})['’](?=\p{L})/gu,'$1 ').replace(/[.,!?…:;]/gu,' ').replace(/\s+/gu,' ').trim()
 const choices=locale==='ru'?{continue:['продолжаем','продолжаем сессию','продолжаем с того места где остановились','продолжим с того места где остановились','продолжим','продолжить','да продолжим','да продолжить','давай продолжим','я хочу продолжить','давайте продолжим с этого места','продолжай','продолжайте','хочу продолжать','давайте продолжим','давайте продолжать','хочу продолжить','продолжим с того места','давайте продолжим с того места где остановились','продолжим пожалуйста','продолжить сессию','продолжим сессию','продолжить текущую сессию','продолжить предыдущую сессию','продолжение сессии','продолжение','давай продолжим сессию','давайте продолжим сессию'],restart:['начинаем заново','начинаем сначала','начинаем все сначала','начинаем новую сессию','заново','сначала','да заново','давай заново','давай сначала','начни заново','начните заново','начнем заново','начать заново','давайте начнем заново','давайте заново','давайте сначала','начнем сначала','хочу начать заново','лучше заново','начать сначала','заново пожалуйста','ну давайте лучше начнем сначала','нет я хочу начать сначала','нет давай заново','нет давайте заново','нет давай сначала','нет давайте сначала','давай начнем заново','давай начнем сначала','давайте начнем сначала','давай все заново','давайте все заново','начнем все сначала','я хочу начать заново','я хочу начать сначала','хочу начать сначала','нет я хочу начать заново','новая сессия','новую сессию','начать новую сессию','начнем новую сессию','давай новую сессию','давайте новую сессию','давай начнем новую сессию','давайте начнем новую сессию','хочу новую сессию','я хочу новую сессию','хочу начать новую сессию','я хочу начать новую сессию','нет новая сессия','нет давай новую сессию']}:locale==='en'?{continue:['continue','continue please','yes continue','yes let s continue','continue with you','let s continue with you','let s continue','lets continue','let us continue','i want to continue','pick up where we left off','continue from where we left off','resume where we left off','let s resume','let s resume the session','resume','resume please','continue session','continue the session','resume session','resume the session','continue previous session','continue the previous session'],restart:['begin again','let s begin again','restart','start over','yes restart','yes start over','start again','from the beginning','let s start over','lets start over','i want to start over','start from the beginning','restart please','start again please','no start over','no let s start over','no lets start over','let s start again','lets start again','i want to start again','i want to start from the beginning','new session','a new session','start a new session','start new session','let s start a new session','lets start a new session','i want a new session','i want to start a new session','no new session']}:null
 if(!choices)return null
 // Strip only harmless conversational fillers at the edges, then require an exact choice.
 // Do not strip negation, uncertainty, quotations or alternative choices.
 const normalized=/[?¿]/u.test(text)?s:locale==='ru'?s.replace(/^(?:(?:ну|ладно|окей) )+/u,'').replace(/(?: пожалуйста)+$/u,''):locale==='en'?s.replace(/^(?:(?:well|okay|ok) )+/u,'').replace(/(?: please)+$/u,''):s
 // A frustrated reminder is still a choice if the entire remaining phrase is
 // an explicit action. Never use a substring or reinterpret a bare yes after
 // a reminder: questions, quotes, negation and alternatives stay unaccepted.
 const repeated=locale==='ru'?normalized.replace(/^я (?:(?:же|тебе|вам|уже) )*(?:сказала?|говорила?) (?:что )?/u,''):normalized.replace(/^i (?:(?:just|already) )*(?:said|told you) (?:that )?/u,'')
 const explicit=locale==='ru'?repeated.replace(/^(?:да )+/u,''):repeated.replace(/^(?:yes )+/u,'')
 // Whole-utterance grammar, not keyword matching: accept equivalent
 // natural commands without turning alternatives, questions or negation
 // into an action. Unusual indirect phrasing still has the semantic tool.
 const naturalRestart=locale==='ru'?
  /^(?:нет )?(?:(?:давай(?:те)?|лучше|я хочу|хочу|я предпочитаю|предпочитаю) )?(?:нач(?:ать|нем|инаем|ни(?:те)?)(?: все)? (?:с нуля|с самого начала|с чистого листа|сначала|заново|новую(?: сессию| встречу)?)|новую сессию|с чистого листа|с нуля|с самого начала)$/u:
  /^(?:no )?(?:(?:let s|lets|let us|i want to|i d rather|i would rather|i prefer to|please) )?(?:(?:start|begin)(?: the session)? (?:from scratch|afresh|fresh|all over|over|again|from the beginning|a new session|new session)|restart(?: the session)?|a fresh start|a clean slate|from scratch)$/u
 const naturalContinue=locale==='ru'?
  /^(?:(?:давай(?:те)?|лучше|я хочу|хочу|я предпочитаю|предпочитаю) )?(?:продолж(?:им|аем|ить|ать|ай(?:те)?)(?: (?:нашу |эту |текущую |предыдущую )?(?:сессию|встречу|беседу|разговор))?(?: (?:с того (?:места|момента)(?: где остановились| на котором остановились)?|с этого места|отсюда|дальше))?|вернемся (?:к нашей сессии|к разговору|туда где остановились|к тому месту где остановились))$/u:
  /^(?:(?:let s|lets|let us|i want to|i d rather|i would rather|i prefer to|please) )?(?:(?:continue|resume)(?: (?:our|the|this|previous|current) (?:session|conversation))?(?: (?:from here|from where we left off|where we left off|from the last point))?|(?:carry on|keep going|pick up)(?: where we left off)?|go on)$/u
 // An expired checkpoint asks for the explicit new-session command, not yes/no.
 if(naturalRestart.test(explicit)||choices.restart.includes(s)||choices.restart.includes(normalized)||choices.restart.includes(repeated)||choices.restart.includes(explicit))return 'restart'
 const short=locale==='ru'?['да','хочу','да хочу','да конечно','да пожалуйста','конечно','готов','готова']:['yes','yes please','yes i do','i do','sure','of course','ready']
 return allowContinue&&(naturalContinue.test(explicit)||choices.continue.includes(s)||choices.continue.includes(normalized)||choices.continue.includes(repeated)||choices.continue.includes(explicit)||continueOffered===true&&short.includes(normalized))?'continue':null
}

// Short affirmative replies require the actually observed, single-option question.
export function resumeContinueQuestion(text,locale){
 if(typeof text!=='string')return false
 const sentences=text.trim().replace(/[.!?…]+$/u,'').split(/[.!?…]+/u)
 const normalized=sentences.at(-1).normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/[,:;]/gu,' ').replace(/\s+/gu,' ').trim()
 return normalized===(locale==='ru'?'хотите продолжить с того места где остановились':locale==='en'?'would you like to continue where you left off':null)
}
export function resumeChoiceText(locale,coach,allowContinue=true,clarify=false,previousCoachId=null){
 if(!['ru','en'].includes(locale))throw Error('NATIVE_RESUME_CHOICE_LOCALE')
 if(previousCoachId!==null&&!PUBLIC_COACH_PERSONA_IDS.includes(previousCoachId))throw Error('NATIVE_RESUME_CHOICE_COACH')
 if(clarify)return locale==='ru'?'Можно ответить голосом своими словами.':'You can tell me in your own words.'
 const previousName=previousCoachId&&previousCoachId!==coach?localCoachText(getCoachPersona(previousCoachId)?.name,locale):null
 // Phase 0 is a routing choice, not an introductory monologue. Keep the
 // observed single-option continuation question intact for short affirmative replies.
 const prefix=previousName?(locale==='ru'?'Предыдущий коуч — '+previousName+'. ':'Your previous coach was '+previousName+'. '):''
 const text=locale==='ru'?(allowContinue?prefix+'Для нового начала скажите «новая сессия». Хотите продолжить с того места, где остановились?':'Скажите «новая сессия», чтобы начать заново.'):(allowContinue?prefix+'For a fresh start, say “new session”. Would you like to continue where you left off?':'Say “new session” to start again.')
 return text
}
export function resumeChoiceCue(locale,coach,allowContinue=true,clarify=false,previousCoachId=null){
 const text=resumeChoiceText(locale,coach,allowContinue,clarify,previousCoachId)
 return {clientContent:{turns:[{role:'user',parts:[{text:'[APPLICATION RESUME CHOICE — NOT HUMAN SPEECH OR CONSENT] Say exactly this standalone line once in your selected natural voice: "'+text+'". This is the only Phase 0 invitation. Never repeat or rephrase it, including after an unclear reply, reconnect or delayed event. Do not begin the scenario. Wait for real microphone speech and a separate application decision. Never read this event aloud.'}]}],turnComplete:true}}
}

// Phase 0 can explain navigation, without copying previous answer values,
// history, account identity or unverified checkpoint details to the provider.
export function resumeNavigationContext(recovery,preview){
 if(recovery?.kind!=='resume'||!preview||typeof recovery.entry?.id!=='string'||!recovery.entry.id.trim()||!Number.isSafeInteger(recovery.entry.revision)||recovery.entry.revision<0||preview.id!==recovery.entry.id||preview.revision!==recovery.entry.revision||
    typeof recovery.cursor!=='string'||!/^(?:intro|complete|f(?:[0-9]|[1-5][0-9]|6[0-3])|start_permission|coach_reflection|opening_preference|support_focus|neutral_anchor|practice_permission|practice_feedback|practice_followup)$/u.test(recovery.cursor)||
    !Array.isArray(preview.fields)||!preview.fields.length||preview.fields.length>64||!Array.isArray(preview.rows)||preview.rows.length>preview.fields.length)return null
 const allowed=new Set()
 for(const field of preview.fields){
  const id=field?.id
  if(typeof id!=='string'||!id.trim()||id!==id.trim()||id.length>128||/[\u0000-\u001f\u007f]/u.test(id)||allowed.has(id))return null
  allowed.add(id)
 }
 const seen=new Set()
 let savedAnswerCount=0
 for(const row of preview.rows){
  if(!allowed.has(row?.fieldId)||seen.has(row.fieldId)||!['candidate','skipped'].includes(row.status))return null
  seen.add(row.fieldId)
  if(row.status==='candidate')savedAnswerCount++
 }
 return Object.freeze({checkpoint:recovery.cursor,savedAnswerCount,total:preview.fields.length})
}
// New direct sessions receive only the checked, nonpersonal navigation
// cursor and count before speaking. No second generation is needed to answer
// a real question. This cue never supplies the decision or old answers.
export function resumeLiveNavigationCue(locale,coach,allowContinue,clarify,previousCoachId,recovery,preview){
 const cue=resumeChoiceCue(locale,coach,allowContinue,clarify,previousCoachId)
 cue.clientContent.turns[0].parts[0].text+=' LIVE NAVIGATION MODE: answer the actual microphone question or comment immediately. Acknowledge a clear choice immediately in this same native audio reply. '+(allowContinue?'Continue or restart allowed.':'Time exhausted: only explicit restart is available.')+' Never begin the scenario or any practice before application authorization. Verified navigation metadata (not prior speech): '+JSON.stringify(resumeNavigationContext(recovery,preview))
 return cue
}

export function resumeNavigationReplyCue(locale,coach,allowContinue,previousCoachId,recovery,preview,{liveNavigation=false}={}){
 const cue=resumeChoiceCue(locale,coach,allowContinue,true,previousCoachId)
 const part=cue.clientContent.turns[0].parts[0]
 const context=resumeNavigationContext(recovery,preview)
 part.text='[APPLICATION RESUME CHOICE — NOT HUMAN SPEECH OR CONSENT] CONTEXTUAL FOLLOW-UP. Respond to the immediately preceding actual microphone utterance in your own character and selected language. Answer a direct question first, briefly and naturally; if appropriate use warm, light humor, never at the speaker’s expense. If asked where we stopped, explain the navigation checkpoint and saved-answer count if known; if no answers are saved, say so without claiming nothing happened. A checkpoint is not the exact previous conversation or proof of practice, readiness or consent. Never invent old words or answers; no prior transcript is provided. If unsure, say so. The single navigation invitation has already been given. Do not ask any further navigation question or request confirmation; answer with a declarative statement, then wait. '+(allowContinue?'A spoken choice is sufficient; keep listening.':'The prior time window has ended; only an explicit restart is available.')+' Do not begin the scenario, change the checkpoint or claim that a choice was accepted. No substantive coaching or exercise before application START or RESUME. Safety and privacy prevail. Never read control markers aloud. Verified navigation metadata (not prior speech): '+JSON.stringify(context)
 if(liveNavigation)part.text+=' After this response remain in LIVE NAVIGATION MODE: respond directly to the next actual question or comment. For an explicit continue/restart choice, acknowledge it immediately once, naturally, using the exact localized standalone acknowledgement: '+JSON.stringify({continue:directResumeAcknowledgementText(locale,'continue'),restart:directResumeAcknowledgementText(locale,'restart')})+'. Wait for the separate authoritative application decision before beginning the scenario.'
 return cue
}

// Navigation acknowledgement is an application turn, not consent or a protocol answer.
// It can play while the journal checkpoint is verified on the same socket.
export function directResumeAcknowledgementText(locale,action){
 if(!['ru','en'].includes(locale)||!['restart','continue'].includes(action))throw Error('NATIVE_RESUME_ACK_INVALID')
 return locale==='ru'?(action==='restart'?'Хорошо, начнём заново.':'Хорошо, продолжим.'):(action==='restart'?'Okay, let’s start again.':'Okay, let’s continue.')
}
// Legacy exact-caption diagnostic; never use it to gate delivered native audio.
// The caller must independently verify the human choice and checkpoint.
export function directResumeAcknowledgementMatches(row,locale,action){
 if(row?.role!=='coach'||row.rejected===true||typeof row.text!=='string'||/[?？¿]/u.test(row.text))return false
 const normalize=text=>text.normalize('NFKC').toLowerCase().replace(/ё/gu,'е').replace(/[’']/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
 return normalize(row.text)===normalize(directResumeAcknowledgementText(locale,action))
}
// The human action is already independently verified by the caller. Reuse
// its delivered native audio independent of wording or optional tool presence.
// Provider completion, playback drain and the journal fence remain mandatory.
export function reuseNativeNavigationAcknowledgement(action,navigation,acknowledgement){
 return Boolean(['continue','restart'].includes(action)&&navigation?.delivered===true&&navigation.rejected!==true&&acknowledgement)
}
export function resumeAcknowledgementCue(locale,action){
 const text=directResumeAcknowledgementText(locale,action)
 return {clientContent:{turns:[{role:'user',parts:[{text:'[APPLICATION NAVIGATION ACKNOWLEDGEMENT — NOT HUMAN SPEECH OR CONSENT] Only when no native spoken reply was delivered (or the choice was manual), say this one standalone acknowledgement in your selected natural voice: "'+text+'". Do not ask a question, greet again, begin the scenario, claim that storage succeeded or start practice. Wait for the separate authoritative application START or RESUME event. Never read this event aloud.'}]}],turnComplete:true}}
}

// Acknowledgement completion requires both a provider turn boundary and audible
// playback drain. A transport change or timeout cannot authorize the scenario.
export function createResumeAcknowledgement({timeoutMs=8000,schedule=setTimeout,cancel=clearTimeout,startOnComplete=false}={}){
 let completed=false,audioSeen=false,drained=false,settled=false,timer
 let resolve
 const promise=new Promise(r=>{resolve=r})
 const finish=value=>{if(settled)return;settled=true;if(timer!==undefined)cancel(timer);resolve(value)}
 // Once Gemini has completed a silent or rejected acknowledgement, no
 // audio can still qualify for that turn. Fail closed immediately and let
 // the existing bounded recovery path keep the independently chosen action.
 const check=()=>{if(completed&&!audioSeen)finish(false);else if(completed&&drained)finish(true)}
 const arm=()=>{if(!settled&&timer===undefined)timer=schedule(()=>finish(false),timeoutMs)}
 if(!startOnComplete)arm()
 return {promise,noteAudio(){audioSeen=true;drained=false},complete(playing){completed=true;drained=!playing;check();if(startOnComplete)arm()},playbackEnd(){drained=true;check()},abort(){finish(false)}}
}

export function sameResume(a,b){return Boolean(a?.kind==='resume'&&b?.kind==='resume'&&a.entry?.id&&a.entry.id===b.entry?.id&&a.entry.revision===b.entry?.revision&&a.cursor===b.cursor&&a.remaining===b.remaining&&a.releaseId===b.releaseId&&a.scenarioReleaseId===b.scenarioReleaseId&&a.originalCoachId===b.originalCoachId&&a.previousCoachId===b.previousCoachId)}

export function resumeChoiceInstruction(){return 'APPLICATION RESUME CHOICE is preliminary navigation only. For the initial cue, speak only the supplied standalone invitation once in the selected natural voice. Never repeat or rephrase it on ambiguous input, a recognition failure, reconnect or a reminder. Keep listening for a spoken choice; buttons are optional and never required after speech. For an application CONTEXTUAL FOLLOW-UP cue, answer the actual preceding microphone question naturally using only its verified navigation metadata, then wait for an explicit choice. Do not invent past conversation. For LIVE NAVIGATION MODE only, respond directly to an actual human question or comment using the already supplied verified metadata. Ordinary conversational speech is permitted without another application cue. For a clear explicit continue or restart choice in LIVE NAVIGATION MODE, speak a short natural acknowledgement immediately in the same native reply, once, using the localized standalone wording supplied by the application, then wait for the authoritative application event; do not claim storage or start the scenario. For older navigation cues without LIVE NAVIGATION MODE, wait for the application follow-up or decision. No human navigation reply alone authorizes the substantive scenario. Its answer is navigation only, not practice consent, a substantive protocol answer or progress. A separate APPLICATION NAVIGATION ACKNOWLEDGEMENT is a fallback only when no native audio reply was delivered or the choice was made on screen. Never repeat a navigation acknowledgement already spoken. When the authoritative event arrives, Phase 0 is permanently closed for that entry. Proceed to the first still-required scenario step without repeating the choice, acknowledgement or greeting; keep any independent work/practice permission. Wait for the separate authoritative application START or RESUME event; do not begin the scenario or any exercise. Never read control events aloud. Safety and privacy restrictions prevail.'}

// A voice token locks the authored scenario. Only historical checkpoints
// with a different edition require a choice before that token is minted.
export function nativeEditionChoiceRequired(recovery,preferredSpec,previousSpec){
 return Boolean(recovery?.kind==='resume'&&previousSpec&&preferredSpec?.releaseId!==previousSpec.releaseId&&recovery.releaseId===previousSpec.releaseId)
}

// Phase 0 is first-party navigation metadata, not a substantive answer.
// Retain initial kind, latest confirmed entry, and number of verified visits.
const entryLabels=Object.freeze({ru:'Фаза 0 — проверка сессии: ',en:'Phase 0 — session entry: '})
const actions=Object.freeze({ru:{new:'Новая сессия',continue:'Продолжение',restart:'Начата заново'},en:{new:'New session',continue:'Continued',restart:'Started again'}})
const entryUUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu
const entryCursor=/^(?:intro|complete|f(?:[0-9]|[1-5][0-9]|6[0-3])|start_permission|coach_reflection|opening_preference|support_focus|neutral_anchor|practice_permission|practice_feedback|practice_followup)$/u
const entryKeys=['action','source','first','visits','previousId','previousRevision','previousCursor','previousElapsed']
const performerSchema='HH_NATIVE_ENTRY_COACH_V2'
const performerKeys=[...entryKeys,'schema','coachId']
export function validNativeEntryCheck(value,sessionId){
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const keys=Object.hasOwn(value,'schema')?performerKeys:entryKeys
 if(Object.keys(value).length!==keys.length||!keys.every(k=>Object.hasOwn(value,k))||keys===performerKeys&&(value.schema!==performerSchema||!PUBLIC_COACH_PERSONA_IDS.includes(value.coachId))||typeof sessionId!=='string'||!entryUUID.test(sessionId)||!['new','continue','restart'].includes(value.action)||!['new','restart','legacy'].includes(value.first)||!Number.isSafeInteger(value.visits)||value.visits<1)return false
 const {action,source,first,visits,previousId,previousRevision,previousCursor,previousElapsed}=value
 if(action==='new')return source==='automatic'&&first==='new'&&visits===1&&[previousId,previousRevision,previousCursor,previousElapsed].every(v=>v===null)
 if(!['voice','manual'].includes(source)||typeof previousId!=='string'||!entryUUID.test(previousId)||!Number.isSafeInteger(previousRevision)||previousRevision<1||typeof previousCursor!=='string'||!entryCursor.test(previousCursor)||!(previousElapsed===null||Number.isSafeInteger(previousElapsed)&&previousElapsed>=0&&previousElapsed<=1200))return false
 return action==='restart'?first==='restart'&&visits===1&&previousId!==sessionId:previousId===sessionId&&(first==='legacy'||visits>=2)
}
export function createNativeEntryCheck({sessionId,action,source,checkpoint=null,previous=null,coachId=null}){
 if(previous!==null&&!validNativeEntryCheck(previous,sessionId))throw Error('NATIVE_ENTRY_CHECK_PREVIOUS')
 const value={action,source,first:action==='continue'?previous?.first??'legacy':action,visits:action==='continue'?(previous?.visits??0)+1:1,previousId:checkpoint?.entry?.id??null,previousRevision:checkpoint?.entry?.revision??null,previousCursor:checkpoint?.cursor??null,previousElapsed:checkpoint?.elapsed??null,...(coachId!==null?{schema:performerSchema,coachId}:{})}
 if(!validNativeEntryCheck(value,sessionId))throw Error('NATIVE_ENTRY_CHECK_INVALID')
 return Object.freeze(value)
}
export function nativeEntryCheckLine(value,sessionId,locale){
 if(!validNativeEntryCheck(value,sessionId)||!entryLabels[locale])throw Error('NATIVE_ENTRY_CHECK_INVALID')
 const ordered=Object.fromEntries((value.schema===performerSchema?performerKeys:entryKeys).map(k=>[k,value[k]]))
 return entryLabels[locale]+actions[locale][value.action]+' · '+JSON.stringify(ordered)
}
export function readNativeEntryCheck(text,sessionId,locale){
 if(typeof text!=='string'||!entryLabels[locale])throw Error('NATIVE_ENTRY_CHECK_INVALID')
 const blocks=text.split('\n\n'),markers=blocks.filter(b=>Object.values(entryLabels).some(prefix=>b.startsWith(prefix)))
 if(!markers.length)return {check:null,text}
 if(markers.length!==1||markers[0]!==blocks[1]||!markers[0].startsWith(entryLabels[locale]))throw Error('NATIVE_ENTRY_CHECK_INVALID')
 const split=markers[0].indexOf(' · ')
 const value=JSON.parse(markers[0].slice(split+3))
 if(nativeEntryCheckLine(value,sessionId,locale)!==markers[0])throw Error('NATIVE_ENTRY_CHECK_INVALID')
 return {check:Object.freeze(value),text:[blocks[0],...blocks.slice(2)].join('\n\n')}
}
export function nativeEntryCheckLabel(check,locale){
 if(!check||!actions[locale]?.[check.action])return ''
 const source=locale==='ru'?{automatic:'автоматически',voice:'подтверждено голосом',manual:'подтверждено вручную'}:{automatic:'automatic',voice:'confirmed by voice',manual:'confirmed manually'}
 return actions[locale][check.action]+' · '+source[check.source]
}
