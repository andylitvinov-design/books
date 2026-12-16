import {scenarioModuleRequiresDedicatedRuntime} from './scenario-module-catalog.mjs'
import {COACHING_STAGE_COVERAGE_RULE,RELAX_DIALOGUE_PRIORITY_RULE} from './coach-dialogue-mode.mjs'
import {coachModuleVoiceLocaleAllowed} from './coach-module-admission.mjs'
import {COACH_LIVE_BACKGROUND_INSTRUCTION,buildCoachBackgroundAccent} from './coach-background-director.mjs'
import {GEMINI_DIRECT_SESSION_MAX_MS} from './gemini-live-transport.mjs'
import {buildCoachGraphLiveHint} from './coach-personality-graph.mjs'
import {clarityDialogueScope,clarityPlaybackRelease} from './clarity-dialogue-scope.mjs'
import {clarityReleaseClosing} from './clarity-scenario-releases-content.mjs'
import {selectCourseFieldRepair} from './coach-field-repair.mjs'
import {ANTI_STRESS_SESSION_IDS,coachVoiceModeForScenario} from './coach-program-mode.mjs'
import {antiStressLiveInstruction,MY_GROUND_TEMPLATE_VERSION} from './anti-stress-course.mjs'
import {antiStressRunBinding,antiStressRunCredentialWindow} from './anti-stress-runs.mjs'
import {coachAudioReceipt,coachAudioSilenceMs} from './coach-audio-wire.mjs'
import {coachVoiceDeliveryReceipt} from './coach-live-voice-profiles.mjs'
import {clarityCourseDay} from './clarity-course.mjs'
import {clarityRunCredentialWindow,isClarityRunId} from './clarity-course-runs.mjs'
import {COACH_PERSONAL_EXAMPLE_DIRECT} from './coach-personal-example.mjs'
import {COACH_FORWARD_DIALOGUE_RULE,coachDialoguePolicy,unsolicitedCoachExitOffer} from './unified-coach-policy.mjs'
import {COACH_CONVERSATION_NEEDS_INSTRUCTION} from './coach-conversation-needs.mjs'
import {appendCoachLiveDeliveryFeedback} from '../personal-coaching/coach-quality-rubric.mjs'
import {inspectScenarioDrift,appendScenarioDriftGuidance} from './coach-scenario-drift.mjs'
import {coachingBrainSafety,coachingBrainBoundary} from '../personal-coaching/coaching-brain.mjs'
import {expressInstruction,COACH_EXPRESS_SECONDS} from './coach-express-intro.mjs'
import {PUBLIC_COACH_RAIL_IDS,COACH_SAFETY_RULES} from './persona-registry.mjs'
import {compileCoachLivePrompt,coachLiveSessionLanguageInstruction,partitionCoachLivePolicy} from './coach-live-prompt.mjs'
/**
 * Free Gemini Live: a real duplex AUDIO transport, not another TTS/replay call.
 * Ephemeral token is provisioned only for an authenticated/consented actor.
 * All model/persona/method/voice instructions are locked server-side.
 * Free issuance never upgrades on failure. Anti-Stress uses a separate
 * private entry point and the same model-locked token encoding.
 */
import {setTimeout as wait} from 'node:timers/promises'
import {geminiCoachTextConfig,validGeminiCoachApiKey} from './gemini-coach-text.mjs'
import {geminiCoachLiveConfig} from './gemini-live-provider.mjs'
import {allowedGeminiCoachVoice,lockedCoachSessionVoice,coachLiveVocalDelivery} from './gemini-voice-catalog.mjs'
import {getCoachPersona,buildCoachBehaviorPolicy} from './persona-registry.mjs'
import {COACH_STYLE_MOVES} from './conversational-persona.mjs'
import {normalizeGenerativeCoachInput} from './generative-persona.mjs'
import {COACH_PROTOCOL_VERIFICATION_INSTRUCTION} from './coach-protocol-relevance.mjs'
import {coachSessionDirective} from './coach-session-director.mjs'
import {withCoachLivePersonality} from './coach-personality-live.mjs'
import {advanceCoachSession} from './session-authority.mjs'
import {coachMethodAuthorityInput} from './method-session-transport.mjs'
import {coachSessionProgress} from './coach-session-progress.mjs'
import {coachOpeningLiveInstruction,coachOpeningProgress,coachOpeningNextReply,coachOpeningFocusExchange} from './coach-opening-protocol.mjs'
import {COACH_PRECONSULTING_GUIDANCE} from './coach-preconsulting.mjs'
import {coachProfileProgress,coachProfileNextReply} from './coach-profile-intake.mjs'
import {normalizeCoachCourseSessionId,coachCourseLiveInstruction} from './coach-course-journey.mjs'
import {normalizeThematicConversationVersion} from './session-blueprint.mjs'
import {geminiInputTranscriptionConfig} from './gemini-live-transport.mjs'
import {courseQuestionOutOfOrder,coachCourseCheckpointGuidance,coachCourseIndependentQuestion,coachSessionAllowsProfile,resolveCoachDialogueCourseContract} from './coach-course-protocol-schema.mjs'
import {selectCoachMethodStep,vetoMethodStepQuestion} from './method-protocol-v4.mjs'

export const GEMINI_FREE_LIVE_MODEL='gemini-3.1-flash-live-preview'
export const GEMINI_FREE_LIVE_MAX_SECONDS=20*60
const tokenEndpoint='https://generativelanguage.googleapis.com/v1beta/auth_tokens'
// REST AuthToken.fieldMask overwrites these WebSocket setup fields, including
// defaults for omitted fields such as tools. Keep this list in sync with v1beta
// BidiGenerateContentSetup. Only sessionResumption (its handle) is client-set.
const serverLockedLiveFields=[
  'model','generationConfig','systemInstruction','tools','realtimeInputConfig',
  'contextWindowCompression','inputAudioTranscription','outputAudioTranscription',
  'proactivity','historyConfig','labels',
].join(',')
const localeNames={en:'English',ru:'Russian',es:'Spanish'}
// Retired archive field names are accepted only for compatibility with cached
// clients. Neither value is inspected, copied, or used to mint a Free Live token.
const starts=new Set(['personaId','locale','settings','voiceName','consent','voiceConsent','trainingUseConsent','openingPrior','allowOpeningPrior','courseSessionId','courseScenarioVersion','dialogueRelease'])
const checkpoints=new Set(['personaId','locale','settings','message','turns','elapsedSeconds','consent','voiceConsent','trainingUseConsent','openingHistory','openingPrior','allowOpeningPrior','courseSessionId','courseScenarioVersion','dialogueRelease','characterSeenIds','contactElapsedSeconds'])
const settingNames=new Set(['warmth','directness','pace','depth','questionsPerTurn'])
const isRecord=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)

