// Prefer the admitted interface-language questionnaire; English is only a fallback.
// Changing questionnaire language starts/resumes a distinct canonical run.
export function v13LanguagePins(pins,locale){
 const available=Array.isArray(pins)?pins:[]
 return available.filter(p=>p?.locale===locale||p?.locale==='en')
}
export function v13ResumePin(pins,locale,record){
 const started=v13LanguagePins(pins,locale).filter(p=>record?.startedDefinitionIds?.includes(p.id))
 return started.find(p=>p.locale===locale)||started.find(p=>p.locale==='en')||null
}
// Verified saved results take precedence over unfinished attempts in any edition.
export const v13HasSavedMeasurement=record=>Boolean(record?.measured?.length||record?.history?.length)
export function v13AutomaticResumePin(pins,locale,record){
 if(v13HasSavedMeasurement(record))return null
 const started=v13ResumePin(pins,locale,record)
 if(!started)return null
 return v13LanguagePins(pins,locale).find(p=>p.locale===locale)||started
}
// Only an interrupted English fallback for this same slot may yield to the
// admitted interface-language edition. Other interrupted retries stay exact.
export function v13CanLaunchPin(pins,locale,slotId,pending,pin){
 if(!pin)return false
 if(!pending)return true
 if(pending.slotId!==slotId)return false
 if(pending.definitionId===pin.id)return true
 return locale!=='en'&&pin.locale===locale&&
  (pending.instrumentLocale==='en'||pins.some(p=>p.id===pending.definitionId&&p.locale==='en'))
}
export function v13LaunchPin(pins,locale,slotId,pending=null,record=null){
 const allowed=v13LanguagePins(pins,locale),local=allowed.find(p=>p.locale===locale)
 if(pending?.slotId===slotId){
  if(!v13HasSavedMeasurement(record)&&local&&v13CanLaunchPin(allowed,locale,slotId,pending,local)&&pending.definitionId!==local.id)return local
  return allowed.find(p=>p.id===pending.definitionId)||null
 }
 if(v13HasSavedMeasurement(record)){
  const started=v13ResumePin(allowed,locale,record)
  if(started)return started
 }
 return local||allowed.find(p=>p.locale==='en')||null
}
export const v13ForeignPin=(pin,locale)=>Boolean(pin&&pin.locale!==locale)
