// Course UI chooses an admitted matching-language edition first. English is
// the only fallback and must be named explicitly by the caller. An interrupted
// launch is bound to the exact edition selected before the interruption.
export function v13LanguagePins(pins,locale){
 const available=Array.isArray(pins)?pins:[]
 return available.filter(p=>p?.locale===locale||p?.locale==='en')
}
export function v13LaunchPin(pins,locale,slotId,pending=null){
 const allowed=v13LanguagePins(pins,locale)
 if(pending?.slotId===slotId)return allowed.find(p=>p.id===pending.definitionId)||null
 return allowed.find(p=>p.locale===locale)||allowed.find(p=>p.locale==='en')||null
}
export const v13ForeignPin=(pin,locale)=>Boolean(pin&&pin.locale!==locale)