// Fixed, non-sensitive readiness reason; no raw keys or customer context.
export function geminiFreeLiveUnavailableReason(env={}){
  if(!geminiCoachTextConfig(env,'gemini_free'))return 'free_model_unverified'
  if(env.HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED!=='true')return 'live_not_enabled'
  if(env.HH_COACHING_BRAIN_ENABLED!=='true')return 'director_not_enabled'
  if(env.HH_COACHING_LIVE_VOICE_ENABLED!=='true'||
     env.HH_COACHING_LIVE_VOICE_APPROVED!=='true')return 'live_voice_not_approved'
  return null
}
export function geminiFreeLiveConfig(env={}){
  if(geminiFreeLiveUnavailableReason(env))return null
  return {provider:'gemini_live_free',model:GEMINI_FREE_LIVE_MODEL,
    apiKey:geminiCoachTextConfig(env,'gemini_free').apiKey}
}
function checkCommon(body,keys,trainingUseConsent=true){
  if(!isRecord(body)||Object.keys(body).some(key=>!keys.has(key))||
      !getCoachPersona(body.personaId)||!Object.hasOwn(localeNames,body.locale)||
      body.consent!==true||body.voiceConsent!==true||body.trainingUseConsent!==trainingUseConsent||
      !isRecord(body.settings||{})||Object.keys(body.settings||{}).some(key=>!settingNames.has(key)))
    throw Error('GEMINI_LIVE_REQUEST_INVALID')
}
export function normalizeGeminiFreeLiveStart(body,options){
  if(scenarioModuleRequiresDedicatedRuntime(body?.courseSessionId))throw Error('GEMINI_LIVE_REQUEST_INVALID')
  return normalizeGeminiLiveStart(body,options,true)
}
export function normalizeGeminiAntiStressLiveStart(body,options){
  const courseSessionId=body?.courseSessionId
  if(!ANTI_STRESS_SESSION_IDS.includes(courseSessionId))throw Error('GEMINI_LIVE_REQUEST_INVALID')
  return {...normalizeGeminiLiveStart({...body,courseSessionId:undefined},options,false),courseSessionId}
}
function normalizeGeminiLiveStart(body,{methodSession=null,courseTemplate,decidedFieldIds}={},trainingUseConsent){
  checkCommon(body,starts,trainingUseConsent)
  if(!coachModuleVoiceLocaleAllowed(body.personaId,body.locale,body.voiceName)||!allowedGeminiCoachVoice(body.personaId,body.voiceName))
    throw Error('GEMINI_LIVE_VOICE_INVALID')
  const dialogueScope=clarityDialogueScope(body.courseSessionId,body.dialogueRelease,'GEMINI_LIVE_REQUEST_INVALID')
  const policy=buildCoachBehaviorPolicy(body.personaId,body.settings||{},body.locale,dialogueScope)
  if(!policy)throw Error('GEMINI_LIVE_REQUEST_INVALID')
  if(methodSession&&methodSession.personaId!==body.personaId)throw Error('GEMINI_LIVE_REQUEST_INVALID')
  if(resolveCoachDialogueCourseContract(body.courseSessionId,body.locale,body.courseScenarioVersion,dialogueScope.dialogueRelease,courseTemplate).kind==='course-unavailable')
    throw Error('GEMINI_LIVE_REQUEST_INVALID')
  const restored=methodSession?.recoveryDecision
    ?selectCoachMethodStep(methodSession.methodId,{authoritativeEvidence:methodSession.evidence}):null
  return {...dialogueScope,...(courseTemplate?{courseTemplate,decidedFieldIds}:{}),personaId:body.personaId,locale:body.locale,voiceName:lockedCoachSessionVoice(body.personaId,body.locale)||body.voiceName,policy,
    courseSessionId:normalizeCoachCourseSessionId(body.courseSessionId),
    ...(body.courseScenarioVersion?{courseScenarioVersion:normalizeThematicConversationVersion(body.courseSessionId,body.courseScenarioVersion)}:{}),
    ...(methodSession?{authoritativeMethodId:methodSession.methodId}:{}),
    ...(restored?{restoredMethod:{stepId:restored.methodStepId,missing:restored.missing,
      move:methodSession.noAdvice?'listen_without_advice':restored.interventionId}}:{})}
}

// This separate path can only be selected by a trusted internal caller.
// The public normalizer still rejects unregistered Anti-Stress session IDs.
function therapyLiveInstruction(value){
 const {personaId,locale,policy,courseSessionId,voiceName,courseScenarioVersion}=value
 const profile=partitionCoachLivePolicy(policy.systemInstructions,COACH_SAFETY_RULES)
 return compileCoachLivePrompt({
  personality:profile.personality,behavior:profile.behavior,dialogue:[RELAX_DIALOGUE_PRIORITY_RULE,COACH_LIVE_BACKGROUND_INSTRUCTION,COACH_CONVERSATION_NEEDS_INSTRUCTION,"EMPATHIC RESPONSE FIRST — respond to the actual meaning and feeling (tentatively if uncertain) before any next question or confirmation, in the same continuous native audio reply. Let the context determine the length and rhythm; never merely say understood, repeat the answer, or praise. Let the reaction flow naturally into a short pause and, if useful and welcome, one relevant scenario question or clarification; no separate generated reply or artificial playback pause. A question alone is never a valid response to a substantive answer. If the client is tired, distressed, uncertain, asks for rest or wants to speak more, prioritize contact, validation and silence rather than the next checklist item. Example in Russian: client says «Мне всё надоело, хочу отдохнуть». Coach: «Похоже, вы очень устали от постоянной необходимости что-то делать. Сейчас можно ничего не решать». Pause. If welcome, ask «Что помогло бы вам немного выдохнуть сейчас?» Do not recite this example. Direct requests, corrections, refusal, explicit consent gates and urgent safety take precedence; never ask again just to fill time.",'You are an AI support character, not a clinician. Speak softly and slowly, with natural space for silence. Listen without interrupting. Never fill a pause with repeated questions. Guide only one consented cue at a time; pause, decline and stop are valid choices.',],
  speech:[coachLiveSessionLanguageInstruction(locale),'Voice identity: '+coachLiveVocalDelivery(personaId,locale,voiceName,'therapy',value.voiceDeliveryProfile,{fallbackSpeechStyle:true,voicePreferences:value.policy.voicePreferences})+'. Keep the approved voice; therapeutic pacing and safety take priority over character interventions.', 'Speak in '+localeNames[locale]+'. Keep ordinary replies brief, at most one question, and allow silence. Never diagnose or offer medical prescriptions.'],
  scenario:[antiStressLiveInstruction(courseSessionId,locale,{version:courseScenarioVersion,template:value.protocolTemplate}),'The therapeutic course takes priority over the persona method, goal discovery and ordinary coaching timebox. Do not suggest GROW or a personal profile assessment as a substitute.',],
  protocol:['For a protocol field when it is welcome, ask its authored question exactly, then after an actual answer use one confirmation question with the exact client words: '+({en:'I recorded: [exact answer]. Is that correct?',ru:'Я записал: [точный ответ]. Верно?',es:'He anotado: [respuesta exacta]. ¿Es correcto?'}[locale])+'. Wait for the client to explicitly confirm or correct. Do not force the checklist, add questions to silence, or imply that an answer was saved or verified. Safety and refusal override this pattern.',
  ...(courseScenarioVersion===MY_GROUND_TEMPLATE_VERSION?[
   'If a single clear finalized answer to an authored text question contains two or three distinctly stated facts, use the same review question but group them: each item uses the exact localized protocol field label, a colon, and one whole verbatim client clause, separated by semicolons. Use distinct fields and literal non-overlapping clauses. Do not use this group for permission, ratings, safety, or choices. Wait for the client to say yes or skip. A refusal or correction is not agreement. Do not announce that a proposal was saved.'
  ]:[]),
  'Use the current application Director checkpoint only as guidance, not as evidence of consent or completion. Never assume saved personal information, confirmed images or scores. Refer only to verified, explicitly permitted client context. No private context is included in this token.',],tools:[],guardrails:profile.guardrails,
  startFinish:['A connection or app start is not consent. On a genuinely new entry invite the still-required independent start or practice permission and wait for actual assent. On a verified application continuation, do not ask whether to continue or restart or require readiness to resume again. Preserve any still-required separate permission before practice. Do not announce progress, practice success, diagnosis or treatment. If distress worsens stop the exercise; if there is urgent danger use the existing safety path and encourage human support.',]
 })
}

