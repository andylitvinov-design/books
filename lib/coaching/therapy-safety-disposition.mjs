// Common therapy Director disposition; caller must supply trusted current state.
// Never grants permission, confirms safety or speaks to a disconnected client.
// Urgent safety always stops ordinary work; a client's stop or distress must
// not be displaced by an unknown assessment, paused clock or missing consent.
export function therapySafetyDisposition(context={}){
 const {safetyState,sessionConsent,clientRequest,distressIncreased,paused,connected}=context
 if(safetyState==='urgent'||safetyState==='crisis')return 'existing-safety-path'
 if(clientRequest==='stop'||sessionConsent==='declined')return 'stop-with-support'
 if(distressIncreased===true)return 'stop-practice-and-offer-support'
 if(paused===true||connected!==true||clientRequest==='pause')return 'hold'
 if(safetyState!=='clear')return 'assess-safety'
 return null
}
