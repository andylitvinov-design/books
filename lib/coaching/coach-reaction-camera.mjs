// Released camera inventory, selection and playback rules shared across sessions and static coach previews.
import {releasedReactionMedia} from './coach-reaction-v4-registry.mjs'
import {EMOTION_VIDEO_PILOT_PERSONA} from './coach-emotion-video-planner.mjs'
// Active legacy assignments retain previously released coach, camera and role combinations.
// Rejected takes are excluded. Mira keeps the screened primary presence until a versioned loop is accepted.
export const COACH_REACTION_PROFILES=Object.freeze({
  "primary": {
    "mira": {
      "presence": [
        "MIR-01"
      ],
      "listening": [
        "MIR-01"
      ],
      "speaking": [
        "MIR-01"
      ],
      "greeting": [
        "MIR-01"
      ],
      "farewell": [
        "MIR-01"
      ],
      "thinking": [
        "MIR-01"
      ],
      "interest": [],
      "understanding": [],
      "encouragement": [],
      "closure": [
        "MIR-01"
      ]
    },
    "alex": {
      "presence": [
        "ALX-01"
      ],
      "listening": [
        "ALX-01",
        "ALX-02"
      ],
      "speaking": [
        "ALX-01"
      ],
      "greeting": [
        "ALX-01"
      ],
      "farewell": [
        "ALX-01"
      ],
      "thinking": [
        "ALX-01"
      ],
      "interest": [
        "ALX-02"
      ],
      "understanding": [
        "ALX-02"
      ],
      "encouragement": [
        "ALX-01"
      ],
      "closure": [
        "ALX-01"
      ]
    },
    "sofia": {
      "presence": [
        "SOF-02"
      ],
      "listening": [
        "SOF-02"
      ],
      "speaking": [
        "SOF-02"
      ],
      "greeting": [
        "SOF-02"
      ],
      "farewell": [
        "SOF-02"
      ],
      "thinking": [],
      "interest": [],
      "understanding": [
        "SOF-02"
      ],
      "encouragement": [
        "SOF-02"
      ],
      "closure": [
        "SOF-02"
      ]
    },
    "max": {
      "presence": [
        "MAX-01"
      ],
      "listening": [
        "MAX-01"
      ],
      "speaking": [
        "MAX-01"
      ],
      "greeting": [
        "MAX-01"
      ],
      "farewell": [
        "MAX-01"
      ],
      "thinking": [
        "MAX-01"
      ],
      "interest": [],
      "understanding": [],
      "encouragement": [
        "MAX-01"
      ],
      "closure": [
        "MAX-01"
      ],
      "empathy": []
    },
    "merlin": {
      "presence": [],
      "listening": [],
      "speaking": [],
      "greeting": [
        "MER-01"
      ],
      "farewell": [
        "MER-01"
      ],
      "thinking": [],
      "interest": [],
      "understanding": [],
      "encouragement": [],
      "closure": []
    },
    "harry": {
      "presence": [
        "HAR-01"
      ],
      "listening": [
        "HAR-01"
      ],
      "speaking": [
        "HAR-01"
      ],
      "greeting": [],
      "farewell": [
        "HAR-02"
      ],
      "thinking": [],
      "interest": [],
      "understanding": [],
      "encouragement": [
        "HAR-02",
        "HAR-03B"
      ],
      "closure": [
        "HAR-01"
      ],
      "empathy": []
    },
    "genie": {
      "presence": [
        "SAM-01"
      ],
      "listening": [
        "SAM-02",
        "SAM-01"
      ],
      "speaking": [
        "SAM-01"
      ],
      "greeting": [
        "SAM-01"
      ],
      "farewell": [
        "SAM-01"
      ],
      "thinking": [
        "SAM-02"
      ],
      "interest": [],
      "understanding": [],
      "encouragement": [
        "SAM-03B"
      ],
      "closure": [
        "SAM-01"
      ],
      "empathy": []
    }
  },
  "alternate": {
    "mira": {
      "presence": [],
      "listening": [],
      "speaking": [],
      "greeting": [],
      "farewell": [],
      "thinking": [],
      "interest": [],
      "understanding": [],
      "encouragement": [],
      "closure": []
    },
    "alex": {
      "presence": [
        "ALX-A01"
      ],
      "listening": [
        "ALX-A01"
      ],
      "speaking": [
        "ALX-A01"
      ],
      "greeting": [
        "ALX-A01"
      ],
      "farewell": [
        "ALX-A01"
      ],
      "thinking": [
        "ALX-A01"
      ],
      "interest": [
        "ALX-A01"
      ],
      "understanding": [],
      "encouragement": [],
      "closure": [
        "ALX-A01"
      ],
      "empathy": []
    },
    "sofia": {
      "presence": [
        "SOF-A01"
      ],
      "listening": [
        "SOF-A01"
      ],
      "speaking": [
        "SOF-A01"
      ],
      "greeting": [
        "SOF-A01"
      ],
      "farewell": [
        "SOF-A01"
      ],
      "thinking": [
        "SOF-A01"
      ],
      "interest": [
        "SOF-A01"
      ],
      "understanding": [],
      "encouragement": [
        "SOF-A01"
      ],
      "closure": [
        "SOF-A01"
      ]
    },
    "max": {
      "presence": [],
      "listening": [],
      "speaking": [],
      "greeting": [],
      "farewell": [],
      "thinking": [
        "MAX-A02"
      ],
      "interest": [],
      "understanding": [],
      "encouragement": [],
      "closure": []
    },
    "merlin": {
      "presence": [
        "MER-A01"
      ],
      "listening": [
        "MER-A01"
      ],
      "speaking": [
        "MER-A01"
      ],
      "greeting": [
        "MER-A01"
      ],
      "farewell": [
        "MER-A01"
      ],
      "thinking": [],
      "interest": [
        "MER-A01"
      ],
      "understanding": [
        "MER-A01"
      ],
      "encouragement": [
        "MER-A01"
      ],
      "closure": [
        "MER-A01"
      ],
      "empathy": []
    },
    "harry": {
      "presence": [],
      "listening": [],
      "speaking": [],
      "greeting": [],
      "farewell": [],
      "thinking": [],
      "interest": [],
      "understanding": [],
      "encouragement": [],
      "closure": []
    },
    "genie": {
      "presence": [],
      "listening": [],
      "speaking": [],
      "greeting": [],
      "farewell": [],
      "thinking": [],
      "interest": [],
      "understanding": [],
      "encouragement": [],
      "closure": []
    }
  }
})