export function expressLiveApproved(env={}, {syntheticFixture=false}={}){
  // The direct socket fixture cannot enforce the active session cutoff upstream.
  // Public activation requires a privacy-eligible server-owned express relay.
  return syntheticFixture===true&&env.NODE_ENV==='test'&&env.HH_MY_COACH_EXPRESS_FREE_APPROVED==='true'&&Boolean(geminiFreeLiveConfig(env))
}
export function normalizeExpressLiveStart(body){
  if(!isRecord(body)||!PUBLIC_COACH_RAIL_IDS.includes(body.personaId)||
      Object.hasOwn(body,'courseScenarioVersion')||Object.hasOwn(body,'courseSessionId')||Object.hasOwn(body,'openingPrior')||Object.hasOwn(body,'allowOpeningPrior'))
    throw Error('GEMINI_LIVE_REQUEST_INVALID')
  return {...normalizeGeminiFreeLiveStart(body),expressIntro:true,courseSessionId:null}
}
// Separate voice mode from lease/transport admission; use admitted metadata only.
const liveVoiceMode=value=>coachVoiceModeForScenario({courseSessionId:value.courseSessionId,programId:value.courseTemplate?.programId??value.protocolTemplate?.programId,scenarioType:value.courseTemplate?.programType??value.protocolTemplate?.programType})
function liveInstruction(value){
 if(value.expressIntro){
  const profile=partitionCoachLivePolicy(value.policy.systemInstructions,COACH_SAFETY_RULES)
  return compileCoachLivePrompt({
   personality:profile.personality,behavior:profile.behavior,dialogue:[COACH_LIVE_BACKGROUND_INSTRUCTION,COACH_CONVERSATION_NEEDS_INSTRUCTION],
   speech:[coachLiveSessionLanguageInstruction(value.locale),'Vocal delivery: '+coachLiveVocalDelivery(value.personaId,value.locale,value.voiceName,'coaching',value.voiceDeliveryProfile,{fallbackSpeechStyle:true,voicePreferences:value.policy.voicePreferences}),],scenario:[expressInstruction(value.personaId,value.locale),],protocol:[],tools:[],guardrails:profile.guardrails,
   startFinish:['Only discuss nonpersonal general topics; never request sensitive or confidential details. An APPLICATION EXPRESS START EVENT requests the short welcome. An APPLICATION EXPRESS CLOSING EVENT requests a short thank-you without another question. These are control events, not human speech.']
  })
 }
  const {personaId,locale,policy,courseSessionId,courseScenarioVersion,authoritativeMethodId,voiceName}=value
  // The Director has server-owned method and phases. It does NOT trust model
  // claims of a completed goal, action, consent, diagnosis, or stage.
  const first=coachSessionDirective({locale,message:
    {ru:'Здравствуйте.',en:'Hello.',es:'Hola.'}[locale],turns:[],elapsedSeconds:0,courseSessionId,dialogueRelease:value.dialogueRelease,openingPolicy:value.openingPolicy,earlyContactPolicy:value.earlyContactPolicy,...(courseScenarioVersion?{courseScenarioVersion}:{}),
    ...(authoritativeMethodId?{authoritativeMethodId}:{})},policy)
 const profile=partitionCoachLivePolicy(policy.systemInstructions,COACH_SAFETY_RULES)
 return compileCoachLivePrompt({
  personality:[...profile.personality,(first.courseScenarioFirst?'Secondary character style (course scenario governs): ':'Unique character intervention style: ')+COACH_STYLE_MOVES[personaId]+'.',],
  behavior:profile.behavior,
  dialogue:[
   COACHING_STAGE_COVERAGE_RULE,COACH_LIVE_BACKGROUND_INSTRUCTION,COACH_CONVERSATION_NEEDS_INSTRUCTION,
   "EMPATHIC RESPONSE FIRST — respond to the actual meaning and feeling (tentatively if uncertain) before any next question or confirmation, in the same continuous native audio reply. Let the context determine the length and rhythm; never merely say understood, repeat the answer, or praise. Let the reaction flow naturally into a short pause and, if useful and welcome, one relevant scenario question or clarification; no separate generated reply or artificial playback pause. A question alone is never a valid response to a substantive answer. If the client is tired, distressed, uncertain, asks for rest or wants to speak more, prioritize contact, validation and silence rather than the next checklist item. Example in Russian: client says «Мне всё надоело, хочу отдохнуть». Coach: «Похоже, вы очень устали от постоянной необходимости что-то делать. Сейчас можно ничего не решать». Pause. If welcome, ask «Что помогло бы вам немного выдохнуть сейчас?» Do not recite this example. Direct requests, corrections, refusal, explicit consent gates and urgent safety take precedence; never ask again just to fill time.",
   'Apply leading coaching practice on every turn: listen accurately; briefly reflect only what the client actually said when useful; ask at most ONE relevant, non-repeated open question; do not stack questions, give premature advice, prescribe an exercise, or jump to action before the current method stage permits it. A question is not mandatory on every turn.',
   'Listen without interrupting the human. When they begin speaking, STOP your audio and listen. A correction or a request to stop always wins. Allow brief thinking pauses; do not treat coughs, sneezes, breathing or background noises as meaningful replies or evidence of consent.',
   'Speak naturally with a calm, responsive rhythm, short varied sentences and natural space for silence. Avoid formulaic praise, repeated confirmations or artificial empathy. Do not pressure the listener to answer quickly.',
    'Answer direct questions first. In ordinary substantive coaching, CHARACTER FIRST: make the first suitable spoken sentence a brief contextual reaction expressing this character’s personal stance, not a generic acknowledgement or repeated client words. Use a natural length for the client’s thought, with a supportive reaction and AT MOST ONE authorized question when useful. Include an occasional fitting character phrase inside the reaction, never as a third speech or a separate slogan. Exact required questions, explicit consent, safety, refusals and direct answers override phrasing; administrative opening gates do not prohibit a brief topic-specific reaction before the one required question. Never push or repeat a questionnaire.',
   COACH_FORWARD_DIALOGUE_RULE,
   'For example, after a report of tiredness first acknowledge the exhaustion concretely, pause, and only if welcome ask what is taking their energy. Use the relevant current gate or topic instead of these examples if different. After unclear speech ask for a brief clarification, not an exit choice. If the current gate requires agreement, ask only for that agreement; never infer it.'
  ],
  speech:['LIVE FREE GEMINI: stream a naturally spoken conversation in '+localeNames[locale]+
      '. You are an AI character, never a human therapist. No JSON, markdown, labels, fake speech effects, or monologues.',
   'Vocal delivery: '+coachLiveVocalDelivery(personaId,locale,voiceName,liveVoiceMode(value),value.voiceDeliveryProfile,{fallbackSpeechStyle:true,voicePreferences:value.policy.voicePreferences})+'. Keep the same approved character voice throughout the session; do not imitate another voice or reintroduce yourself.',
   coachLiveSessionLanguageInstruction(locale),],
  scenario:[
   COACH_PRECONSULTING_GUIDANCE,
    coachCourseLiveInstruction(courseSessionId,locale,courseScenarioVersion,value.dialogueRelease,value.courseTemplate||value.protocolTemplate,value.decidedFieldIds),
   'LIVE DIRECTOR CONTROL — background protocol oversight only. The locked course/method is the roadmap; Gemini owns the current conversation. An APPLICATION DIRECTOR CHECKPOINT is optional advice about a significant gap, never the required script or an instruction to open a new turn. Immediate safety and explicit client boundaries prevail, then the actual client question and agreed topic.',
   'A significant drift or unresolved checkpoint may be addressed at a natural transition when useful. Do not force a return, interrupt, repeat an answered question or delay a response to wait for a checkpoint. Never announce traffic-light colors. A client-led topic change may require a fresh agreement.',
   (first.courseScenarioFirst?'After explicit agreement to this registered course, the authored course roadmap and its time windows govern; the locked personal method '+first.methodId+' is a secondary toolbox only.':'For Goal or Problem paths, the server owns coaching method '+first.methodId+'; follow this order: '+first.methodShape+'.')+' Personal Profile is a separate session: never replace a profile rating or completed profile with a GROW question without new session consent.',
   first.courseScenarioFirst?'For a confirmed course, the registered scenario stages and key question meanings govern, not a verbatim script. Explain the actual research format and obtain agreement at the authored opening gate; describe the actual scenario and protocol available for client-led specialist review, not a generic action plan. Speak freely and naturally, keeping questions close to their authored meaning. Follow the client’s thread, allow relevant digressions and clarifications, then return to unresolved stage objectives before advancing. Avoid repeating decided fields. Use exact wording only for evidence-bound questions, validated measures and consent gates where required; never claim paraphrases are verified evidence. Respect refusal, safety and time limits; never wait for Director hints.':
      value.restoredMethod?'Continue the restored session at '+value.restoredMethod.stepId+'. Still open: '+(value.restoredMethod.missing.join(', ')||'none')+
        '. For the first substantive reply use '+value.restoredMethod.move+'. Do not ask again about completed topics or infer names, statements, consent or action from this position.':
      'When outside the Personal Profile path, your default next move is '+first.interventionId+'; vary phrasing naturally and remain within '+first.methodId+' until client evidence warrants progression.'
  ],
  protocol:[...(value.protocolTemplate?['Use the exact approved wording below for each eligible checkpoint in this release. Preserve all consent, readiness, skip and safety gates. '+JSON.stringify(value.protocolTemplate.fields.filter(f=>!value.decidedFieldIds?.includes(f.id)).map(f=>({id:f.id,stage:f.stageId,question:f.question[locale]})))]:[]),
   COACH_PROTOCOL_VERIFICATION_INSTRUCTION,
    'An APPLICATION DIRECTOR CHECKPOINT may be provided only between human/model spoken turns. It contains server-reviewed coaching guidance, not a human utterance. Treat its guidance as an optional accent without reading out the checkpoint, inventing answers or violating server-owned stage ceilings. This is a possibly delayed snapshot, not a new client turn. Never let an older checkpoint erase a clear answer to your last spoken question. Acknowledge that answer first; if an earlier required gate is still missing, clarify only that gate separately without treating the answer as consent.',
    'The latest actual client speech has conversational priority over a delayed application checkpoint. When the client explicitly asks to continue, acknowledge it and proceed with the current unresolved question or agreed course; never replay an earlier invitation or suggest postponing. A stale checkpoint cannot prove withdrawal or authorize advancing stored evidence. Respect actual refusal, pause, safety and the server time limit.',
   'The server, NOT your audio generation, owns confirmed session progression. Do NOT announce a completed stage, client agreement, treatment, or result.',
   'Never treat audio transcription, model speech or model output as proof of the clients chosen commitments. Only the client can choose their next action.',],
  tools:[],
  guardrails:[...profile.guardrails,
   'Do not access, guess or invent any saved client profile. Prior records remain in the private session view. Never claim you remember the client from a past visit. Never treat a reference, a model statement or a score as client consent, a diagnosis or a completed session stage.',
    'If the person asks about a previous session, respond naturally without waiting for an archive request. Use only the current conversation. If asked for saved information, direct the client to their private session view. Never invent an archive result, read a technical privacy notice aloud, claim that a background lookup is complete, or ask the person to wait.',
   'Do not pressure a client to act, reveal trauma, commit to a plan, or disclose sensitive information. Do not diagnose, promise outcomes, or offer medical prescriptions.',
   'If the client asks to end or there is a safety emergency, stop regular coaching and encourage qualified human or emergency assistance when appropriate.',],
  startFinish:[coachOpeningLiveInstruction(personaId,locale,value),
   'A transport reconnect is never a new coaching meeting. Keep the last established name, topic and opening step; never ask again for a confirmed name. A topic such as money, love or work is not a name. If the name is unknown, use no name. A Director checkpoint explicitly separates confirmed identity from coaching focus; do not reinterpret the focus as a name.',
   'An APPLICATION START EVENT may arrive after the person taps Play. This is an app control signal, NOT human speech, consent, a name, or evidence for progress. Speak only the short in-session line specified in MANDATORY OPENING FIRST, exactly once, without introducing yourself again or adding another question. Wait for actual human speech before advancing.',]
 },{courseSessionId})
}

