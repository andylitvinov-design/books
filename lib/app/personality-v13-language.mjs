// Course UI chooses an admitted matching-language edition first. English is
// the only fallback and must be named explicitly by the caller. An interrupted
// launch is bound to the exact edition selected before the interruption.
export function v13LanguagePins(pins,locale){
 const available=Array.isArray(pins)?pins:[]
 return available.filter(p=>p?.locale===locale||p?.locale==='en')
}
// The canonical API resumes by edition. A saved EN run and a new localized
// edition of the same test are different attempts, even in the same lesson.
export function v13ResumePin(pins,locale,record){
 const started=v13LanguagePins(pins,locale).filter(p=>record?.startedDefinitionIds?.includes(p.id))
 return started.find(p=>p.locale===locale)||started.find(p=>p.locale==='en')||null
}
export function v13LaunchPin(pins,locale,slotId,pending=null,record=null){
 const allowed=v13LanguagePins(pins,locale)
 if(pending?.slotId===slotId)return allowed.find(p=>p.id===pending.definitionId)||null
 return v13ResumePin(allowed,locale,record)||allowed.find(p=>p.locale===locale)||allowed.find(p=>p.locale==='en')||null
}
export const v13ForeignPin=(pin,locale)=>Boolean(pin&&pin.locale!==locale)
