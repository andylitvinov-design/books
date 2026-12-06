// Browser-only serialized, idempotent checkpoint queue. No storage or token persistence.
export function createCoachDraftQueue(send,notify=()=>{},initialRevision=0){
 if(!Number.isInteger(initialRevision)||initialRevision<0||initialRevision>9999)throw Error('DRAFT_REVISION_INVALID')
 let ack=initialRevision,queued=null,flight=null,running=null,closed=false,lastKey='';
 function status(value){notify(value,ack)}
 function offer(value){
  if(closed)return;
  const {completedAt,...stable}=value.protocol;
  const key=JSON.stringify([value.courseSessionId,value.privateProfileV3Requested===true,stable]);
  if(key===lastKey)return;
  lastKey=key;queued=value;status('pending');void flush();
 }
 async function drain(){
  while(!closed&&(flight||queued)){
   if(!flight){flight={revision:ack+1,value:queued};queued=null}
   status('pending')
   try{
    const result=await send(flight.revision,flight.value);
    if(result?.saved!==true||result.revision!==flight.revision||result.id!==flight.value.protocol.id)throw Error('DRAFT_NOT_ACKNOWLEDGED');
    ack=flight.revision;flight=null;
   }catch{if(!closed)status('error');return null}
  }
  if(!closed&&ack)status('saved');
  return closed?null:ack;
 }
 function flush(){
  if(closed)return Promise.resolve(null);
  if(!running){
   // Publish the running promise before drain can synchronously notify callers.
   // A new offer during the saved notification must not be stranded behind
   // the promise that is about to settle. Do not auto-loop on failed writes.
   running=Promise.resolve().then(async()=>{
    try{
     let result;
     do{result=await drain()}while(result!==null&&!closed&&(flight||queued));
     return result;
    }finally{running=null}
   });
  }
  return running;
 }
 function stop(){closed=true;queued=null}
 return {offer,flush,stop,revision:()=>ack};
}
