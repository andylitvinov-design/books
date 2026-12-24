/** @typedef {{personaId:string,courseSessionId?:string,courseScenarioVersion?:string,draftId?:string,protocolId?:string,mode?:'continue'|'restart'}} Scope */

const required=()=>Error('COACH_RECOVERY_REQUIRED')
const scopeKey=scope=>JSON.stringify([scope.personaId,scope.courseSessionId??null,scope.courseScenarioVersion??null,scope.draftId??null,scope.protocolId??null,scope.mode??'start'])

async function post(entry,body){
 const response=await fetch('/api/app/my-coach/session',{
  method:'POST',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(12000),
  headers:{'Content-Type':'application/json',...(entry.accountId?{'X-HH-Account-ID':entry.accountId}:{})},
  body:JSON.stringify({sessionId:entry.sessionId,...entry.scope,...body}),
 })
 const result=await response.json().catch(()=>null)
 if(!response.ok||!result)throw required()
 return result
}

/** Two-phase authorization for one logical conversation. Confirmation only sends session identifiers and the choice. */
export function createCoachDirectRecoveryClient(readAccountId=()=>null){
 let current=null
 const currentEntry=entry=>current===entry&&readAccountId()===entry.accountId
 async function confirmedHeaders(entry){
  const headers=await entry.promise
  if(!currentEntry(entry)||Date.now()>=entry.expiresAt)throw required()
  return headers
 }
 function prepare(scope,interactive){
  scope=Object.freeze({...scope})
  const key=scopeKey(scope)
  const accountId=readAccountId()
  const sessionId=current?.key===key&&current.accountId===accountId?current.sessionId:crypto.randomUUID()
  const entry={key,scope,sessionId,accountId,interactive,promise:null,prepared:null,template:null,expiresAt:0}
  current=entry
  entry.prepared=post(entry,{action:'prepare-recovery'}).then(result=>{
   if(current!==entry||readAccountId()!==entry.accountId||typeof result.challenge!=='string'||result.mode!==(scope.mode??'start'))throw required()
   return result
  })
  return entry
 }
 async function confirm(entry){
  if(entry.promise&&Date.now()<entry.expiresAt)return confirmedHeaders(entry)
  const {scope,sessionId}=entry
  const promise=(async()=>{
   const prepared=await entry.prepared
   if(current!==entry||readAccountId()!==entry.accountId)throw required()
   const result=await post(entry,{action:'confirm-recovery',confirmed:true,challenge:prepared.challenge})
   if(current!==entry||readAccountId()!==entry.accountId||typeof result.recoveryProof!=='string'||result.sessionId!==sessionId)throw required()
   entry.template=result.template||null
   if(entry.template&&entry.template.sessionId!==scope.courseSessionId)throw required()
   return {'X-HH-Coach-Session-ID':sessionId,'X-HH-Coach-Recovery':result.recoveryProof,
    ...(scope.protocolId?{'X-HH-Coach-Protocol-ID':scope.protocolId}:{}),
    ...(scope.draftId&&scope.mode?{'X-HH-Coach-Draft-ID':scope.draftId,'X-HH-Coach-Recovery-Mode':scope.mode}:{})}
  })()
  entry.promise=promise
  entry.expiresAt=Date.now()+2*60*60_000-30000
  try{return await confirmedHeaders(entry)}
  catch(error){if(current===entry)current=null;throw error}
 }
 return {
  reset(){current=null},
  template(scope){return current?.key===scopeKey(scope)&&currentEntry(current)&&Date.now()<current.expiresAt?current.template:null},
  /** @param {Scope} scope */
  async prepare(scope){
   const entry=prepare(scope,true)
   const {preview}=await entry.prepared
   if(!currentEntry(entry))throw required()
   return preview
  },
  /** @param {Scope} scope */
  async confirm(scope){
   if(current?.key!==scopeKey(scope)||current.accountId!==readAccountId()||!current.interactive)throw required()
   return confirm(current)
  },
  /** Replaying speech cannot prepare or confirm a new conversation. @param {Scope} scope */
  async authorizedHeaders(scope){
   const entry=current?.key===scopeKey(scope)&&current.accountId===readAccountId()?current:null
   if(!entry?.promise||Date.now()>=entry.expiresAt)throw required()
   return confirmedHeaders(entry)
  },
  /** @param {Scope} scope @returns {Promise<Record<string,string>>} */
  async headers(scope){
   const entry=current?.key===scopeKey(scope)&&current.accountId===readAccountId()?current:null
   if(entry?.promise&&Date.now()<entry.expiresAt)return confirmedHeaders(entry)
   if(entry?.interactive)throw required()
   return confirm(prepare(scope,false))
  },
 }
}
