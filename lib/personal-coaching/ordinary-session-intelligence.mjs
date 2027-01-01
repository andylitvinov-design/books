// Presentation only. Ordinary transcript turns have no stable duplicate event
// identity: never collapse identical text or replace it with an amendment.
export function ordinaryTranscriptFlags(turn){
 const flags=[]
 if(turn?.recognitionUncertain===true)flags.push('recognition_uncertain')
 if(turn?.unanswered===true)flags.push('unanswered')
 if(turn?.interim===true)flags.push('provisional')
 if(turn?.interrupted===true)flags.push('interrupted')
 return flags
}

// Use the exact canonical, version-bound field projection, not draft guesses.
// A matching literal source is necessary, never a claim of semantic truth.
// No inference, consent, provider context, storage or changes to the archive.
export function ordinarySavedRecap(protocol,fields,{saved=false,pending=false}={}){
 if(saved!==true||pending||protocol?.provenance!=='client_reviewed_dialogue'||
    !Array.isArray(protocol.turns)||!Array.isArray(fields))return []
 return fields.flatMap(field=>{
  if(field?.status!=='confirmed'||!Number.isInteger(field.turnIndex)||field.turnIndex<0||
     typeof field.quote!=='string'||!field.quote.trim()||typeof field.id!=='string'||typeof field.label!=='string')return []
  const source=protocol.turns[field.turnIndex]
  if(source?.role!=='user'||typeof source.content!=='string'||source.content.trim()!==field.quote||ordinaryTranscriptFlags(source).length)return []
  return [{fieldId:field.id,label:field.label,value:field.quote,sequence:field.turnIndex+1}]
 })
}
