// Released camera inventory, selection and playback rules shared across sessions and static coach previews.
import {releasedReactionMedia} from './coach-reaction-v4-registry.mjs'
export const COACH_REACTION_PROFILES=Object.freeze({
  "primary": {
    "mira": {
      "presence": [
        "MIR-01"
      ],
      "listening": [
        "MIR-02",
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
      "interest": [
        "MIR-02"
      ],
      "understanding": [
        "MIR-01"
      ],
      "encouragement": [
        "MIR-01"
      ],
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
      "thinking": [
        "SOF-01"
      ],
      "interest": [
        "SOF-02"
      ],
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
        "MAX-02",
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
      "interest": [
        "MAX-02"
      ],
      "understanding": [
        "MAX-02"
      ],
      "encouragement": [
        "MAX-01"
      ],
      "closure": [
        "MAX-01"
      ]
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
      "greeting": [
        "HAR-03A"
      ],
      "farewell": [
        "HAR-02"
      ],
      "thinking": [
        "HAR-01"
      ],
      "interest": [
        "HAR-01"
      ],
      "understanding": [
        "HAR-01"
      ],
      "encouragement": [
        "HAR-02",
        "HAR-03B",
        "HAR-03C"
      ],
      "closure": [
        "HAR-01"
      ]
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
      "interest": [
        "SAM-02"
      ],
      "understanding": [
        "SAM-02"
      ],
      "encouragement": [
        "SAM-03B",
        "SAM-03A"
      ],
      "closure": [
        "SAM-01"
      ]
    }
  },
  "alternate": {
    "mira": {
      "presence": [
        "MIR-A01"
      ],
      "listening": [
        "MIR-A01"
      ],
      "speaking": [
        "MIR-A01"
      ],
      "greeting": [
        "MIR-A01"
      ],
      "farewell": [
        "MIR-A01"
      ],
      "thinking": [
        "MIR-A01"
      ],
      "interest": [
        "MIR-A02"
      ],
      "understanding": [
        "MIR-A01"
      ],
      "encouragement": [
        "MIR-A01"
      ],
      "closure": [
        "MIR-A01"
      ]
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
      "understanding": [
        "ALX-A02"
      ],
      "encouragement": [
        "ALX-A01"
      ],
      "closure": [
        "ALX-A01"
      ]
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
      "understanding": [
        "SOF-A02"
      ],
      "encouragement": [
        "SOF-A01"
      ],
      "closure": [
        "SOF-A01"
      ]
    },
    "max": {
      "presence": [
        "MAX-A01"
      ],
      "listening": [
        "MAX-A01"
      ],
      "speaking": [
        "MAX-A01"
      ],
      "greeting": [
        "MAX-A01"
      ],
      "farewell": [
        "MAX-A01"
      ],
      "thinking": [
        "MAX-A02"
      ],
      "interest": [
        "MAX-A01"
      ],
      "understanding": [
        "MAX-A01"
      ],
      "encouragement": [
        "MAX-A01"
      ],
      "closure": [
        "MAX-A01"
      ]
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
      "thinking": [
        "MER-A02"
      ],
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
      ]
    },
    "harry": {
      "presence": [
        "HAR-A01"
      ],
      "listening": [
        "HAR-A01"
      ],
      "speaking": [
        "HAR-A01"
      ],
      "greeting": [
        "HAR-A01"
      ],
      "farewell": [
        "HAR-A01"
      ],
      "thinking": [
        "HAR-A01"
      ],
      "interest": [
        "HAR-A01"
      ],
      "understanding": [
        "HAR-A01"
      ],
      "encouragement": [
        "HAR-A01"
      ],
      "closure": [
        "HAR-A01"
      ]
    },
    "genie": {
      "presence": [
        "SAM-A01"
      ],
      "listening": [
        "SAM-A01"
      ],
      "speaking": [
        "SAM-A01"
      ],
      "greeting": [
        "SAM-A01"
      ],
      "farewell": [
        "SAM-A01"
      ],
      "thinking": [
        "SAM-A01"
      ],
      "interest": [
        "SAM-A01"
      ],
      "understanding": [
        "SAM-A01"
      ],
      "encouragement": [
        "SAM-A02"
      ],
      "closure": [
        "SAM-A01"
      ]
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
  // Missing scene or failed media must not mean a still photo. Stay within the
  // selected persona/camera and use only explicitly designated neutral takes.
  const forRole=role=>{
    const ids=persona==='merlin'&&group==='primary'&&allowed.has('MER-N02')&&['presence','listening','speaking','thinking','interest','understanding','closure'].includes(role)?['MER-N02']:(Array.isArray(p[role])?p[role]:[])
    return ids.flatMap(id=>[id,id+'~exact-v8',id+'~exact-v9']).filter(id=>allowed.has(id))
  }
  let candidates=consumed||intent.kind==='empathy'?[]:forRole(intent.kind)
  const configured=candidates.length>0
  const reserve=intent.kind==='empathy'?['presence','listening']:[fallback,'presence','listening','thinking']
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