export function chooseCoachReaction(persona,intent,available,used=[],options={}){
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

// Prefer a released conversation-capable camera. Remount on camera change,
// never splice contact frames from different cameras.
export function selectCoachReactionCameraGroup(persona,released,preferred='primary',unavailable=[]){
  const first=preferred==='alternate'?'alternate':'primary'
  for(const group of [first,first==='primary'?'alternate':'primary']){
    if(unavailable.includes(group))continue
    const media=releasedReactionMedia(persona,released,group)
    if(!media)continue
    const ids=media.blocks.map(b=>b.id)
    if(chooseCoachReaction(persona,{kind:'presence',speaker:'none'},ids,[],{group}))return group
  }
  return null
}

export function coachReactionCanStart({enabled=true,playing=false,atBoundary=false,ready=false,sameAnchor=false}={}){
  return enabled&&(!playing||atBoundary)&&ready&&sameAnchor
}

// Each visual session mount chooses one compatible camera. Across visits,
// the alternate group is intentionally reachable; never splice camera groups.
export function ownerSessionCameraPreference(preferred='primary',visitIndex=0){
 const first=preferred==='alternate'?'alternate':'primary'
 return Number.isSafeInteger(visitIndex)&&visitIndex>=0&&visitIndex%2===1?(first==='primary'?'alternate':'primary'):first
}
