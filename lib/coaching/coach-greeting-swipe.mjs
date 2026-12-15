// Horizontal greeting-only gestures: never turn vertical profile scrolling into a coach change.
export function greetingSwipeDirection(dx,dy){
  if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.abs(dx)<56||Math.abs(dx)<=Math.abs(dy)*1.4)return 0
  return dx<0?1:-1
}
export function greetingCoachNeighbor(ids,id,direction){
  const index=ids.indexOf(id)
  if(index<0||ids.length<2||(direction!==1&&direction!==-1))return null
  return ids[(index+direction+ids.length)%ids.length]
}

export function greetingFeedSwipeDirection(dx,dy){
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return 0
 if(Math.abs(dy)>=56&&Math.abs(dy)>Math.abs(dx)*1.4)return dy<0?1:-1
 return greetingSwipeDirection(dx,dy)
}
export function greetingFeedWheelDirection(dx,dy,mode=0){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||![0,1,2].includes(mode))return 0
 if(Math.abs(dy)*(mode===1?16:mode===2?120:1)<48||Math.abs(dy)<=Math.abs(dx)*1.4)return 0
 return dy>0?1:-1
}

/** Public discovery: all coach portraits, then published practice portraits.
 * A coach and its practice are distinct entries even with the same persona ID.
 * Empty modes are skipped; explicit category/mode selection remains separate.
 */
export function greetingPortraitNeighbor(coachIds,practiceIds,id,mode,direction){
 if(direction!==1&&direction!==-1)return null
 const entries=[...coachIds.map(id=>({id,mode:'coach'})),...practiceIds.map(id=>({id,mode:'practice'}))]
 const index=entries.findIndex(item=>item.id===id&&item.mode===mode)
 if(index<0||entries.length<2)return null
 return entries[(index+direction+entries.length)%entries.length]
}
