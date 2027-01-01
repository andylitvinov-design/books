// Public, pre-authored meditation playback only. No microphone, personal
// protocol, Live session, or provider-generated dialogue. Each selection
// starts at the welcome. The user explicitly chooses how to enter the hymn.
const reading = [
 ['welcome',40],['grounding',65],['archetype',40],
 ['consent',0],['hymn',46],['hymn',46],['hymn',46],
 ['quiet',35],['return',40],['done',0]
]
const recorded = [
 ['opening',0],['consent',0],['hymn',0],['quiet',35],['return',0],['done',0]
]
export function templeStep(mode,index){
 const row=(mode==='audio'?recorded:mode==='text'?reading:[])[index]
 if(!Number.isInteger(index)||!row)return null
 const [name,seconds]=row
 return {name,seconds,audio:mode==='audio'&&['opening','hymn','return'].includes(name)}
}
export function templeTransition(mode,index,event){
 const step=templeStep(mode,index)
 if(!step||step.name==='done')return null
 if(event==='read'&&step.audio)return {mode:'text',index:({opening:0,hymn:4,return:8})[step.name]}
 if(step.name==='consent'){
  if(event==='return')return {mode:'text',index:8}
  if(event==='listen')return {mode:'audio',index:2}
  if(event==='read')return {mode:'text',index:4}
  return null
 }
 if(step.audio?event!=='ended':event!=='elapsed'&&event!=='next')return null
 return {mode,index:index+1}
}
