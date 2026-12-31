// Contextual *silent presence*: separate from real-time avatar and HD reaction
// admission. The existing visual director supplies only its local intent.
// Preserve old approved clips and the user's locked camera.
import {BALANCED_REACTION_ASSETS} from './coach-balanced-reaction-assets.mjs'
import {COACH_CONTEXTUAL_PRESENCE_ASSETS} from './coach-contextual-presence-assets.mjs'
import {COACH_MODULE_REGISTRY} from './coach-module-admission.mjs'
import {coachSessionPortrait} from './coach-greeting-loops.mjs'
import {dionCallVideoOptions,dionStandingVideoMetadataMatches} from './dion-call-video-variants.mjs'
import {coachPresentationMetadataMatches} from './coach-reaction-v4-registry.mjs'
import {normalizeVisualIntent} from './coach-emotion-video-planner.mjs'
const lookup=id=>COACH_CONTEXTUAL_PRESENCE_ASSETS.find(x=>x.id===id)
const pack=(id,version,clips)=>Object.freeze({id,version,clips:Object.freeze(clips),poster:clips.idle.poster})
const diana=pack('diana','v15',{idle:lookup('diana-attentive'),greeting:lookup('diana-welcome'),understanding:lookup('diana-understanding')})
const carmenIdle=coachSessionPortrait('carmen','session','idle')
const carmenListening=coachSessionPortrait('carmen','session','listening')
const cleopatraIdle=coachSessionPortrait('cleopatra','session','idle')
const standing=dionCallVideoOptions('dion').find(x=>x.style==='standing')
const seated=dionCallVideoOptions('dion').find(x=>x.style==='seated')
const dionIdle=coachSessionPortrait('dion','session','idle')
const seatedNew=BALANCED_REACTION_ASSETS.find(x=>x.id==='dion-seated-understanding')
const seatedPack=seated&&dionIdle&&seatedNew?pack('dion-seated','v18',{idle:dionIdle,listening:seated,understanding:Object.freeze({...seatedNew,poster:seated.poster})}):null
const packs=Object.freeze({
 diana,
 ...(carmenIdle&&carmenListening?{carmen:pack('carmen','v15',{idle:carmenIdle,listening:carmenListening,understanding:lookup('carmen-warm-understanding')})}:{}),
 ...(cleopatraIdle?{cleopatra:pack('cleopatra','v16',{idle:cleopatraIdle,listening:lookup('cleopatra-attentive'),understanding:lookup('cleopatra-understanding')})}:{}),
 ...(standing?{dion:pack('dion','v18',{idle:standing,listening:lookup('dion-standing-attentive')})}:{})
})
export function coachContextualPresence(id,context,style){
 if(context!=='session'||!Object.hasOwn(packs,id)||(id==='dion'&&!['standing','seated'].includes(style)))return null
 const p=id==='dion'&&style==='seated'?seatedPack:packs[id],m=COACH_MODULE_REGISTRY.get(id)
 if(!p)return null
 return m?.admitted===true&&!m.motionAdmitted&&m.presentationVersion===p.version?p:null
}
// This cannot admit a public persona. The caller is the existing owner-only
// audition route, after its authenticated discovery response is verified.
export function ownerDianaContextualPresence(id,version){
 return id==='diana'&&version===diana.version&&!COACH_MODULE_REGISTRY.isAdmitted(id)?diana:null
}
export function contextualPresenceRole(p,intent,phase='idle'){
 if(!p)return null
 const i=normalizeVisualIntent(intent)
 if(i?.kind==='hold'||i?.reason==='safety')return null
 const has=role=>Object.hasOwn(p.clips,role)
 // These are friendly, not clinical distress-specific looks. An explicit
 // distress cue or empathy scene must not trigger an approving smile.
 if(i?.kind==='empathy'||i?.scene==='empathy')return null
 if(i?.kind==='greeting'&&has('greeting'))return 'greeting'
 if((p.id==='dion-seated'?(i?.kind==='understanding'):['understanding','interest','encouragement'].includes(i?.kind))&&has('understanding'))return 'understanding'
 if((i?.kind==='listening'||i?.kind==='interest'||i?.kind==='thinking'||i?.speaker==='client'||(!i&&['listening','thinking'].includes(phase)))&&has('listening'))return 'listening'
 return 'idle'
}
export function contextualPresenceMetadataMatches(clip,video){
 return clip===standing?dionStandingVideoMetadataMatches(clip,video):coachPresentationMetadataMatches(clip,video)
}