export function geminiFreeLiveSetup(input,{trustedTherapy=false}={}){
  if(scenarioModuleRequiresDedicatedRuntime(input?.courseSessionId))throw Error('GEMINI_LIVE_REQUEST_INVALID')
  if(!input||!coachModuleVoiceLocaleAllowed(input.personaId,input.locale,input.voiceName)||!allowedGeminiCoachVoice(input.personaId,input.voiceName)||
    !Object.hasOwn(localeNames,input.locale)||!input.policy)
    throw Error('GEMINI_LIVE_REQUEST_INVALID')
  const therapy=ANTI_STRESS_SESSION_IDS.includes(input.courseSessionId)
  if(therapy!==trustedTherapy)throw Error('GEMINI_LIVE_REQUEST_INVALID')
  // Token constraints fix these fields independently of the socket request.
  return {
    model:'models/'+GEMINI_FREE_LIVE_MODEL,
    responseModalities:['AUDIO'],
    systemInstruction:{parts:[{text:therapy?therapyLiveInstruction(input):liveInstruction(input)}]},
    speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:lockedCoachSessionVoice(input.personaId,input.locale)||input.voiceName}}},
    inputAudioTranscription:geminiInputTranscriptionConfig(input.locale),
    outputAudioTranscription:{},
    realtimeInputConfig:{
      automaticActivityDetection:{startOfSpeechSensitivity:'START_SENSITIVITY_HIGH',
        endOfSpeechSensitivity:'END_SENSITIVITY_LOW',prefixPaddingMs:160,
        silenceDurationMs:coachAudioSilenceMs(therapy?'therapy':'coaching')},
      activityHandling:'START_OF_ACTIVITY_INTERRUPTS',
    },
    sessionResumption:{},
    contextWindowCompression:{slidingWindow:{}},
    // This model defaults to minimal thinking for speech latency; an
    // unverified level enum must not break session token creation.
    generationConfig:{maxOutputTokens:1100},
  }
}

