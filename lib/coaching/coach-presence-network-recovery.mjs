// One retry per immutable clip per visit, only for an explicit media network
// error. Never retry a decode/metadata/source failure or switch identity.
export function createCoachPresenceNetworkRecovery(){
 const used=new Set();let pending=null;
 return {
  failed({src,video,code,presenceOnly}={}){
   if(!src||!video||presenceOnly!==true)return false;
   if(code!==2||used.has(src)){
    if(pending?.src===src&&pending.video===video)pending=null;
    return false;
   }
   pending={src,video};return true;
  },
  recover({src,video,enabled,visible,online}={}){
   if(!pending||pending.src!==src||pending.video!==video||enabled!==true||visible!==true||online===false||used.has(src))return false;
   used.add(src);pending=null;return true;
  },
 };
}
