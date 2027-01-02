// Local reaction director. Read-only visual observer: never drives microphone, speech, transport, storage or model calls.
// Exact acting inventory, not inferred emotion labels. Each camera is locked for the session.
import {planEmpathyTurn} from '../holistic-support/empathy-mind.mjs'
import {chooseBoundLegacyReaction} from './coach-emotion-video-bindings.mjs'
import {EMOTION_VIDEO_PILOT_PERSONA,normalizeVisualIntent} from './coach-emotion-video-planner.mjs'
import {COACH_REACTION_PROFILES} from './coach-reaction-camera.mjs'
export {COACH_REACTION_PROFILES,selectCoachReactionCameraGroup,ownerSessionCameraPreference} from './coach-reaction-camera.mjs'

export function initialCoachMicActivity(){return {active:false,highSince:null,lowSince:null,lastSample:null}}

export function stepCoachMicActivity(previous,level,at,phase){
  if(phase!=='listening'||!Number.isFinite(at))return initialCoachMicActivity()
  let s=previous||initialCoachMicActivity()
  if(s.lastSample===null||at<s.lastSample||at-s.lastSample>750)s=initialCoachMicActivity()
  const value=Number.isFinite(level)?Math.min(1,Math.max(0,level)):0
  if(!s.active){
    const highSince=value>=0.15?(s.highSince??at):null
    return {active:highSince!==null&&at-highSince>=120,highSince,lowSince:null,lastSample:at}
  }
  const lowSince=value<=0.08?(s.lowSince??at):null
  const active=lowSince===null||at-lowSince<450
  return {active,highSince:null,lowSince:active?lowSince:null,lastSample:at}
}

function explicitDistressCue(text){
  // Conservative visual veto only. Shared explicit self-report policy, not a diagnosis.
  const clauses=[text,...text.split(/[.!;]+|\b(?:but|however|pero|aunque)\b|(?:^|\s)(?:но|однако)(?=\s)/iu).map(x=>x.trim())].slice(0,12);
  return clauses.some(message=>{
    const cue=planEmpathyTurn({message,role:'coach',safety:{status:'clear'}});
    return cue?.evidence==='explicit_current_self_report'&&cue.certainty==='explicit'&&['fear','shame','sad','anger','overload'].includes(cue.emotion);
  });
}

