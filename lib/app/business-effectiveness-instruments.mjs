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
export function employeeTestHref(key,locale){
 // Exact locale and source-pinned published catalog only: no fallback to English.
 if(locale!=='en'||!CBI_KEYS.has(key))return null
 const row=instrumentCatalog(locale,'employee').find(x=>x.key===key)
 if(row?.mode!=='existing_personal_test'||!row.definitionId||!row.contentHash)return null
 return '/en/client?startTests='+encodeURIComponent(key)
}
export function russianCbiAccountCatalogHref(key,locale){
 // Account-cabinet navigation only; this never starts a test or grants access.
 // The existing account test catalog still checks live locale and edition eligibility.
 if(locale!=='ru'||!CBI_KEYS.has(key))return null
 return '/ru/app/tests?explore=1&suggest='+encodeURIComponent(key)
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