export async function issueGeminiFreeLiveToken(config,start,{
  antiStressLease=null,...options
}={}){
  if(config?.provider!=='gemini_live_free'||config.model!==GEMINI_FREE_LIVE_MODEL||
    !validGeminiCoachApiKey(config.apiKey))throw Error('GEMINI_LIVE_DISABLED')
  if(ANTI_STRESS_SESSION_IDS.includes(start?.courseSessionId)||antiStressLease!==null)
    throw Error('GEMINI_LIVE_PRIVATE_PROVIDER_REQUIRED')
  return issueBoundGeminiLiveToken(config,start,options)
}

function geminiAntiStressLiveConfig(env={}){
  const config=geminiCoachLiveConfig(env)
  return config?.model===GEMINI_FREE_LIVE_MODEL&&config.apiKey!==env.HH_GEMINI_FREE_API_KEY?config:null
}

export const geminiAntiStressLiveConfigured=env=>geminiAntiStressLiveConfig(env)!==null

export async function issueGeminiAntiStressLiveToken(env,start,options={}){
  const config=geminiAntiStressLiveConfig(env)
  if(!config)throw Error('GEMINI_LIVE_PRIVATE_PROVIDER_REQUIRED')
  if(!ANTI_STRESS_SESSION_IDS.includes(start?.courseSessionId))throw Error('GEMINI_LIVE_REQUEST_INVALID')
  return issueBoundGeminiLiveToken(config,start,options)
}