function ambiguousPositiveCue(text){
  // Quotation, another person's words, possibility, question or correction
  // is insufficient evidence for a celebration.
  return /[?？"«»“”]|\b(?:if|maybe|perhaps|suppose|hypothetically|not sure|never said|didn't say|did not say|thought i|wish i|they said|he said|she said|told me|no lo|tal vez|si yo|dijo|no dije)\b|(?:^|[^\p{L}])(?:quiz[aá]s?|pens[eé] que)(?=$|[^\p{L}])|(?:если бы|если я|может быть|возможно|не уверен|не уверена|не говори[лв]|не сказа[лв]|думал(?:а)?[,\s]+что|мне сказали|он сказал|она сказала|не получилось|не удалось|не смог)/iu.test(text);
}

export function classifyClientReactionText(text){
  const value=typeof text==='string'?text.toLocaleLowerCase().slice(-1400):''
  // These are conservative textual cues, not a person's actual emotion, diagnosis or sentiment score.
  // Protect distress before considering progress, questions or celebrations.
  if(explicitDistressCue(value))return 'distress'
  if(/\b(afraid|scared|overwhelmed|hurt|painful|grief|lonely|terrified|hopeless|panic|sad|anxious|difficult|not okay|not happy|not proud)\b|страшн|больно|больн|тревог|тревож|тяжело|груст|одинок|отча[яе]|паник|потеря|горе|не рад|не справ|трудн|miedo|dolor|triste|duelo|ansiedad|dif[ií]cil|abrumad|no estoy bien|no estoy feliz/u.test(value))return 'distress'
  if(!ambiguousPositiveCue(value)&&(/\b(i (did it|made it|managed|succeeded|am proud)|i've (done it|made progress)|i achieved|i am happy about)\b|я справил|у меня получилось|я смог|мне удалось|я горжусь|я достиг|я рада, что|я рад, что|lo (logr[eé]|consegu[ií])|estoy orgullos|he logrado/u.test(value)))return 'progress'
  if(/\b(i realize|i understand now|now i see|i've realized)\b|я осозна|теперь понимаю|я понял|я поняла|мне стало ясно|ahora entiendo|me doy cuenta/u.test(value))return 'insight'
  if(/[?？]/u.test(value)||/\b(i wonder|i am curious|i'm curious)\b|мне интересно|мне любопытно|me interesa|tengo curiosidad/u.test(value))return 'interest'
  return 'neutral'
}

// Explicit farewell only; summarizing is not a farewell.
export function coachExplicitFarewell(text){
  const s=typeof text==='string'?text.toLocaleLowerCase().trim().slice(-800):''
  return /(?:^|[.!?]\s+|[,;]\s*)(?:до свидания|до встречи|до следующей встречи|хорошего (?:дня|вечера)|goodbye|see you (?:next time|soon)|take care|have a (?:good|lovely) day|hasta (?:luego|pronto|la próxima)|adiós|cuídate|que tengas un buen día)(?=$|[!.?,;\s])/u.test(s)
}
export function coachReactionIntent({phase='idle',micActive=false,clientText='',coachScene='calm',stage='',turnKey=0,paused=false,opening=false,closing=false,coachText=''}={}){
  const turn=Number.isSafeInteger(turnKey)&&turnKey>=0?turnKey:0
  const make=(kind,speaker,scene,reason)=>({kind,speaker,scene,reason,turnKey:turn})
  if(paused||phase==='paused')return make('hold','none','calm','paused')
  const speaker=phase==='speaking'?'coach':phase==='listening'&&micActive?'client':'none'
  if(stage==='safety')return make('hold',speaker,'empathy','safety')
  const clientCue=classifyClientReactionText(clientText)
  if(clientCue==='distress'||(speaker==='coach'&&coachScene==='empathy'))
    return make('empathy',speaker,'empathy','conservative-text-cue')
  if(speaker==='coach'){
    if(coachExplicitFarewell(coachText)||closing)return make('farewell','coach','closure','actual-closing')
    if(opening)return make('greeting','coach','welcome','opening')
    if(coachScene==='closure')return make('closure','coach','closure','summary-not-exit')
    if(['encourage','action'].includes(coachScene)&&clientCue==='progress')
      return make('encouragement','coach','encourage','explicit-client-progress')
    if(coachScene==='insight'||clientCue==='insight')return make('understanding','coach','insight','reply-cue')
    if(coachScene==='curiosity')return make('interest','coach','curiosity','reply-question')
    return make('speaking','coach',['action','explain'].includes(coachScene)?coachScene:'explain','default-coach-output')
  }
  if(phase==='thinking'||phase==='loading')return make('thinking','none','calm','waiting-for-reply')
  if(phase==='listening'){
    if(speaker!=='client')return make('presence','none','calm','open-mic-silence')
    if(clientCue==='insight')return make('understanding','client','insight','client-insight')
    return make(clientCue==='interest'?'interest':'listening','client',clientCue==='interest'?'curiosity':'attentive','client-voice-active')
  }
  if(phase==='greeting'||opening)return make('greeting','none','welcome','opening')
  return make('presence','none','calm','quiet')
}

export function chooseCoachReaction(persona,intent,available,used=[],options={}){
  intent=normalizeVisualIntent(intent);
  const group=options.group==='alternate'?'alternate':'primary'
  const profiles=COACH_REACTION_PROFILES[group]
  const p=Object.hasOwn(profiles,persona)?profiles[persona]:null
  if(!p||!intent||intent.kind==='hold')return null
  const allowed=new Set(Array.isArray(available)?available:[])
  const oneShot=['greeting','farewell','encouragement','understanding','closure'].includes(intent.kind)
  const turn=Number.isSafeInteger(intent.turnKey)&&intent.turnKey>=0?intent.turnKey:0
  const key=oneShot?persona+':'+intent.kind+':'+(['greeting','farewell'].includes(intent.kind)?'session':turn):null
  const consumed=oneShot&&used.includes(key)
  if(consumed&&intent.kind==='farewell')return null
  const fallback=intent.speaker==='client'?'listening':intent.speaker==='coach'?'speaking':'presence'
  const forRole=role=>{
    const ids=Array.isArray(p[role])?p[role]:[]
    // Mira's approved legacy fallback refers to these exact original IDs.
    // A remastered version must enter through its separately reviewed loop.
    if(persona===EMOTION_VIDEO_PILOT_PERSONA)return ids.filter(id=>allowed.has(id))
    return ids.flatMap(id=>[id,id+'~exact-v8',id+'~exact-v9']).filter(id=>allowed.has(id))
  }
  let candidates=consumed?[]:forRole(intent.kind)
  const configured=candidates.length>0
  const reserve=intent.kind==='empathy'?['presence','listening']:[fallback,'presence','listening']
  for(const role of new Set(reserve)){
    if(candidates.length)break
    candidates=forRole(role)
  }
  if(!candidates.length)return null
  const once=Boolean(configured&&oneShot&&!consumed)
  const previousIndex=candidates.indexOf(options.previousId)
  const id=candidates[once?turn%candidates.length:(previousIndex+1)%candidates.length]
  return {id,once,key:once?key:null}
}

export function coachReactionCanStart({enabled=true,playing=false,atBoundary=false,ready=false,sameAnchor=false}={}){
  return enabled&&(!playing||atBoundary)&&ready&&sameAnchor
}
