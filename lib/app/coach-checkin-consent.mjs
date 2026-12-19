// Decide changes only inside the existing authenticated account transaction.
// Never read client requests as account ownership or as previously granted opt-in.
export function planCoachCheckinConsent(current,{enabled,expectedGeneration,confirmed,now}={}){
 if(typeof enabled!=='boolean'||!Number.isSafeInteger(expectedGeneration)||expectedGeneration<0||
    !Number.isSafeInteger(now)||now<=0||expectedGeneration>=Number.MAX_SAFE_INTEGER)return {status:'invalid'};
 const known=current!==null&&current!==undefined;
 if(known&&(!Number.isSafeInteger(current.generation)||current.generation<=0||
    !Number.isSafeInteger(current.enabledAt)||current.enabledAt<=0||current.enabledAt>now||
    (current.revokedAt!==null&&(!Number.isSafeInteger(current.revokedAt)||current.revokedAt<current.enabledAt||current.revokedAt>now))))return {status:'invalid'};
 const observed=known?current.generation:0;
 if(observed!==expectedGeneration)return {status:'stale'};
 const active=known&&current.revokedAt===null;
 if(enabled===active)return {status:'unchanged'};
 if(enabled&&confirmed!==true)return {status:'confirmation-required'};
 if(!enabled)return {status:'write',next:{generation:observed+1,enabledAt:current.enabledAt,revokedAt:now}};
 return {status:'write',next:{generation:observed+1,enabledAt:now,revokedAt:null}};
}

const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
// Read and compare only through the owner's locked, private transaction.
// No route or storage write adapter is registered in this draft.
export async function changeCoachCheckinConsent({featureEnabled=false,verifiedAccountId,request,repository}={}){
 if(featureEnabled!==true||!uuid.test(verifiedAccountId??'')||typeof repository?.withVerifiedAccountLock!=='function')return {status:'unavailable'};
 return repository.withVerifiedAccountLock(verifiedAccountId,async tx=>{
  if(typeof tx?.readConsent!=='function'||typeof tx?.compareAndSetConsent!=='function'||tx.accountId!==verifiedAccountId)return {status:'unavailable'};
  const snap=await tx.readConsent();
  if(snap?.accountActive!==true)return {status:'unavailable'};
  const plan=planCoachCheckinConsent(snap.current,{enabled:request?.enabled,confirmed:request?.confirmed,
   expectedGeneration:request?.expectedGeneration,now:snap.now});
  if(plan.status!=='write')return plan;
  const saved=await tx.compareAndSetConsent(request.expectedGeneration,plan.next);
  return saved===true?{status:'committed',enabled:plan.next.revokedAt===null,generation:plan.next.generation}:{status:'stale'};
 });
}