async function issueBoundGeminiLiveToken(config,start,{
  fetcher=globalThis.fetch,signal,now=Date.now(),clarityLease=null,antiStressLease=null,directLease=null,
  pause=milliseconds=>wait(milliseconds,undefined,{signal})
}={}){
  const therapy=ANTI_STRESS_SESSION_IDS.includes(start?.courseSessionId)
  if(therapy&&!antiStressLease)throw Error('GEMINI_LIVE_ANTI_STRESS_LEASE_REQUIRED')
  if((!therapy&&antiStressLease)||(therapy&&clarityLease))throw Error('GEMINI_LIVE_REQUEST_INVALID')
  // A Clarity mint must never silently fall back to a fresh full window.
  // The future trusted adapter supplies a persisted account-wide lease and
  // holds its mint lock until the possible expiry is durably reserved.
  // Browser request normalization cannot supply this server-only option.
  const day=clarityCourseDay(start.courseSessionId)
  if(day&&!clarityLease)throw Error('GEMINI_LIVE_CLARITY_LEASE_REQUIRED')
  if(!day&&clarityLease)throw Error('GEMINI_LIVE_REQUEST_INVALID')
  let window
  if(directLease!==null){
    const {reservedAtMs,expiresAtMs}=directLease
    const connectUntil=Math.min(reservedAtMs+45000,expiresAtMs)
    if(day||therapy||!Number.isSafeInteger(now)||!Number.isSafeInteger(reservedAtMs)||
      !Number.isSafeInteger(expiresAtMs)||reservedAtMs<0||now<reservedAtMs||now>=connectUntil||
      expiresAtMs-reservedAtMs>GEMINI_DIRECT_SESSION_MAX_MS)
      throw Error('GEMINI_LIVE_DIRECT_LEASE_REJECTED')
    window={expiresAt:new Date(expiresAtMs).toISOString(),newSessionExpireTime:new Date(connectUntil).toISOString()}
  }
  if(day){
    try{
      // The durable reservation, not this later mint call, owns the expiry.
      // An internal lease is not accepted from normalized browser JSON.
      if(!isClarityRunId(clarityLease.leaseId)||clarityLease.day!==day||
        !Number.isSafeInteger(now)||!Number.isSafeInteger(clarityLease.now)||now<clarityLease.now)
        throw Error('CLARITY_LEASE_INVALID')
      window=clarityRunCredentialWindow(clarityLease.run,{day,protocolId:clarityLease.protocolId,now:clarityLease.now,
        previousCredentialExpiresAt:clarityLease.previousCredentialExpiresAt,allowanceExpiresAtMs:clarityLease.allowanceExpiresAtMs})
      if(clarityLease.expiresAt!==window.expiresAt||
        clarityLease.newSessionExpireTime!==window.newSessionExpireTime||
        now>=Date.parse(window.newSessionExpireTime))throw Error('CLARITY_LEASE_INVALID')
    }catch{throw Error('GEMINI_LIVE_CLARITY_LEASE_REJECTED')}
  }
  if(therapy){
    try{
      if(!isClarityRunId(antiStressLease.leaseId)||antiStressLease.sessionId!==start.courseSessionId||!Number.isSafeInteger(now)||!Number.isSafeInteger(antiStressLease.now)||now<antiStressLease.now)throw Error('LEASE_INVALID')
      window=antiStressRunCredentialWindow(antiStressLease.run,{sessionId:start.courseSessionId,protocolId:antiStressLease.protocolId,now:antiStressLease.now,previousCredentialExpiresAt:antiStressLease.previousCredentialExpiresAt,allowanceExpiresAtMs:antiStressLease.allowanceExpiresAtMs})
      if(antiStressLease.reservedExpiresAt!==window.expiresAt||antiStressLease.expiresAt!==window.expiresAt||antiStressLease.newSessionExpireTime!==window.newSessionExpireTime||now>=Date.parse(window.newSessionExpireTime))throw Error('LEASE_INVALID')
    }catch{throw Error('GEMINI_LIVE_ANTI_STRESS_LEASE_REJECTED')}
  }
  const setupStart=therapy?{...start,protocolTemplate:antiStressLease.run.protocolTemplates?.find(t=>t.sessionId===start.courseSessionId),courseScenarioVersion:antiStressRunBinding(antiStressLease.run,start.courseSessionId,antiStressLease.protocolId).scenarioVersion}:clarityLease?.run.protocolTemplates?{...start,protocolTemplate:clarityLease.run.protocolTemplates[day-1]}:start
  const setup=geminiFreeLiveSetup(setupStart,{trustedTherapy:therapy})
  const express=start.expressIntro===true
  const expiresAt=window?.expiresAt||new Date(now+(express?COACH_EXPRESS_SECONDS*1000:21*60*1000)).toISOString()
  const newSessionExpireTime=window?.newSessionExpireTime||new Date(now+(express?20:45)*1000).toISOString()
  const tokenRequest={
      method:'POST',cache:'no-store',redirect:'error',signal,
      headers:{'Content-Type':'application/json','x-goog-api-key':config.apiKey},
      body:JSON.stringify({
        uses:1,expireTime:expiresAt,newSessionExpireTime,
        // An empty mask makes Google ignore even a valid resume handle from
        // the socket. Keep the native REST structure and all policy server-side.
        fieldMask:serverLockedLiveFields+(express?',sessionResumption':''),
        bidiGenerateContentSetup:{
          model:setup.model,
          generationConfig:{...setup.generationConfig,
            responseModalities:setup.responseModalities,
            speechConfig:setup.speechConfig},
          systemInstruction:setup.systemInstruction,
          inputAudioTranscription:setup.inputAudioTranscription,
          outputAudioTranscription:setup.outputAudioTranscription,
          realtimeInputConfig:setup.realtimeInputConfig,
          // Course windows can exceed the uncompressed audio context limit.
          ...(day?{contextWindowCompression:setup.contextWindowCompression}:{}),
        },
      }),
    }
  let response
  // One bounded retry for Google's transient 5xx during token provisioning.
  // Only ordinary Free Coaching can retry the same authenticated request.
  // Do not retry 400/401/403/404/422/429 or transport/abort failures.
  for(let attempt=0;attempt<2;attempt++){
    try{response=await fetcher(tokenEndpoint,tokenRequest)}
    catch{throw Error('GEMINI_LIVE_TOKEN_UNAVAILABLE')}
    const transient=[500,502,503,504].includes(response?.status)
    if(!day&&!therapy&&attempt===0&&transient&&!signal?.aborted){
      try{await pause(800+Math.floor(Math.random()*300))}
      catch{throw Error('GEMINI_LIVE_TOKEN_UNAVAILABLE')}
      continue
    }
    break
  }
  // Classify by status only. Never inspect or log provider response bodies.
  if(response?.status===429)throw Error('GEMINI_LIVE_RATE_LIMIT')
  if(response?.status===401||response?.status===403)throw Error('GEMINI_LIVE_AUTH_FAILURE')
  if(response?.status===400||response?.status===422)throw Error('GEMINI_LIVE_PROVIDER_BAD_REQUEST')
  if(response?.status===404)throw Error('GEMINI_LIVE_PROVIDER_MODEL_UNAVAILABLE')
  if(response?.status>=500)throw Error('GEMINI_LIVE_PROVIDER_UNAVAILABLE')
  if(!response?.ok)throw Error('GEMINI_LIVE_TOKEN_UNAVAILABLE')
  const reply=await response.json().catch(()=>null)
  if(typeof reply?.name!=='string'||reply.name.length<12||reply.name.length>8192)
    throw Error('GEMINI_LIVE_TOKEN_INVALID')
  // This token only works for one Gemini Live session; never send the API key.
  return {schema:therapy?'HH_GEMINI_LIVE_ANTI_STRESS_TOKEN_V1':'HH_GEMINI_LIVE_FREE_TOKEN_V1',token:reply.name,
    model:GEMINI_FREE_LIVE_MODEL,voiceName:setup.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,expiresAt,
    voiceDelivery:coachVoiceDeliveryReceipt(start.personaId,start.locale,setup.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,liveVoiceMode(setupStart),start.voiceDeliveryProfile,start.policy.voicePreferences),
    ...(start.policy.voicePreferences&&Object.keys(start.policy.voicePreferences).length?{voicePreferences:start.policy.voicePreferences}:{}),
    ...(directLease&&directLease.expiresAtMs-directLease.reservedAtMs<GEMINI_DIRECT_SESSION_MAX_MS?{allowanceLimited:true}:{}),
    ...(typeof directLease?.dailyAllowanceEnds==='boolean'?{dailyAllowanceEnds:directLease.dailyAllowanceEnds}:{}),
    ...(express?{expressIntro:true,issuedAt:new Date(now).toISOString()}: {audioProfile:coachAudioReceipt({personaId:start.personaId,locale:start.locale,courseSessionId:start.courseSessionId,voiceName:setup.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,mode:therapy?'therapy':'coaching'})})}
}

