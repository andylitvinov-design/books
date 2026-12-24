import {BUSINESS_EFFECTIVENESS_REGISTRY_V2 as registry} from '../../data/assessments/business-effectiveness-registry-v2.mjs'
export const BE_LOCALES=['en','ru','es']
const CBI_KEYS=new Set(['cbi-personal','cbi-work','cbi-client'])
export const HSE_TOOL_URL='https://www.hse.gov.uk/stress/standards/downloads.htm'
export const HSE_ATTRIBUTION='Contains public sector information published by the Health and Safety Executive and licensed under the Open Government Licence.'
export const CBI_ATTRIBUTION='Borritz M et al. Burnout among employees in human service work: design and baseline findings of the PUMA study. Scandinavian Journal of Public Health, 2006;34:49–58.'
export function instrumentCatalog(locale,scope){
 if(!BE_LOCALES.includes(locale)||!['employee','organization'].includes(scope))return []
 return registry.filter(x=>x.locale===locale&&(scope==='employee'?x.type.endsWith('_personal'):x.type.endsWith('_organizational')))
}
export function russianCbiAccountPin(key,locale){
 if(locale!=='ru'||!CBI_KEYS.has(key))return null
 const row=instrumentCatalog(locale,'employee').find(x=>x.key===key)
 return row?.mode==='account_personal_test'&&row.definitionId&&row.contentHash?row:null
}
export function russianCbiAccountCatalogHref(key,locale){
 // A separate authenticated entry: it refuses an unadmitted or fallback edition.
 if(!russianCbiAccountPin(key,locale))return null
 return '/ru/app/tests?beCbi='+encodeURIComponent(key)
}
export function employeeTestHref(key,locale){
 if(locale==='ru')return russianCbiAccountCatalogHref(key,locale)
 // Preserve the previously published exact English definition; never infer ES.
 if(locale!=='en'||!CBI_KEYS.has(key))return null
 const row=instrumentCatalog(locale,'employee').find(x=>x.key===key)
 if(row?.mode!=='existing_personal_test'||!row.definitionId||!row.contentHash)return null
 return '/en/client?startTests='+encodeURIComponent(key)
}
export function exactRussianCbiAccountEntry(key,locale,entries,localizedAssessmentIds){
 const pin=russianCbiAccountPin(key,locale)
 if(!pin||!Array.isArray(entries)||!Array.isArray(localizedAssessmentIds)||!localizedAssessmentIds.includes(pin.definitionId))return null
 return entries.find(entry=>entry?.key===pin.key&&entry.selectable===true&&entry.catalog?.access==='account'&&entry.catalog?.rightsStatus==='cleared'&&
  entry.definition?.id===pin.definitionId&&entry.definition?.key===pin.key&&entry.definition?.version===pin.version&&entry.definition?.instrumentLocale==='ru'&&
  entry.definition?.contentHash===pin.contentHash&&entry.definition?.questions?.length===pin.items)||null
}
export function isExactRussianCbiRun(run,entry,accountId){
 const d=entry?.definition
 return Boolean(accountId&&d&&typeof run?.id==='string'&&run.id&&run.accountId===accountId&&run.definitionId===d.id&&run.definitionKey===d.key&&run.definitionVersion===d.version&&run.instrumentLocale==='ru'&&run.contentHash===d.contentHash&&['draft','in_progress'].includes(run.status))
}
export function hseSource(locale){
 return instrumentCatalog(locale,'organization').find(x=>x.key==='hse-indicator-tool-35'&&x.mode==='official_group_source')||null
}
// HSE questionnaire responses are administered/analyzed separately with the official
// source. This helper accepts independently privacy-reviewed whole-group means only.
// No individual records, no rankings, no normative cutoffs or raw employee data.
export function reviewedHseGroup(mean,count,confirmed){
 if(confirmed!==true||!['string','number'].includes(typeof mean)||!['string','number'].includes(typeof count)||String(mean).trim()===''||!/^\d{1,6}$/.test(String(count)))return null
 if(!/^(?:[1-4](?:\.\d{1,3})?|5(?:\.0{1,3})?)$/.test(String(mean)))return null
 const n=Number(count),v=Number(mean)
 if(!Number.isInteger(n)||n<10||n>999999||v<1||v>5)return null
 const rounded=Math.round(v*10)/10
 // Avoid outputting exact ceiling/floor responses even for larger groups.
 if(rounded<=1||rounded>=5)return null
 return rounded
}
