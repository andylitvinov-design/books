// Deliberate one-finger swipe on the portrait, not on the microphone,
// rating buttons, session picker, links or form controls.
export function coachTranscriptSwipe(start,end){
 if(!start||!end||start.id!==end.id||![start.x,start.y,end.x,end.y].every(Number.isFinite))return false
 const vertical=start.y-end.y,horizontal=Math.abs(end.x-start.x)
 return vertical>=58&&vertical>horizontal*1.4
}