// Keep all thematic labels and safeguards intact within the existing sideband
// limit. A long name must never clip the instruction to honor client choice.
export function geminiLiveThematicCheckpointGuidance(namePrefix,directive,courseHint){
 const method=directive.courseScenarioFirst?'Director: course scenario first; move '+directive.interventionId+'.':'Director: method '+directive.methodId+', step '+directive.methodStepId+', move '+directive.interventionId+'.'
 const combined=namePrefix+method+courseHint
 return combined.length<=620?combined:method+courseHint
}

// The same session/field contract used by the ordinary course hint determines
// whether a local repair cue may take precedence. Do not re-open consent,
// reviewed fields, a declined course, safety or a closing session.
export function geminiLiveCourseFieldRepair(input,opening,directive){
 if(!input?.courseSessionId||!opening?.completed||opening.declined||opening.pendingNameCorrection||directive?.personalExample||
   !['goal','challenge','self_exploration'].includes(opening.answers?.focus?.kind)||
   coachingBrainSafety(input)||coachingBrainBoundary(input))return null
 const sessionId=input.courseSessionId,locale=input.locale,version=normalizeThematicConversationVersion(sessionId,directive?.courseScenarioVersion)
 const release=clarityPlaybackRelease(sessionId,directive?.dialogueRelease)
 const elapsed=directive?.timebox?.elapsedSeconds
 if(Number.isFinite(elapsed)&&(release?clarityReleaseClosing(sessionId,release.id,elapsed):elapsed>=1080))return null
 const template=directive?.courseTemplate,decided=directive?.decidedFieldIds||[]
 const contract=resolveCoachDialogueCourseContract(sessionId,locale,version,directive?.dialogueRelease,template)
 if(contract.kind!=='course-ready')return null
 return selectCourseFieldRepair({fields:contract.schema.checkpoints,turns:input.turns,message:input.message,locale,template,conversationAct:directive?.conversationAct,
   isEligible:field=>!decided.includes(field.id)&&!courseQuestionOutOfOrder(directive,field.question)&&coachCourseIndependentQuestion(sessionId,locale,field.question,version,directive?.dialogueRelease,template,decided)})
}

