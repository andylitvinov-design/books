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
// Foreign drafts can prompt a localized start, but never reopen a measured slot.
export function v13ContinuationPin(pins,locale,record){
 const started=v13ResumePin(pins,locale,record)
 const local=v13LanguagePins(pins,locale).find(p=>p.locale===locale)
 if(!started||!local||started.locale===locale)return started
 return record?.measured?.length||record?.history?.length?null:local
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
  if(local&&v13CanLaunchPin(allowed,locale,slotId,pending,local)&&pending.definitionId!==local.id)return local
  return allowed.find(p=>p.id===pending.definitionId)||null
 }
 return local||v13ResumePin(allowed,locale,record)||allowed.find(p=>p.locale==='en')||null
}
export const v13ForeignPin=(pin,locale)=>Boolean(pin&&pin.locale!==locale)