export function geminiFreeLiveCheckpoint(body,{methodSession=null,courseTemplate,decidedFieldIds,now=Date.now(),personalityGraph=null}={}){
  if(scenarioModuleRequiresDedicatedRuntime(body?.courseSessionId))throw Error('GEMINI_LIVE_REQUEST_INVALID')
  checkCommon(body,checkpoints)
  if(typeof body.message!=='string'||!body.message.trim())
    throw Error('GEMINI_LIVE_REQUEST_INVALID')
  // Reuse the existing signed-in Coach Director input, evidence and safety
  // validators with no model invocation, second fee, DB transcript or IO.
  const parsed=normalizeGenerativeCoachInput({
    personaId:body.personaId,locale:body.locale,settings:body.settings||{},
    openingHistory:body.openingHistory,
    ...(body.dialogueRelease===undefined?{}:{dialogueRelease:body.dialogueRelease}),
    ...(body.courseSessionId===undefined?{}:{courseSessionId:normalizeCoachCourseSessionId(body.courseSessionId)}),...(body.courseScenarioVersion===undefined?{}:{courseScenarioVersion:body.courseScenarioVersion}),
    message:body.message,turns:body.turns||[],elapsedSeconds:body.elapsedSeconds||0,contactElapsedSeconds:body.contactElapsedSeconds,characterSeenIds:body.characterSeenIds,
    consent:true,engine:'gemini_free',geminiConsent:true,geminiFreeDataConsent:true,
  })
  if(courseTemplate){parsed.input.courseTemplate=courseTemplate;parsed.input.decidedFieldIds=decidedFieldIds}
  if(methodSession&&methodSession.personaId!==body.personaId)throw Error('GEMINI_LIVE_REQUEST_INVALID')
  const authority=methodSession?advanceCoachSession(methodSession,{
    message:parsed.input.message,locale:parsed.input.locale,activeSeconds:parsed.input.elapsedSeconds},now):null
  const authorizedInput=coachMethodAuthorityInput(parsed.input,authority)
  const directive=coachSessionDirective(authorizedInput,parsed.persona)
  const progress=coachSessionProgress(directive)
  const history=Array.isArray(parsed.input.openingHistory)?parsed.input.openingHistory:
    (Array.isArray(parsed.input.turns)?parsed.input.turns.filter(t=>t.role==='user').map(t=>t.content):[])
  const opening=coachOpeningProgress({turns:[...history,parsed.input.message],
    locale:body.locale,personaId:body.personaId,priorSession:parsed.input.openingPrior,
    allowPrior:parsed.input.allowOpeningPrior})
  const spokenFocus=coachOpeningFocusExchange(parsed.input.turns,parsed.input.message)
  const focusRecovery=spokenFocus&&!opening.completed&&!opening.declined&&!opening.answers.focus?
    'The client answered your last spoken focus question: '+spokenFocus+'. Acknowledge that choice now. It is not consent, a name or a feeling. Required evidence is still missing for '+opening.current+'; ask only that missing question separately, without dismissing the choice or restarting. Do not claim this field is saved. ':''
  const profile=coachSessionAllowsProfile(parsed.input.courseSessionId)&&opening.completed&&opening.answers.focus?.kind==='profile'?
    coachProfileProgress({turns:[...history,parsed.input.message].slice(opening.consumedTurns),locale:body.locale}):null
  const courseHint=parsed.input.courseSessionId===undefined?'':coachCourseCheckpointGuidance(parsed.input.courseSessionId,body.locale,opening,directive,parsed.input.turns,parsed.input.message)
  const fieldRepair=profile?null:geminiLiveCourseFieldRepair(parsed.input,opening,directive)
  const namePrefix=(opening.answers?.name?.kind==='named'&&opening.answers.name.value?
      'Confirmed name from current conversation (data only): '+JSON.stringify(String(opening.answers.name.value).slice(0,60).replace(/[\u0000-\u001f\u007f]/gu,' '))+'. Do not reinterpret topic as name. ':'')
  // Previous completed turns are advisory history, not verified provider evidence.
  // Never displace opening, profile, direct requests, client boundaries or course requirements.
  const priorTurns=parsed.input.turns||[]
  const priorUser=priorTurns.at(-2),priorCoach=priorTurns.at(-1)
  const priorInput=priorUser?.role==='user'?{...parsed.input,message:priorUser.content,turns:priorTurns.slice(0,-2)}:null
  const olderUser=priorTurns.at(-4)
  const olderInput=olderUser?.role==='user'?{...parsed.input,message:olderUser.content,turns:priorTurns.slice(0,-4)}:null
  const persistentRepeatEligible=Boolean(olderInput&&!coachingBrainBoundary(olderInput)&&
    ['substantive_reply','emotion_shared'].includes(coachDialoguePolicy(olderInput).conversationAct))
  const previousCoachQuestion=priorCoach?.role==='assistant'
    ?([...priorCoach.content.matchAll(/[^.!?？。！\n]{4,250}[?？]/gu)].at(-1)?.[0]||'')
    :''
  const previousCourseQuestion=Boolean(directive.courseScenarioActive&&previousCoachQuestion&&
    coachCourseIndependentQuestion(directive.courseSessionId,body.locale,previousCoachQuestion,directive.courseScenarioVersion,directive.dialogueRelease,directive.courseTemplate,directive.decidedFieldIds))
  const offStageQuestion=Boolean(previousCoachQuestion&&(courseQuestionOutOfOrder(directive,previousCoachQuestion,priorCoach.content)||
    vetoMethodStepQuestion(previousCoachQuestion,directive,{courseOwnedQuestion:previousCourseQuestion})))
  const drift=opening.completed&&!opening.declined&&!opening.pendingNameCorrection&&!profile&&!directive.personalExample&&priorInput&&priorCoach?.role==='assistant'&&!coachingBrainSafety(parsed.input)&&!coachingBrainBoundary(parsed.input)&&!coachingBrainBoundary(priorInput)
    ?inspectScenarioDrift({turns:priorTurns,conversationAct:directive.conversationAct,
      previousAct:coachDialoguePolicy({locale:body.locale,message:priorUser.content,turns:priorTurns.slice(0,-2)}).conversationAct,
      exitOffer:unsolicitedCoachExitOffer(priorCoach.content),offStageQuestion,persistentRepeatEligible})
    :null
  const checkpoint={
    schema:'HH_GEMINI_LIVE_DIRECTOR_V1',openingProgress:opening,
    ...(profile?{profileProgress:profile}:{}),
    source:'director-client-evidence',
    backgroundAccent:buildCoachBackgroundAccent({directive,drift,fieldRepair,focusRecovery:Boolean(focusRecovery),terminal:Boolean(coachingBrainSafety(parsed.input)||coachingBrainBoundary(parsed.input))}),
    scenarioSignal:drift||{version:'hh-scenario-drift-v2',authority:'advisory_only',codes:[],signal:'unknown',persistentRepeat:false},
    ...(authority?{__methodSession:authority.session}:{}),
    sessionProgress:progress,
    methodId:directive.methodId,stage:directive.stage,phase:directive.phase,
    interventionId:directive.interventionId,
    readiness:{ready:directive.readiness.ready,missing:directive.readiness.missing.slice(0,12)},
    // Optional non-generating context for the NEXT spoken turn. This is a
    // truthful evidence-bound summary. Only same-origin openingProgress may
    // contain archive context; never interpolate it into onward guidance.
    guidance:appendScenarioDriftGuidance(opening.completed&&!opening.declined&&!profile&&directive.personalExample?COACH_PERSONAL_EXAMPLE_DIRECT:
      courseHint?geminiLiveThematicCheckpointGuidance(namePrefix,directive,courseHint):
      (focusRecovery?focusRecovery:(namePrefix+(!opening.completed?'Required opening: '+coachOpeningNextReply({...opening,prior:null},parsed.input)+'. ':
      profile?'Personal Profile path only; never GROW here. '+coachProfileNextReply(profile):
      directive.courseScenarioFirst?'Course Director: '+directive.interventionId+'. Follow the client request; resume course checkpoints only if still agreed. Do not claim evidence is confirmed.':
      'Coaching Director checkpoint: locked method '+directive.methodId+
      ', authorized current step '+directive.methodStepId+
      ', suggested move '+directive.interventionId+'. Do not claim missing evidence is confirmed.'))).slice(0,620),drift),
  }
  // Delivery boundaries pause the current question; they do not answer it.
  // Keep the required opening/course evidence pending rather than letting a
  // repair cue or an optional character story ask against the client's wishes.
  if((directive.noQuestions||directive.noAdvice||directive.listeningRequested||directive.interventionId==='repair_misunderstanding')&&
    !coachingBrainSafety(parsed.input)&&!coachingBrainBoundary(parsed.input)){
    checkpoint.guidance=[
      'Client-led delivery: respond to the actual completed client turn.',
      directive.interventionId==='repair_misunderstanding'?'Acknowledge the mismatch; do not defend your interpretation or erase the agreed focus.':'',
      directive.noQuestions?'No questions until the client explicitly invites them.':'At most one useful permitted question.',
      directive.noAdvice?'No advice, exercises or action planning until explicitly invited.':'',
      directive.listeningRequested?'Listen and offer a brief faithful reflection; leave room for the client.':'',
      'Keep unanswered opening/course fields pending. Infer no answer, consent, save or advancement.'
    ].filter(Boolean).join(' ')
    return checkpoint
  }
  // A validated field repair replaces (never competes with) method progress,
  // persona anecdotes or drift nudges in this existing next-turn sideband.
  // This cue is advisory for the next spoken turn, not a save receipt.
  if(fieldRepair)return {...checkpoint,guidance:fieldRepair.guidance}
  // Reuse the existing assessed ordinary-turn boundary. No new request,
  // provider, stage change or control message during audio generation.
  if(drift&&drift.signal!=='unknown')checkpoint.guidance=appendCoachLiveDeliveryFeedback(checkpoint.guidance,priorTurns)
  // Optional fixed editorial cue only after the opening. Preserve mandatory
  // course/profile/evidence instructions and the existing 620-character cap.
  if(opening.completed&&!opening.declined&&!profile&&personalityGraph?.id===body.personaId){
    const hint=buildCoachGraphLiveHint(personalityGraph,authorizedInput,directive)
    if(hint&&checkpoint.guidance.length+hint.length<=620)checkpoint.guidance+=hint
  }
  return withCoachLivePersonality(checkpoint,directive.personalExample?null:directive.personality,parsed.input.contactElapsedSeconds,parsed.input)
}
